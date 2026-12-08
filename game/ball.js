// ball.js — the state of one ball on the NEON NIGHTS table.
// A ball is either waiting in the plunger lane, live in play, riding
// a ramp, or gone (drained). Multiball just means two live balls.
import { createBall } from './physics.js';
import { PLUNGER } from './table.js';

export const BALL_SAVE_SECONDS = 5;

// A ball parked in the plunger lane, ready to launch.
export function createPlungerBall() {
  const ball = createBall(PLUNGER.x, PLUNGER.restY);
  ball.state = 'plunger';
  ball.saveTimer = BALL_SAVE_SECONDS;
  ball.saveUsed = false;
  ball.launchedAt = 0;
  ball.ramp = null;
  ball.rampDistance = 0;
  ball.touchedSinceLaunch = false;
  ball.stillTime = 0;
  return ball;
}

// A second ball for multiball: it drops in from the top centre.
export function createMultiballBall() {
  const ball = createBall(380, 120);
  ball.vx = 120;
  ball.vy = 60;
  ball.state = 'active';
  ball.saveTimer = BALL_SAVE_SECONDS;
  ball.saveUsed = false;
  ball.launchedAt = 0;
  ball.ramp = null;
  ball.rampDistance = 0;
  ball.touchedSinceLaunch = false;
  ball.stillTime = 0;
  return ball;
}

// Fire the plunger ball up the lane. Power is 0..1 (hold time); the
// launch speed runs from a soft lob to a full-power skill shot.
export function launchBall(ball, power, now) {
  const clamped = Math.max(0, Math.min(1, power));
  const speed = PLUNGER.minPower + (PLUNGER.maxPower - PLUNGER.minPower) * clamped;
  ball.vx = 0;
  ball.vy = -speed;
  ball.state = 'active';
  ball.launchedAt = now;
  ball.touchedSinceLaunch = false;
  ball.saveTimer = BALL_SAVE_SECONDS;
  // Clear any leftover ramp state so a relaunched ball can never
  // resume a ride it finished before draining.
  ball.ramp = null;
  ball.rampDistance = 0;
  return ball;
}

// The ball fell through the drain. Returns 'saved' when ball save is
// still available (the ball is relaunched for free) or 'drained'.
export function drainBall(ball) {
  if (ball.saveTimer > 0 && !ball.saveUsed) {
    ball.saveUsed = true;
    ball.x = PLUNGER.x;
    ball.y = PLUNGER.restY;
    ball.vx = 0;
    ball.vy = 0;
    ball.state = 'plunger';
    ball.saveTimer = 0;
    ball.ramp = null;
    return 'saved';
  }
  ball.state = 'drained';
  return 'drained';
}

// Count down the ball-save window while the ball is live.
export function tickBallSave(ball, dt) {
  if (ball.state === 'active' && ball.saveTimer > 0) {
    ball.saveTimer = Math.max(0, ball.saveTimer - dt);
  }
}

// True when the ball is live and in the playfield (not in the lane).
export function isLive(ball) {
  return ball.state === 'active';
}
