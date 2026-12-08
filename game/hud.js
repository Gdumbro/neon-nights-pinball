// hud.js — the arcade side panel next to the table.
// The HUD is plain DOM (score, multiplier, balls, N-E-O-N letters,
// jackpot and ball-save lamps, messages, plunger power). This module
// only writes text and classes; it never owns game state.
export function findHudElements() {
  const byId = (id) => document.getElementById(id);
  return {
    score: byId('hud-score'),
    highScore: byId('hud-high'),
    multiplier: byId('hud-multiplier'),
    balls: byId('hud-balls'),
    combo: byId('hud-combo'),
    message: byId('hud-message'),
    neon: byId('hud-neon'),
    jackpot: byId('hud-jackpot'),
    ballSave: byId('hud-ballsave'),
    powerFill: byId('hud-power-fill'),
    powerWrap: byId('hud-power'),
  };
}

// Render one frame of HUD state. Call every frame; it only touches
// the DOM when a value actually changed.
export function renderHud(elements, state) {
  const scoreText = state.score.toLocaleString('en-US');
  if (elements.score && elements.score.textContent !== scoreText) {
    elements.score.textContent = scoreText;
  }

  const highText = state.highScore.toLocaleString('en-US');
  if (elements.highScore && elements.highScore.textContent !== highText) {
    elements.highScore.textContent = highText;
  }

  const multText = `x${state.multiplier}`;
  if (elements.multiplier && elements.multiplier.textContent !== multText) {
    elements.multiplier.textContent = multText;
    elements.multiplier.classList.toggle('live', state.multiplier > 1);
  }

  if (elements.balls) {
    const ballsText = '●'.repeat(Math.max(0, state.ballsLeft)) || '—';
    if (elements.balls.textContent !== ballsText) {
      elements.balls.textContent = ballsText;
    }
  }

  if (elements.combo) {
    const comboText = state.combo > 1 ? `COMBO x${state.combo}` : '';
    if (elements.combo.textContent !== comboText) {
      elements.combo.textContent = comboText;
    }
  }

  if (elements.message && elements.message.textContent !== state.message) {
    elements.message.textContent = state.message;
  }

  if (elements.neon) {
    const letters = state.neonLetters;
    let html = '';
    for (let i = 0; i < letters.length; i += 1) {
      const letter = letters[i];
      const lit = state.neonLit[i];
      html += `<span class="neon-letter${lit ? ' lit' : ''}">${letter}</span>`;
    }
    if (elements.neon.innerHTML !== html) {
      elements.neon.innerHTML = html;
    }
  }

  if (elements.jackpot) {
    elements.jackpot.classList.toggle('live', state.jackpotLit);
    const jackpotText = state.jackpotLit ? '★ JACKPOT LIT ★' : 'JACKPOT';
    if (elements.jackpot.textContent !== jackpotText) {
      elements.jackpot.textContent = jackpotText;
    }
  }

  if (elements.ballSave) {
    elements.ballSave.classList.toggle('live', state.ballSaveLit);
  }

  if (elements.powerFill && elements.powerWrap) {
    const percent = Math.round(state.launchPower * 100);
    elements.powerFill.style.width = `${percent}%`;
    // Full power reads as danger: the bar turns red past 90%.
    elements.powerFill.style.background = percent > 90 ? '#ef4444' : '#4ade80';
    elements.powerWrap.classList.toggle('charging', state.launchPower > 0);
  }
}
