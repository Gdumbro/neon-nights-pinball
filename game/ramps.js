// ramps.js — the two raised ramps on the left and right of the table.
// A ramp is a raised lane: when the ball enters its gate moving up
// fast enough, the ball rides the rail along a fixed path and is
// released above the bumpers. While riding, the ball is drawn on top
// of the ramp so the lane reads as a lane.
export const RAMP_POINTS = 10000;
export const RAMP_RIDE_SPEED = 950;

// Precompute the cumulative length of a ramp path so the ball can be
// placed at any distance along it.
function pathLengths(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    lengths.push(lengths[i - 1] + Math.hypot(dx, dy));
  }
  return lengths;
}

// The point at a given distance along the path.
function pointAt(points, lengths, distance) {
  const total = lengths[lengths.length - 1];
  const clamped = Math.max(0, Math.min(total, distance));
  for (let i = 1; i < points.length; i += 1) {
    if (clamped <= lengths[i]) {
      const segLen = lengths[i] - lengths[i - 1];
      const t = segLen === 0 ? 0 : (clamped - lengths[i - 1]) / segLen;
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
      };
    }
  }
  return points[points.length - 1];
}

export function createRamp(def) {
  return {
    def,
    lengths: pathLengths(def.points),
    flash: 0,
    lit: false,
    rides: 0,
  };
}

export function createRamps(defs) {
  return defs.map(createRamp);
}

// Fade the ramp arrow lamps.
export function updateRamps(ramps, dt) {
  for (const ramp of ramps) {
    ramp.flash = Math.max(0, ramp.flash - dt * 1.8);
  }
}

// Total path length of a ramp.
export function rampTotalLength(ramp) {
  return ramp.lengths[ramp.lengths.length - 1];
}

// Try to catch a live ball at a ramp gate. The ball must be moving up
// fast — a slow ball just bounces off the gate mouth. Returns true
// when the ball is now riding the ramp.
export function checkRampEntry(ramp, ball) {
  if (ball.state !== 'active') return false;
  const gate = ramp.def.gate;
  const dist = Math.hypot(ball.x - gate.x, ball.y - gate.y);
  if (dist > gate.r + ball.r) return false;
  if (ball.vy > -250) return false;
  ball.state = 'ramp';
  ball.ramp = ramp;
  ball.rampDistance = 0;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}

// Move a riding ball along its ramp. Returns 'done' when the ball
// leaves the end of the ramp (it is released with the ramp's exit
// velocity), otherwise 'riding'.
export function updateRampBall(ramp, ball, dt) {
  ball.rampDistance += RAMP_RIDE_SPEED * dt;
  // Keep the rail lit while the ball rides it so the ramp reads as
  // the active shot even before the ride completes.
  ramp.flash = Math.max(ramp.flash, 0.6);
  const total = rampTotalLength(ramp);
  if (ball.rampDistance >= total) {
    const end = ramp.def.points[ramp.def.points.length - 1];
    ball.x = end.x;
    ball.y = end.y;
    ball.vx = ramp.def.releaseVelocity.x;
    ball.vy = ramp.def.releaseVelocity.y;
    ball.state = 'active';
    ball.ramp = null;
    ball.rampDistance = 0;
    ramp.flash = 1;
    ramp.rides += 1;
    return 'done';
  }
  const point = pointAt(ramp.def.points, ramp.lengths, ball.rampDistance);
  ball.x = point.x;
  ball.y = point.y;
  return 'riding';
}
