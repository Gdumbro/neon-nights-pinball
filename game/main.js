// main.js — bootstrap, game loop and state machine for NEON NIGHTS.
// The loop runs physics in fixed 1/240 s substeps so a fast ball can
// never tunnel through a flipper, target or slingshot face.
import { stepBall, collideSegment, clampSpeed } from './physics.js';
import {
  DRAIN_Y, PLUNGER,
  buildWalls, buildSlingshots, BUMPER_DEFS, ROLLOVER_DEFS,
  TARGET_DEFS, RAMP_DEFS, SKILL_GATE,
} from './table.js';
import { createPlungerBall, createMultiballBall, launchBall, drainBall, tickBallSave } from './ball.js';
import { createFlipper, setFlipperPressed, updateFlipper, collideFlipperBall } from './flippers.js';
import { createBumpers, updateBumpers, checkBumperHit, BUMPER_POINTS } from './bumpers.js';
import { createRamps, updateRamps, checkRampEntry, updateRampBall, RAMP_POINTS } from './ramps.js';
import {
  createTargets, updateTargets, checkTargetHit,
  allTargetsDown, resetTargets,
} from './targets.js';
import {
  createScoring, addPoints, onNeonComplete, onJackpot, onRolloverComplete,
  onSkillShot, updateScoring, resetGame, finishGame, showMessage, JACKPOT_POINTS,
} from './scoring.js';
import { createLights, updateLights, setRollover, allRolloversLit, clearRollovers, setJackpot, setBallSave, setRampHints } from './lights.js';
import { createParticles, spawnBurst, spawnTrailDot, spawnPopup, updateParticles } from './particles.js';
import {
  createInput, attachInput, updateInput, consumeNudge, consumeLaunch,
  consumeRestart, consumePause, consumeMute,
} from './input.js';
import { findHudElements, renderHud } from './hud.js';
import { drawGame } from './render.js';
import {
  ensureAudio, setMuted, isMuted, playBump, playFlipper, playTarget, playRamp, playRollover,
  playLaunch, playBallSave, playDrain, playJackpot, playGameOver,
} from './audio.js';

const SUBSTEP = 1 / 240;
const SLINGSHOT_POINTS = 500;
const ROLLOVER_POINTS = 1000;
const NEON_RESET_SECONDS = 2;

// Report uncaught errors into the page so headless test runs can see them.
window.addEventListener('error', (event) => {
  const err = document.getElementById('err');
  if (err) err.textContent = `ERROR: ${event.message} @ ${event.filename}:${event.lineno}`;
});

// Build a fresh game: table geometry, parts, scoring, input, HUD.
export function createGame(canvas) {
  const walls = buildWalls();
  // The plunger lane needs a floor, or a weak launch would fall
  // through the bottom of the table instead of resting to relaunch.
  walls.push({ x1: PLUNGER.laneLeft, y1: 905, x2: PLUNGER.laneRight, y2: 905, restitution: 0.2 });

  const game = {
    canvas,
    ctx: canvas.getContext('2d'),
    walls,
    slingshots: buildSlingshots(),
    flippers: {
      left: createFlipper({ pivot: { x: 270, y: 852 }, length: 100, restAngle: (32 * Math.PI) / 180, activeAngle: (-28 * Math.PI) / 180 }),
      right: createFlipper({ pivot: { x: 490, y: 852 }, length: 100, restAngle: (148 * Math.PI) / 180, activeAngle: (208 * Math.PI) / 180 }),
    },
    bumpers: createBumpers(BUMPER_DEFS),
    ramps: createRamps(RAMP_DEFS),
    targets: createTargets(TARGET_DEFS),
    rolloverDefs: ROLLOVER_DEFS,
    balls: [],
    reserveBalls: 2,
    particles: createParticles(),
    scoring: createScoring(),
    lights: createLights(),
    input: createInput(),
    hudElements: findHudElements(),
    state: 'title',
    paused: false,
    frozen: false,
    staging: null,
    shake: 0,
    time: 0,
    neonTimer: 0,
    prevLeftPressed: false,
    prevRightPressed: false,
    lastFrame: 0,
  };

  attachInput(game.input, canvas);
  return game;
}

// Start (or restart) a full game: three balls, targets up, lamps off.
export function startGame(game) {
  resetGame(game.scoring);
  resetTargets(game.targets);
  clearRollovers(game.lights);
  game.lights.jackpot = false;
  game.lights.ballSave = false;
  game.balls = [createPlungerBall()];
  game.reserveBalls = 2;
  game.particles = createParticles();
  game.state = 'playing';
  game.paused = false;
  game.neonTimer = 0;
  showMessage(game.scoring, 'BALL 1 — GOOD LUCK', 2.5);
}

// Put the next ball in the plunger lane, or end the game.
function serveNextBall(game) {
  if (game.reserveBalls > 0) {
    game.reserveBalls -= 1;
    game.balls.push(createPlungerBall());
    const ballNumber = 3 - game.reserveBalls;
    showMessage(game.scoring, `BALL ${ballNumber}`, 2);
  } else {
    finishGame(game.scoring);
    game.state = 'gameover';
    playGameOver();
  }
}

// One physics substep for one live ball: walls, then the parts that
// need scoring (bumpers, slingshots, targets, ramps, rollovers).
function stepBallPhysics(game, ball, h) {
  if (ball.state === 'ramp') {
    const result = updateRampBall(ball.ramp, ball, h);
    if (result === 'done') {
      addPoints(game.scoring, RAMP_POINTS, 'RAMP');
      spawnPopup(game.particles, ball.x, ball.y - 30, `+${(RAMP_POINTS * game.scoring.multiplier).toLocaleString('en-US')}`);
      playRamp();
    }
    return;
  }
  if (ball.state !== 'active') return;

  stepBall(ball, game.walls, [], h);

  // Flippers.
  for (const side of ['left', 'right']) {
    const impact = collideFlipperBall(game.flippers[side], ball);
    if (impact > 120) playFlipper();
  }

  // Bumpers.
  for (const bumper of game.bumpers) {
    if (checkBumperHit(bumper, ball)) {
      ball.touchedSinceLaunch = true;
      addPoints(game.scoring, BUMPER_POINTS, 'BUMPER');
      spawnBurst(game.particles, bumper.def.x, bumper.def.y, '#ff2d95', 12);
      spawnPopup(game.particles, bumper.def.x, bumper.def.y - 40, `+${(BUMPER_POINTS * game.scoring.multiplier).toLocaleString('en-US')}`);
      playBump();
    }
  }

  // Slingshot faces (not in the wall list: a hit must score).
  for (const sling of game.slingshots) {
    for (const seg of sling.segments) {
      const impact = collideSegment(ball, seg);
      if (impact !== null && impact > 40) {
        ball.touchedSinceLaunch = true;
        addPoints(game.scoring, SLINGSHOT_POINTS, 'SLINGSHOT');
        spawnBurst(game.particles, ball.x, ball.y, '#22d3ee', 6, 160);
        playBump();
      }
    }
  }

  // Drop targets.
  for (const target of game.targets) {
    if (checkTargetHit(target, ball)) {
      ball.touchedSinceLaunch = true;
      addPoints(game.scoring, 5000, `TARGET ${target.def.letter}`);
      spawnBurst(game.particles, target.def.x, target.def.y, '#ffe66d', 10);
      playTarget(game.scoring.combo);
      if (allTargetsDown(game.targets)) {
        onNeonComplete(game.scoring);
        game.neonTimer = NEON_RESET_SECONDS;
        playJackpot();
      }
    }
  }

  // Ramp gates.
  for (const ramp of game.ramps) {
    if (checkRampEntry(ramp, ball)) {
      ball.touchedSinceLaunch = true;
      showMessage(game.scoring, 'ON THE RAMP…', 1.2);
    }
  }

  // Skill-shot gate: only counts if the ball has touched nothing
  // else since launch (walls do not count).
  if (!ball.touchedSinceLaunch) {
    const dist = Math.hypot(ball.x - SKILL_GATE.x, ball.y - SKILL_GATE.y);
    if (dist < SKILL_GATE.r) {
      ball.touchedSinceLaunch = true;
      onSkillShot(game.scoring);
      spawnBurst(game.particles, ball.x, ball.y, '#ffe66d', 18);
      playJackpot();
    }
  }

  // Rollover stars — the centre star is the jackpot gate when lit.
  for (let i = 0; i < game.rolloverDefs.length; i += 1) {
    const def = game.rolloverDefs[i];
    const dist = Math.hypot(ball.x - def.x, ball.y - def.y);
    if (dist > def.r + ball.r) continue;
    if (i === 1 && game.scoring.jackpotLit) {
      onJackpot(game.scoring);
      setJackpot(game.lights, false);
      spawnBurst(game.particles, def.x, def.y, '#fbbf24', 26, 380);
      spawnPopup(game.particles, def.x, def.y - 40, `JACKPOT +${JACKPOT_POINTS.toLocaleString('en-US')}`, '#fbbf24');
      playJackpot();
      game.balls.push(createMultiballBall());
      showMessage(game.scoring, 'MULTIBALL!', 3);
      continue;
    }
    if (!game.lights.rollovers[i]) {
      setRollover(game.lights, i, true);
      ball.touchedSinceLaunch = true;
      addPoints(game.scoring, ROLLOVER_POINTS, 'ROLLOVER');
      playRollover();
      if (allRolloversLit(game.lights)) {
        onRolloverComplete(game.scoring);
        clearRollovers(game.lights);
      }
    }
  }

  // A ball that fell back into the lane and stopped is ready to
  // launch again instead of sitting there dead.
  if (ball.x > PLUNGER.laneLeft && ball.y > 850 && Math.hypot(ball.vx, ball.vy) < 40) {
    ball.state = 'plunger';
    ball.x = PLUNGER.x;
    ball.y = PLUNGER.restY;
    ball.vx = 0;
    ball.vy = 0;
    ball.saveTimer = 5;
    ball.saveUsed = false;
  }

  // Stuck-ball rescue: a live ball that has barely moved for 4 seconds
  // (wedged where the flippers cannot reach it) gets a small pop, so
  // the game can never soft-lock on a dead ball. Plunger balls and
  // ramp rides are excluded — only free, live balls count.
  if (ball.state === 'active') {
    if (Math.hypot(ball.vx, ball.vy) < 30) {
      ball.stillTime = (ball.stillTime || 0) + h;
    } else {
      ball.stillTime = 0;
    }
    if (ball.stillTime > 4) {
      ball.stillTime = 0;
      ball.vx = (Math.random() < 0.5 ? -1 : 1) * 140;
      ball.vy = -320;
      showMessage(game.scoring, 'STUCK BALL — NUDGED FREE', 2);
    }
  }

  // Drain.
  if (ball.y > DRAIN_Y) {
    const outcome = drainBall(ball);
    if (outcome === 'saved') {
      showMessage(game.scoring, 'BALL SAVED!', 2);
      spawnBurst(game.particles, 380, 880, '#4ade80', 16);
      playBallSave();
    } else {
      playDrain();
      spawnBurst(game.particles, ball.x, 900, '#ef4444', 10);
      game.balls = game.balls.filter((b) => b !== ball);
      if (game.balls.length === 0) serveNextBall(game);
    }
  }

  // Safety net: a live ball must never leave the table. If physics
  // ever lets one out (it should not), treat it as drained instead
  // of letting the game soft-lock with a ball nobody can reach.
  if (ball.state === 'active' && (ball.x < -60 || ball.x > 820 || ball.y < -60 || ball.y > 1000)) {
    game.balls = game.balls.filter((b) => b !== ball);
    if (game.balls.length === 0) serveNextBall(game);
  }
}

// One frame of game logic (skipped while paused, frozen or on a menu).
function updateGame(game, dt) {
  game.time += dt;
  updateInput(game.input, dt);
  updateScoring(game.scoring, dt);
  updateLights(game.lights, dt);
  updateBumpers(game.bumpers, dt);
  updateRamps(game.ramps, dt);
  updateTargets(game.targets, dt);
  updateParticles(game.particles, dt);
  game.shake *= Math.exp(-6 * dt);

  // Flipper snap sounds on the press edge.
  if (game.input.leftFlipper && !game.prevLeftPressed) playFlipper();
  if (game.input.rightFlipper && !game.prevRightPressed) playFlipper();
  game.prevLeftPressed = game.input.leftFlipper;
  game.prevRightPressed = game.input.rightFlipper;

  // Nudge.
  const nudge = consumeNudge(game.input);
  if (nudge) {
    for (const ball of game.balls) {
      if (ball.state === 'active') {
        ball.vx += nudge.x;
        ball.vy += nudge.y;
        clampSpeed(ball);
      }
    }
    game.shake = 7;
  }

  // Launch.
  const launchPower = consumeLaunch(game.input);
  if (launchPower !== null && game.state === 'playing') {
    const plungerBall = game.balls.find((ball) => ball.state === 'plunger');
    if (plungerBall) {
      launchBall(plungerBall, launchPower, game.time);
      playLaunch();
    }
  }

  // Flippers follow the keys.
  setFlipperPressed(game.flippers.left, game.input.leftFlipper);
  setFlipperPressed(game.flippers.right, game.input.rightFlipper);
  updateFlipper(game.flippers.left, dt);
  updateFlipper(game.flippers.right, dt);

  // N-E-O-N targets come back up a couple of seconds after the bonus.
  if (game.neonTimer > 0) {
    game.neonTimer -= dt;
    if (game.neonTimer <= 0) resetTargets(game.targets);
  }

  // Physics in fixed substeps.
  const substeps = Math.max(1, Math.ceil(dt / SUBSTEP));
  const h = dt / substeps;
  for (let i = 0; i < substeps; i += 1) {
    for (const ball of [...game.balls]) {
      tickBallSave(ball, h);
      stepBallPhysics(game, ball, h);
    }
  }

  // Ball trail: a fading dot behind any fast ball.
  for (const ball of game.balls) {
    if (ball.state === 'active' && Math.hypot(ball.vx, ball.vy) > 500) {
      spawnTrailDot(game.particles, ball.x, ball.y, '#67e8f9');
    }
  }

  // Lamp mirrors.
  setJackpot(game.lights, game.scoring.jackpotLit);
  const anySave = game.balls.some((ball) => ball.saveTimer > 0 && !ball.saveUsed);
  setBallSave(game.lights, anySave);
  setRampHints(game.lights, game.scoring.jackpotLit, game.scoring.multiplier > 1);

  // HUD.
  renderHud(game.hudElements, {
    score: game.scoring.score,
    highScore: game.scoring.highScore,
    multiplier: game.scoring.multiplier,
    ballsLeft: game.balls.length + game.reserveBalls,
    combo: game.scoring.combo,
    message: game.scoring.message,
    neonLetters: game.targets.map((target) => target.def.letter),
    neonLit: game.targets.map((target) => target.down),
    jackpotLit: game.scoring.jackpotLit,
    ballSaveLit: anySave,
    launchPower: game.input.launchPower,
  });
}

// Stage a fixed scene for a screenshot: real game state, frozen in
// place, rendered by the same code as live play. `kind` is one of
// cover, ramp, bumper, jackpot.
function stageShot(game, kind) {
  game.staging = kind;
  game.frozen = true;
  startGame(game);
  const scoring = game.scoring;

  if (kind === 'cover') {
    scoring.score = 184500;
    scoring.ballsLeft = 2;
    game.reserveBalls = 1;
    game.targets[0].down = true;
    game.targets[1].down = true;
    setRollover(game.lights, 0, true);
    setRollover(game.lights, 2, true);
    game.bumpers[0].flash = 0.7;
    const ball = game.balls[0];
    ball.state = 'active';
    ball.x = 380;
    ball.y = 430;
    ball.vx = -160;
    ball.vy = -280;
    ball.saveTimer = 0;
    showMessage(scoring, 'NEON NIGHTS — FLIPPER UP!', 99);
    spawnTrailDot(game.particles, 400, 470, '#67e8f9');
    spawnTrailDot(game.particles, 415, 500, '#67e8f9');
  } else if (kind === 'ramp') {
    scoring.score = 96000;
    scoring.combo = 4;
    game.reserveBalls = 2;
    const ball = game.balls[0];
    ball.state = 'ramp';
    ball.ramp = game.ramps[0];
    ball.rampDistance = 320;
    const points = game.ramps[0].def.points;
    ball.x = points[2].x;
    ball.y = points[2].y;
    ball.saveTimer = 0;
    game.ramps[0].flash = 0.8;
    showMessage(scoring, 'RAMP +10,000', 99);
  } else if (kind === 'bumper') {
    scoring.score = 243000;
    scoring.multiplier = 2;
    scoring.multiplierTimer = 12;
    scoring.combo = 7;
    game.reserveBalls = 1;
    game.targets[0].down = true;
    game.targets[1].down = true;
    game.targets[2].down = true;
    game.bumpers[0].flash = 1;
    game.bumpers[1].flash = 0.8;
    game.bumpers[2].flash = 0.8;
    const ball = game.balls[0];
    ball.state = 'active';
    ball.x = 380;
    ball.y = 250;
    ball.vx = 220;
    ball.vy = 320;
    ball.saveTimer = 0;
    spawnBurst(game.particles, 380, 185, '#ff2d95', 14);
    showMessage(scoring, 'BUMPER +1,000  •  COMBO x7', 99);
  } else if (kind === 'jackpot') {
    scoring.score = 875000;
    scoring.jackpotLit = true;
    scoring.multiplier = 2;
    scoring.multiplierTimer = 15;
    game.reserveBalls = 1;
    setRollover(game.lights, 0, true);
    setRollover(game.lights, 1, true);
    setRollover(game.lights, 2, true);
    setJackpot(game.lights, true);
    const ball = game.balls[0];
    ball.state = 'active';
    ball.x = 380;
    ball.y = 320;
    ball.vx = 0;
    ball.vy = 200;
    ball.saveTimer = 0;
    spawnBurst(game.particles, 380, 128, '#fbbf24', 20, 300);
    showMessage(scoring, '★ JACKPOT LIT — HIT THE CENTRE STAR ★', 99);
  }
}

// The main loop: fixed-dt logic, draw every frame.
function loop(game, timestamp) {
  requestAnimationFrame((next) => loop(game, next));
  const dt = Math.min(1 / 30, (timestamp - game.lastFrame) / 1000 || 1 / 60);
  game.lastFrame = timestamp;

  if (consumeRestart(game.input)) {
    ensureAudio();
    startGame(game);
  }
  if (consumePause(game.input) && game.state === 'playing') {
    game.paused = !game.paused;
  }
  if (consumeMute(game.input)) {
    setMuted(!isMuted());
  }

  if (game.state === 'title') {
    // Any flipper press or launch starts the game from the title.
    // A launch release starts the game AND launches with that press's
    // power, so one Space press is enough to get the first ball up
    // the lane instead of swallowing the launch as a mere "start".
    const launchPower = consumeLaunch(game.input);
    if (launchPower !== null) {
      ensureAudio();
      startGame(game);
      const plungerBall = game.balls.find((ball) => ball.state === 'plunger');
      if (plungerBall) {
        launchBall(plungerBall, launchPower, game.time);
        playLaunch();
      }
    } else if (game.input.leftFlipper || game.input.rightFlipper) {
      ensureAudio();
      startGame(game);
    }
    updateLights(game.lights, dt);
    updateParticles(game.particles, dt);
  } else if (game.state === 'playing' && !game.paused && !game.frozen) {
    updateGame(game, dt);
  } else {
    // Game over / paused / frozen: keep lamps and particles alive.
    updateLights(game.lights, dt);
    updateParticles(game.particles, dt);
    if (game.state === 'playing') {
      renderHud(game.hudElements, {
        score: game.scoring.score,
        highScore: game.scoring.highScore,
        multiplier: game.scoring.multiplier,
        ballsLeft: game.balls.length + game.reserveBalls,
        combo: game.scoring.combo,
        message: game.scoring.message,
        neonLetters: game.targets.map((target) => target.def.letter),
        neonLit: game.targets.map((target) => target.down),
        jackpotLit: game.scoring.jackpotLit,
        ballSaveLit: game.balls.some((ball) => ball.saveTimer > 0 && !ball.saveUsed),
        launchPower: game.input.launchPower,
      });
    }
  }

  drawGame(game.ctx, game);

  // Debug readout for headless test runs (score, state, ball count).
  const stateEl = document.getElementById('state');
  if (stateEl && game.time - (game.lastStateWrite || 0) > 0.5) {
    game.lastStateWrite = game.time;
    stateEl.textContent = JSON.stringify({
      state: game.state,
      score: game.scoring.score,
      balls: game.balls.length,
      reserve: game.reserveBalls,
      ballY: game.balls[0] ? Math.round(game.balls[0].y) : null,
      ballState: game.balls[0] ? game.balls[0].state : null,
    });
  }
}

function boot() {
  const canvas = document.getElementById('table');
  const game = createGame(canvas);
  window.__neonNights = game;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot === 'cover' || shot === 'ramp' || shot === 'bumper' || shot === 'jackpot') {
    stageShot(game, shot);
  } else {
    game.balls = [createPlungerBall()];
  }

  requestAnimationFrame((timestamp) => {
    game.lastFrame = timestamp;
    loop(game, timestamp);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
