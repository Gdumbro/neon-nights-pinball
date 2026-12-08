// audio.js — synthesised sound effects with WebAudio.
// No audio files: every sound is an oscillator built on the fly.
// The context is created on the first user gesture (browsers block
// audio before interaction), and every play call is a safe no-op
// until then, so the game can never crash on sound.
let audioContext = null;
let masterGain = null;
let muted = false;

// M toggles sound on and off. Returns the new muted state.
export function setMuted(nextMuted) {
  muted = nextMuted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.18;
  return muted;
}

export function isMuted() {
  return muted;
}

// Call from the first key/click handler. Safe to call repeatedly.
export function ensureAudio() {
  if (typeof window === 'undefined') return false;
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    audioContext = new AudioCtor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.18;
    masterGain.connect(audioContext.destination);
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return true;
}

// One short tone. slideTo bends the pitch (up for a launch, down
// for a drain); type picks the voice (square = arcade, sine = soft).
function tone(freq, duration, type = 'square', volume = 1, slideTo = null, delay = 0) {
  if (!audioContext || !masterGain || muted) return;
  const start = audioContext.currentTime + delay;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
  }
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

// Bumper hit: a bright thock.
export function playBump() {
  tone(190, 0.09, 'square', 0.9, 120);
  tone(950, 0.05, 'sine', 0.5, 1400);
}

// Flipper snap: a short click.
export function playFlipper() {
  tone(620, 0.04, 'square', 0.5, 900);
}

// Drop target: a clear ping that rises with the combo.
export function playTarget(combo = 0) {
  const base = 520 + Math.min(combo, 8) * 60;
  tone(base, 0.12, 'sine', 0.8, base * 1.5);
}

// Ramp ride: a rising sweep as the ball climbs the rail.
export function playRamp() {
  tone(300, 0.35, 'sine', 0.7, 1200);
}

// Rollover star: a soft chime.
export function playRollover() {
  tone(880, 0.1, 'sine', 0.6, 1320);
}

// Launch: a whoosh up the lane.
export function playLaunch() {
  tone(160, 0.3, 'sawtooth', 0.4, 700);
}

// Ball saved: a hopeful two-note lift.
export function playBallSave() {
  tone(440, 0.12, 'sine', 0.7);
  tone(660, 0.18, 'sine', 0.7, null, 0.1);
}

// Drain: a low falling note.
export function playDrain() {
  tone(320, 0.4, 'sawtooth', 0.5, 70);
}

// Jackpot: a bright four-note arpeggio.
export function playJackpot() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => tone(freq, 0.16, 'square', 0.6, null, i * 0.09));
}

// Game over: three slow descending notes.
export function playGameOver() {
  const notes = [392, 311, 233];
  notes.forEach((freq, i) => tone(freq, 0.3, 'triangle', 0.6, null, i * 0.22));
}
