// flippers.js — the two flippers at the bottom of the table.
// A flipper is a rotating segment: it snaps up when its key is held
// and falls back when released. The ball is bounced off the moving
// segment, so the contact point's speed throws the ball, not a teleport.
import { reflectWithMovingSurface, MAX_SPEED } from './physics.js';

export const FLIPPER_SWING_SPEED = 22;

// A flipper at its rest angle, waiting for input.
export function createFlipper(def) {
  return {
    def,
    angle: def.restAngle,
    targetAngle: def.restAngle,
    angularVelocity: 0,
    pressed: false,
  };
}

// The tip of the flipper bar, where most of the hitting happens.
export function flipperTip(flipper) {
  const { pivot, length } = flipper.def;
  return {
    x: pivot.x + length * Math.cos(flipper.angle),
    y: pivot.y + length * Math.sin(flipper.angle),
  };
}

// The flipper bar as a segment for collision and drawing.
export function flipperSegment(flipper) {
  const tip = flipperTip(flipper);
  return {
    x1: flipper.def.pivot.x,
    y1: flipper.def.pivot.y,
    x2: tip.x,
    y2: tip.y,
  };
}

// Set the flipper's target: up while the key is held, rest otherwise.
export function setFlipperPressed(flipper, pressed) {
  flipper.pressed = pressed;
  flipper.targetAngle = pressed ? flipper.def.activeAngle : flipper.def.restAngle;
}

// Swing the flipper toward its target and measure how fast it moves;
// the angular velocity is what throws the ball.
export function updateFlipper(flipper, dt) {
  const previous = flipper.angle;
  const step = FLIPPER_SWING_SPEED * dt;
  const diff = flipper.targetAngle - flipper.angle;
  if (Math.abs(diff) <= step) {
    flipper.angle = flipper.targetAngle;
  } else {
    flipper.angle += Math.sign(diff) * step;
  }
  flipper.angularVelocity = (flipper.angle - previous) / dt;
}

// Bounce the ball off the flipper bar. The contact point moves with
// the swing, so a fast upward swing adds real speed to the ball.
// Returns the impact speed, or 0 when there was no contact.
export function collideFlipperBall(flipper, ball) {
  const seg = flipperSegment(flipper);
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const lengthSq = dx * dx + dy * dy;
  let t = 0;
  if (lengthSq > 0) {
    t = ((ball.x - seg.x1) * dx + (ball.y - seg.y1) * dy) / lengthSq;
    t = Math.max(0, Math.min(1, t));
  }
  const cx = seg.x1 + t * dx;
  const cy = seg.y1 + t * dy;
  let nx = ball.x - cx;
  let ny = ball.y - cy;
  const dist = Math.hypot(nx, ny);
  if (dist >= ball.r || dist === 0) return 0;
  nx /= dist;
  ny /= dist;

  // Separate the ball from the bar.
  const push = ball.r - dist;
  ball.x += nx * push;
  ball.y += ny * push;

  // The contact point's own velocity: omega cross radius.
  const rx = cx - seg.x1;
  const ry = cy - seg.y1;
  const surfaceVx = -flipper.angularVelocity * ry;
  const surfaceVy = flipper.angularVelocity * rx;

  const result = reflectWithMovingSurface(
    ball.vx, ball.vy, nx, ny, surfaceVx, surfaceVy, 0.45,
  );
  ball.vx = result.vx;
  ball.vy = result.vy;

  // A rising flipper must always throw the ball up, never just nudge it:
  // if the swing is fast and the ball is still falling, give it lift.
  if (flipper.pressed && flipper.angularVelocity !== 0 && ball.vy > -260) {
    ball.vy = -260 - Math.abs(flipper.angularVelocity) * 8;
    // The lift must never push the ball past the table speed cap.
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > MAX_SPEED) {
      ball.vx *= MAX_SPEED / speed;
      ball.vy *= MAX_SPEED / speed;
    }
  }
  return result.impact;
}
