// Synthesised sound effects with WebAudio: thuds, pops, clicks and fanfares.
// No audio files, no network — every sound is an oscillator + noise burst.
export function createAudio() {
  const state = { ctx: null, enabled: true, unlocked: false };
  return state;
}

export function unlockAudio(state) {
  if (state.unlocked) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    state.ctx = new AC();
    state.unlocked = true;
  } catch {
    state.ctx = null;
  }
}

function tone(state, freq, dur, type, gain, slideTo) {
  if (!state.enabled || !state.ctx) return;
  try {
    const t = state.ctx.currentTime;
    const osc = state.ctx.createOscillator();
    const g = state.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(state.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; never break the game.
  }
}

function noiseBurst(state, dur, gain, lowpass) {
  if (!state.enabled || !state.ctx) return;
  try {
    const t = state.ctx.currentTime;
    const len = Math.floor(state.ctx.sampleRate * dur);
    const buf = state.ctx.createBuffer(1, len, state.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = state.ctx.createBufferSource();
    src.buffer = buf;
    const filter = state.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const g = state.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(state.ctx.destination);
    src.start(t);
  } catch {
    // Audio is decoration; never break the game.
  }
}

export function playThud(state, power) {
  const v = Math.min(1, power / 300);
  if (v < 0.08) return;
  tone(state, 110 + Math.random() * 40, 0.12, 'sine', v * 0.5, 45);
  noiseBurst(state, 0.07, v * 0.25, 500);
}

export function playPop(state) {
  tone(state, 520, 0.09, 'triangle', 0.25, 900);
}

export function playClick(state) {
  tone(state, 880, 0.05, 'square', 0.08, 660);
}

export function playExplosion(state) {
  noiseBurst(state, 0.5, 0.6, 900);
  tone(state, 90, 0.5, 'sine', 0.5, 28);
}

export function playFanfare(state) {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    setTimeout(() => tone(state, f, 0.22, 'triangle', 0.22), i * 110);
  });
}

export function playZap(state) {
  tone(state, 1400, 0.16, 'sawtooth', 0.12, 180);
}
