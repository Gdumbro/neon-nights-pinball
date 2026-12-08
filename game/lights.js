// lights.js — the lamp state of the table.
// Lamps are the table's language: they tell the player what is lit,
// what is live and what to aim at next. This module owns on/off plus
// the blink timing; render.js only reads it and draws.
export function createLights() {
  return {
    rollovers: [false, false, false],
    jackpot: false,
    ballSave: false,
    rampLeft: false,
    rampRight: false,
    phase: 0,
  };
}

// Advance the blink phase (0..1, loops about once per second).
export function updateLights(lights, dt) {
  lights.phase = (lights.phase + dt) % 1;
}

// True during the "on" half of the blink — for lamps that flash.
export function blinkOn(lights) {
  return lights.phase < 0.5;
}

// Light one rollover star (0, 1 or 2).
export function setRollover(lights, index, lit) {
  lights.rollovers[index] = lit;
}

// True when all three rollover stars are lit.
export function allRolloversLit(lights) {
  return lights.rollovers.every(Boolean);
}

// Darken all three rollover stars (after the rollover bonus).
export function clearRollovers(lights) {
  lights.rollovers = [false, false, false];
}

// The jackpot lamp follows the scoring state.
export function setJackpot(lights, lit) {
  lights.jackpot = lit;
}

// True while the centre star should blink as the jackpot gate: the
// jackpot is lit and the blink phase is in its "on" half.
export function isJackpotBlinking(lights) {
  return lights.jackpot && lights.phase < 0.5;
}

// The ball-save lamp is on while ball save is still available.
export function setBallSave(lights, lit) {
  lights.ballSave = lit;
}

// Ramp arrows light while their ramp is the shot to take: the left
// ramp arrow lights when the jackpot is lit, the right one when the
// multiplier is live — small hints that keep the table readable.
export function setRampHints(lights, jackpotLit, multiplierLive) {
  lights.rampLeft = jackpotLit;
  lights.rampRight = multiplierLive;
}
