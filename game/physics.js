// physics.js — ball integration and collision for NEON NIGHTS pinball.
// Pure functions, no DOM, no imports: the same file is unit-tested under
// Node and runs in the browser. Units are pixels and seconds; the table
// is 760 x 940 with y pointing down, so gravity is positive.
export const GRAVITY = 900;
export const MAX_SPEED = 1800;
export const BALL_RADIUS = 13;

// A fresh ball at rest. Callers set vx/vy after creation.
export function createBall(x, y) {
  return { x, y, vx: 0, vy: 0, r: BALL_RADIUS };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Cap the ball speed so a bumper chain can never fling it through a wall.
export function clampSpeed(ball, max = MAX_SPEED) {
  const speed = ballSpeed(ball);
  if (speed > max) {
    const scale = max / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
  return ball;
}

function closestPointOnSegment(px, py, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lengthSq = dx * dx + dy * dy;
  let t = 0;
  if (lengthSq > 0) {
    t = ((px - seg.x1) * dx + (py - seg.y1) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
  }
  return { x: seg.x1 + t * dx, y: seg.y1 + t * dy };
}

// Push the ball out of a wall segment and bounce it. Returns the impact
// speed (how hard the ball hit) or null when there was no contact.
// Restitution comes from the segment, defaulting to 0.35.
export function collideSegment(ball, seg) {
  const closest = closestPointOnSegment(ball.x, ball.y, seg);
  let nx = ball.x - closest.x;
  let ny = ball.y - closest.y;
  let dist = Math.hypot(nx, ny);
  if (dist >= ball.r) return null;
  if (dist === 0) {
    // The ball centre sits exactly on the segment: fall back to the
    // segment's own normal so the ball is pushed to one side instead
    // of sticking forever.
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    const len = Math.hypot(dx, dy) || 1;
    nx = -dy / len;
    ny = dx / len;
    dist = 0.001;
  } else {
    nx /= dist;
    ny /= dist;
  }

  // Separate the ball so it never sinks into the wall.
  const push = ball.r - dist;
  ball.x += nx * push;
  ball.y += ny * push;

  const restitution = seg.restitution ?? 0.35;
  const normalSpeed = ball.vx * nx + ball.vy * ny;
  if (normalSpeed < 0) {
    const impact = -normalSpeed;
    ball.vx -= (1 + restitution) * normalSpeed * nx;
    ball.vy -= (1 + restitution) * normalSpeed * ny;
    return impact;
  }
  return 0;
}

// Push the ball out of a solid circle (bumper body, round post) and
// bounce it. Returns the impact speed or null when there was no contact.
export function collideCircle(ball, cx, cy, cr, restitution = 0.5) {
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const dist = Math.hypot(nx, ny);
  const minDist = ball.r + cr;
  if (dist >= minDist || dist === 0) return null;
  nx /= dist;
  ny /= dist;

  const push = minDist - dist;
  ball.x += nx * push;
  ball.y += ny * push;

  const normalSpeed = ball.vx * nx + ball.vy * ny;
  if (normalSpeed < 0) {
    const impact = -normalSpeed;
    ball.vx -= (1 + restitution) * normalSpeed * nx;
    ball.vy -= (1 + restitution) * normalSpeed * ny;
    return impact;
  }
  return 0;
}

// One fixed step of the ball: gravity, motion, wall and circle bounces,
// then a touch of rolling friction whenever the ball is in contact with
// a surface so it never rolls forever. The step is split into substeps
// whenever the ball moves fast, so it cannot tunnel through thin walls.
export function stepBall(ball, segments, circles, dt) {
  const speed = ballSpeed(ball);
  const maxStep = ball.r * 0.5;
  const substeps = Math.max(1, Math.ceil((speed * dt) / maxStep));
  const h = dt / substeps;

  for (let i = 0; i < substeps; i += 1) {
    ball.vy += GRAVITY * h;
    ball.x += ball.vx * h;
    ball.y += ball.vy * h;
    clampSpeed(ball);

    let touching = false;
    for (const seg of segments) {
      const impact = collideSegment(ball, seg);
      if (impact !== null) touching = true;
    }
    for (const circle of circles) {
      const impact = collideCircle(ball, circle.x, circle.y, circle.r, circle.restitution ?? 0.5);
      if (impact !== null) touching = true;
    }

    if (touching) {
      // Rolling friction: bleed a little tangential speed while in contact.
      const damp = Math.exp(-0.6 * h);
      ball.vx *= damp;
      ball.vy *= damp;
    }
  }
  return ball;
}

// Reflect a velocity off a surface normal (used by the flippers, where
// the contact point itself is moving and plain segment bounce is wrong).
export function reflectWithMovingSurface(vx, vy, nx, ny, surfaceVx, surfaceVy, restitution) {
  const relVx = vx - surfaceVx;
  const relVy = vy - surfaceVy;
  const normalSpeed = relVx * nx + relVy * ny;
  if (normalSpeed >= 0) return { vx, vy, impact: 0 };
  const impact = -normalSpeed;
  const bounceVx = vx - (1 + restitution) * normalSpeed * nx;
  const bounceVy = vy - (1 + restitution) * normalSpeed * ny;
  return { vx: bounceVx, vy: bounceVy, impact };
}
