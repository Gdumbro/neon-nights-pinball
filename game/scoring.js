// scoring.js — points, combo, multiplier, jackpot and balls.
// Every scoring event flows through here so the HUD, the messages
// and the final score always agree with each other.
export const JACKPOT_POINTS = 250000;
export const SKILL_SHOT_POINTS = 50000;
export const ROLLOVER_BONUS_POINTS = 25000;
export const MULTIPLIER_SECONDS = 20;
export const COMBO_SECONDS = 3;

export function createScoring() {
  return {
    score: 0,
    highScore: 0,
    multiplier: 1,
    multiplierTimer: 0,
    combo: 0,
    comboTimer: 0,
    jackpotLit: false,
    message: '',
    messageTimer: 0,
    ballsLeft: 3,
    ballsPlayed: 0,
  };
}

// Show a short message under the score ("SKILL SHOT +50,000").
export function showMessage(scoring, text, seconds = 2.5) {
  scoring.message = text;
  scoring.messageTimer = seconds;
}

// Add points for an event. The multiplier applies; the combo counts
// consecutive scoring hits within COMBO_SECONDS. Returns the points
// actually added (after the multiplier).
export function addPoints(scoring, base, label) {
  const points = base * scoring.multiplier;
  scoring.score += points;
  scoring.combo += 1;
  scoring.comboTimer = COMBO_SECONDS;
  if (label) showMessage(scoring, `${label} +${points.toLocaleString('en-US')}`);
  return points;
}

// The N-E-O-N targets are all down: double the multiplier for 20
// seconds and light the jackpot. Calling it again while the
// multiplier is already live refreshes the timer instead of stacking.
export function onNeonComplete(scoring) {
  scoring.multiplier = 2;
  scoring.multiplierTimer = MULTIPLIER_SECONDS;
  scoring.jackpotLit = true;
  showMessage(scoring, 'N-E-O-N COMPLETE — MULTIPLIER x2 — JACKPOT LIT', 4);
}

// The ball hit the lit jackpot gate: big flat award, jackpot goes
// dark again, and the caller starts multiball.
export function onJackpot(scoring) {
  scoring.score += JACKPOT_POINTS;
  scoring.jackpotLit = false;
  showMessage(scoring, `JACKPOT ${JACKPOT_POINTS.toLocaleString('en-US')}`, 4);
  return JACKPOT_POINTS;
}

// All three rollover stars are lit at once.
export function onRolloverComplete(scoring) {
  scoring.score += ROLLOVER_BONUS_POINTS;
  showMessage(scoring, `ROLLOVER BONUS +${ROLLOVER_BONUS_POINTS.toLocaleString('en-US')}`, 3);
  return ROLLOVER_BONUS_POINTS;
}

// A full-power launch reached the skill-shot gate untouched.
export function onSkillShot(scoring) {
  scoring.score += SKILL_SHOT_POINTS;
  showMessage(scoring, `SKILL SHOT +${SKILL_SHOT_POINTS.toLocaleString('en-US')}`, 3);
  return SKILL_SHOT_POINTS;
}

// Count the timers down once per frame.
export function updateScoring(scoring, dt) {
  if (scoring.comboTimer > 0) {
    scoring.comboTimer -= dt;
    if (scoring.comboTimer <= 0) scoring.combo = 0;
  }
  if (scoring.multiplierTimer > 0) {
    scoring.multiplierTimer -= dt;
    if (scoring.multiplierTimer <= 0) {
      scoring.multiplier = 1;
      showMessage(scoring, 'MULTIPLIER BACK TO x1', 1.5);
    }
  }
  if (scoring.messageTimer > 0) {
    scoring.messageTimer -= dt;
    if (scoring.messageTimer <= 0) scoring.message = '';
  }
}

// Start a fresh game: score to zero, three balls, multiplier off.
export function resetGame(scoring) {
  scoring.score = 0;
  scoring.multiplier = 1;
  scoring.multiplierTimer = 0;
  scoring.combo = 0;
  scoring.comboTimer = 0;
  scoring.jackpotLit = false;
  scoring.message = '';
  scoring.messageTimer = 0;
  scoring.ballsLeft = 3;
  scoring.ballsPlayed = 0;
}

// The game is over: fold the score into the session high score.
export function finishGame(scoring) {
  if (scoring.score > scoring.highScore) {
    scoring.highScore = scoring.score;
  }
  return scoring.score;
}

// Format a score the arcade way: 1,250,000.
export function formatScore(score) {
  return score.toLocaleString('en-US');
}
