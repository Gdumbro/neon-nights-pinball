// bumpers.js — the three pop bumpers at the top of the table.
// A bumper is a solid circle. When the ball touches it, the bumper
// fires: it throws the ball away with a minimum speed, flashes its
// lamp and reports a hit so scoring can award points.
import { collideCircle, clampSpeed } from './physics.js';

export const BUMPER_POINTS = 1000;
export const BUMPER_KICK_SPEED = 780;

// One bumper with its lamp state. flash is 1 right after a hit and
// fades to 0; the renderer draws the glow from it.
export function createBumper(def) {
  return { def, flash: 0, hits: 0 };
}

export function createBumpers(defs) {
  return defs.map(createBumper);
}

// Fade the lamp glow. Call once per frame.
export function updateBumpers(bumpers, dt) {
  for (const bumper of bumpers) {
    bumper.flash = Math.max(0, bumper.flash - dt * 2.2);
  }
}

// Test one ball against one bumper. On a hit the ball is kicked away
// at least at BUMPER_KICK_SPEED along the contact normal and the
// bumper flashes. Returns true on a hit.
export function checkBumperHit(bumper, ball) {
  const { x, y, r } = bumper.def;
  const impact = collideCircle(ball, x, y, r, 0.6);
  if (impact === null) return false;

  // The kick: make sure the ball leaves fast along the normal, even
  // if it only grazed the bumper slowly.
  let nx = ball.x - x;
  let ny = ball.y - y;
  const dist = Math.hypot(nx, ny);
  if (dist === 0) return true;
  nx /= dist;
  ny /= dist;
  const along = ball.vx * nx + ball.vy * ny;
  if (along < BUMPER_KICK_SPEED) {
    ball.vx += nx * (BUMPER_KICK_SPEED - along);
    ball.vy += ny * (BUMPER_KICK_SPEED - along);
  }
  clampSpeed(ball);

  bumper.flash = 1;
  bumper.hits += 1;
  return true;
}
