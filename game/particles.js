// particles.js — sparks, trails and floating score popups.
// Everything here is cosmetic: it makes hits feel like hits and
// never changes the ball or the score.
export function createParticles() {
  return { sparks: [], popups: [] };
}

// A burst of sparks at a hit point: bumper, target, ramp gate.
// The list is capped so a long multiball can never grow it without
// bound and slow the frame rate down.
export function spawnBurst(particles, x, y, color, count = 14, speed = 260) {
  if (particles.sparks.length > 400) {
    particles.sparks.splice(0, particles.sparks.length - 400);
  }
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const power = speed * (0.4 + Math.random() * 0.6);
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * power,
      vy: Math.sin(angle) * power - 60,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

// A small fading dot behind the ball, spawned every frame while it
// moves fast — the neon trail.
export function spawnTrailDot(particles, x, y, color) {
  particles.sparks.push({
    x,
    y,
    vx: 0,
    vy: 0,
    life: 0.28,
    maxLife: 0.28,
    color,
    size: 5,
  });
}

// Floating text that rises and fades, e.g. "+10,000" over a ramp.
export function spawnPopup(particles, x, y, text, color = '#ffe66d') {
  particles.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

// Move everything one step; drop what has faded out.
export function updateParticles(particles, dt) {
  for (const spark of particles.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 320 * dt;
    spark.life -= dt;
  }
  particles.sparks = particles.sparks.filter((spark) => spark.life > 0);
  for (const popup of particles.popups) {
    popup.y -= 42 * dt;
    popup.life -= dt;
  }
  particles.popups = particles.popups.filter((popup) => popup.life > 0);
}

// Draw sparks as glowing dots and popups as rising bold text.
export function drawParticles(ctx, particles) {
  ctx.save();
  for (const spark of particles.sparks) {
    const alpha = Math.max(0, spark.life / spark.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = spark.color;
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Arial, sans-serif';
  for (const popup of particles.popups) {
    const alpha = Math.max(0, popup.life / popup.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.restore();
}
