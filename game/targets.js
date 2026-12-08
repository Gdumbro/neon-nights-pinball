// targets.js — the four drop targets spelling N-E-O-N.
// Each target is a small plate mid-table. Hit it and it drops down,
// its letter lights up, and it stops blocking the ball. Light all
// four and the multiplier doubles (scoring.js listens for that).
import { collideSegment } from './physics.js';
import { TARGET_W, TARGET_H } from './table.js';

export const TARGET_POINTS = 5000;

// One target: up until hit, then down and lit.
export function createTarget(def) {
  return { def, down: false, flash: 0 };
}

export function createTargets(defs) {
  return defs.map(createTarget);
}

// Fade the hit flash on each target.
export function updateTargets(targets, dt) {
  for (const target of targets) {
    target.flash = Math.max(0, target.flash - dt * 2.0);
  }
}

// The plate as a wall segment while it is still up. A dropped target
// has no segment: the ball passes over it.
export function targetSegment(target) {
  if (target.down) return null;
  const { x, y } = target.def;
  return {
    x1: x - TARGET_W / 2,
    y1: y,
    x2: x + TARGET_W / 2,
    y2: y,
    restitution: 0.5,
  };
}

// All the plates that are still up, as segments for the physics step.
export function targetSegments(targets) {
  const segments = [];
  for (const target of targets) {
    const seg = targetSegment(target);
    if (seg) segments.push(seg);
  }
  return segments;
}

// Test one ball against one target. A hit drops the plate and reports
// it; the caller awards points and checks for the full N-E-O-N.
export function checkTargetHit(target, ball) {
  if (target.down) return false;
  const seg = targetSegment(target);
  if (!seg) return false;
  const impact = collideSegment(ball, seg);
  // Only a real hit drops the plate: a ball that is merely resting
  // against it (impact 0) must not knock it down for free.
  if (impact === null || impact <= 30) return false;
  target.down = true;
  target.flash = 1;
  return true;
}

// True when every target is down.
export function allTargetsDown(targets) {
  return targets.every((target) => target.down);
}

// Raise all the plates again (new ball, or after the N-E-O-N bonus).
export function resetTargets(targets) {
  for (const target of targets) {
    target.down = false;
    target.flash = 0;
  }
}

// How many letters are lit right now (for the HUD).
export function litTargetCount(targets) {
  return targets.filter((target) => target.down).length;
}
