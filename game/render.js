// render.js — draws the NEON NIGHTS table on the canvas.
// Neon look: a dark violet table, cyan walls, magenta bumpers, amber
// lamps. Every lamp reads its state from the game objects, so what
// the player sees is always what the game thinks is lit.
import { TABLE_W, TABLE_H, TARGET_W, TARGET_H, DRAIN_Y, PLUNGER } from './table.js';
import { flipperSegment } from './flippers.js';
import { drawParticles } from './particles.js';
import { isJackpotBlinking } from './lights.js';

const COLORS = {
  backgroundTop: '#150a33',
  backgroundBottom: '#070312',
  wall: '#22d3ee',
  wallDim: '#155e75',
  bumperRing: '#ff2d95',
  bumperCap: '#ffd166',
  rampRail: '#34d399',
  rampArrow: '#a7f3d0',
  targetLit: '#ffe66d',
  targetDark: '#3f3f46',
  flipper: '#f472b6',
  ball: '#ffffff',
  ballGlow: '#67e8f9',
  drain: '#ef4444',
  text: '#e2e8f0',
  textDim: '#94a3b8',
};

function neonLine(ctx, x1, y1, x2, y2, color, width = 3) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawBackground(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, TABLE_H);
  gradient.addColorStop(0, COLORS.backgroundTop);
  gradient.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);

  // Faint starfield dots so the table never looks empty.
  ctx.save();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 173 + 41) % TABLE_W;
    const y = (i * 97 + 23) % TABLE_H;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawWalls(ctx, game) {
  for (const wall of game.walls) {
    neonLine(ctx, wall.x1, wall.y1, wall.x2, wall.y2, COLORS.wall, 3);
  }
  // The plunger lane gets a divider glow and a spring at the bottom.
  neonLine(ctx, PLUNGER.laneLeft, 150, PLUNGER.laneLeft, 740, COLORS.rampRail, 2);
  ctx.save();
  ctx.strokeStyle = COLORS.rampRail;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const y = 860 + i * 8;
    ctx.moveTo(672, y);
    ctx.lineTo(698, y + 5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawSlingshots(ctx, game) {
  for (const sling of game.slingshots) {
    const pts = sling.points;
    ctx.save();
    ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
    ctx.strokeStyle = COLORS.wall;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.wall;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawBumpers(ctx, game) {
  for (const bumper of game.bumpers) {
    const { x, y, r } = bumper.def;
    const glow = 10 + bumper.flash * 26;
    ctx.save();
    // Outer ring.
    ctx.strokeStyle = COLORS.bumperRing;
    ctx.lineWidth = 5;
    ctx.shadowColor = COLORS.bumperRing;
    ctx.shadowBlur = glow;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    // Inner cap: bright when just hit.
    const capColor = bumper.flash > 0.4 ? '#ffffff' : COLORS.bumperCap;
    ctx.fillStyle = capColor;
    ctx.shadowColor = capColor;
    ctx.shadowBlur = glow;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1000', x, y + r + 16);
    ctx.restore();
  }
}

function drawRamps(ctx, game) {
  for (const ramp of game.ramps) {
    const pts = ramp.def.points;
    ctx.save();
    ctx.strokeStyle = COLORS.rampRail;
    ctx.lineWidth = 3;
    ctx.shadowColor = COLORS.rampRail;
    ctx.shadowBlur = 6 + ramp.flash * 18;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();
    ctx.restore();

    // Arrows along the rail so the ramp reads as a ramp.
    ctx.save();
    ctx.fillStyle = ramp.lit || ramp.flash > 0.3 ? '#ffffff' : COLORS.rampArrow;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    for (let i = 1; i < pts.length - 1; i += 2) {
      ctx.fillText('▲', pts[i].x, pts[i].y);
    }
    ctx.restore();

    // The gate mouth.
    const gate = ramp.def.gate;
    ctx.save();
    ctx.strokeStyle = ramp.flash > 0.3 ? '#ffffff' : COLORS.rampRail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawTargets(ctx, game) {
  for (const target of game.targets) {
    const { x, y, letter } = target.def;
    const lit = target.down;
    ctx.save();
    ctx.fillStyle = lit ? COLORS.targetLit : '#27272a';
    ctx.strokeStyle = lit ? '#ffffff' : COLORS.targetDark;
    ctx.lineWidth = 2;
    ctx.shadowColor = lit ? COLORS.targetLit : 'transparent';
    ctx.shadowBlur = lit ? 16 : 0;
    ctx.beginPath();
    ctx.rect(x - TARGET_W / 2, y - TARGET_H / 2, TARGET_W, TARGET_H);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lit ? '#1c1917' : COLORS.textDim;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, x, y + 1);
    ctx.restore();
  }
}

function drawRollovers(ctx, game) {
  const defs = game.rolloverDefs;
  for (let i = 0; i < defs.length; i += 1) {
    const def = defs[i];
    const lit = game.lights.rollovers[i];
    const blink = i === 1 && isJackpotBlinking(game.lights);
    ctx.save();
    ctx.strokeStyle = lit || blink ? '#ffffff' : '#64748b';
    ctx.fillStyle = lit ? '#fbbf24' : 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 2;
    ctx.shadowColor = lit ? '#fbbf24' : 'transparent';
    ctx.shadowBlur = lit ? 18 : 0;
    ctx.beginPath();
    ctx.arc(def.x, def.y, def.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = lit ? '#1c1917' : COLORS.textDim;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★', def.x, def.y + 1);
    ctx.restore();
  }
  // The centre star doubles as the jackpot gate when it is lit.
  if (game.lights.jackpot) {
    ctx.save();
    ctx.fillStyle = '#fff7cc';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 14;
    ctx.fillText('JACKPOT', 380, 96);
    ctx.restore();
  }
}

function drawDrain(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(330, 906, 100, 34);
  ctx.strokeStyle = COLORS.drain;
  ctx.lineWidth = 2;
  ctx.shadowColor = COLORS.drain;
  ctx.shadowBlur = 10;
  ctx.strokeRect(330, 906, 100, 34);
  ctx.fillStyle = game.lights.ballSave ? '#4ade80' : COLORS.drain;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textAlign = 'center';
  const label = game.lights.ballSave ? 'BALL SAVE' : 'DRAIN';
  ctx.fillText(label, 380, 926);
  ctx.restore();
}

function drawFlippers(ctx, game) {
  for (const side of ['left', 'right']) {
    const flipper = game.flippers[side];
    const seg = flipperSegment(flipper);
    ctx.save();
    ctx.strokeStyle = COLORS.flipper;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.shadowColor = COLORS.flipper;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(seg.x1, seg.y1, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBalls(ctx, game) {
  for (const ball of game.balls) {
    if (ball.state === 'drained') continue;
    ctx.save();
    // Glow halo.
    ctx.fillStyle = 'rgba(103, 232, 249, 0.25)';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r + 7, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    const gradient = ctx.createRadialGradient(
      ball.x - 4, ball.y - 5, 2, ball.x, ball.y, ball.r,
    );
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(1, '#94a3b8');
    ctx.fillStyle = gradient;
    ctx.shadowColor = COLORS.ballGlow;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlungerPower(ctx, game) {
  if (game.launchPower <= 0) return;
  const x = PLUNGER.laneRight + 8;
  const height = 120;
  const top = 800;
  ctx.save();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x, top, 10, height);
  ctx.fillStyle = game.launchPower > 0.9 ? '#ef4444' : '#4ade80';
  const fillHeight = height * game.launchPower;
  ctx.fillRect(x, top + height - fillHeight, 10, fillHeight);
  ctx.strokeStyle = COLORS.textDim;
  ctx.lineWidth = 1;
  ctx.strokeRect(x, top, 10, height);
  ctx.restore();
}

function drawOverlayText(ctx, lines, yStart) {
  ctx.save();
  ctx.textAlign = 'center';
  let y = yStart;
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.shadowColor = line.color;
    ctx.shadowBlur = line.glow || 0;
    ctx.fillText(line.text, TABLE_W / 2, y);
    y += line.gap;
  }
  ctx.restore();
}

function drawTitleOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.restore();
  drawOverlayText(ctx, [
    { text: 'NEON NIGHTS', font: 'bold 64px Arial, sans-serif', color: '#ff2d95', gap: 76, glow: 24 },
    { text: 'PINBALL ARCADE', font: 'bold 30px Arial, sans-serif', color: '#22d3ee', gap: 52, glow: 16 },
    { text: 'Light N-E-O-N • Hit the ramps • Chase the JACKPOT', font: '20px Arial, sans-serif', color: COLORS.text, gap: 44 },
    { text: 'PRESS SPACE TO START', font: 'bold 26px Arial, sans-serif', color: '#ffe66d', gap: 46, glow: 12 },
    { text: 'Z / ← left flipper    / / → right flipper', font: '18px Arial, sans-serif', color: COLORS.textDim, gap: 30 },
    { text: 'Hold SPACE to launch • X to nudge • R to restart', font: '18px Arial, sans-serif', color: COLORS.textDim, gap: 30 },
  ], 300);
  if (game.scoring.highScore > 0) {
    drawOverlayText(ctx, [
      { text: `HIGH SCORE ${game.scoring.highScore.toLocaleString('en-US')}`, font: 'bold 20px Arial, sans-serif', color: '#fbbf24', gap: 30 },
    ], 620);
  }
}

function drawGameOverOverlay(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.restore();
  drawOverlayText(ctx, [
    { text: 'GAME OVER', font: 'bold 56px Arial, sans-serif', color: '#ef4444', gap: 70, glow: 20 },
    { text: `FINAL SCORE  ${game.scoring.score.toLocaleString('en-US')}`, font: 'bold 32px Arial, sans-serif', color: '#ffe66d', gap: 52, glow: 10 },
    { text: `HIGH SCORE  ${game.scoring.highScore.toLocaleString('en-US')}`, font: '24px Arial, sans-serif', color: COLORS.text, gap: 44 },
    { text: 'PRESS R TO PLAY AGAIN', font: 'bold 24px Arial, sans-serif', color: '#22d3ee', gap: 40, glow: 10 },
  ], 330);
}

function drawPausedOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.6)';
  ctx.fillRect(0, 0, TABLE_W, TABLE_H);
  ctx.restore();
  drawOverlayText(ctx, [
    { text: 'PAUSED', font: 'bold 48px Arial, sans-serif', color: COLORS.text, gap: 60, glow: 12 },
    { text: 'Press P to resume', font: '20px Arial, sans-serif', color: COLORS.textDim, gap: 30 },
  ], 420);
}

// Draw one full frame: table, lamps, balls, effects, overlays.
export function drawGame(ctx, game) {
  ctx.save();
  if (game.shake > 0.5) {
    const dx = (Math.random() - 0.5) * game.shake;
    const dy = (Math.random() - 0.5) * game.shake;
    ctx.translate(dx, dy);
  }
  drawBackground(ctx);
  drawWalls(ctx, game);
  drawSlingshots(ctx, game);
  drawBumpers(ctx, game);
  drawRamps(ctx, game);
  drawTargets(ctx, game);
  drawRollovers(ctx, game);
  drawDrain(ctx, game);
  drawFlippers(ctx, game);
  drawBalls(ctx, game);
  drawParticles(ctx, game.particles);
  drawPlungerPower(ctx, game);
  ctx.restore();

  if (game.state === 'title') drawTitleOverlay(ctx, game);
  if (game.state === 'gameover') drawGameOverOverlay(ctx, game);
  if (game.paused) drawPausedOverlay(ctx);
}
