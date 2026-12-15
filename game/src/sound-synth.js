// sound-synth.js — tiny WebAudio chimes, synthesized on the fly so the
// market needs no audio files. Everything is best-effort: if the browser
// refuses an AudioContext, the hunt stays happily silent.

let audioContext = null;

function ensureContext() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }
  try {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  } catch {
    return null;
  }
  return audioContext;
}

function tone(freq, startOffset, duration, type = 'sine', volume = 0.16) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

// A bright two-note sparkle that climbs with the player's streak.
export function playFoundChime(streak = 1) {
  const base = 660 * Math.pow(1.059, Math.min(streak - 1, 8));
  tone(base, 0, 0.22, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.3, 'sine', 0.16);
  tone(base * 2, 0.14, 0.36, 'triangle', 0.1);
}

// A soft low thud for a wrong tap — noticeable, never punishing to hear.
export function playWrongThud() {
  tone(150, 0, 0.22, 'triangle', 0.2);
  tone(105, 0.03, 0.26, 'sine', 0.16);
}

// Firefly shimmer when a hint is spent.
export function playHintShimmer() {
  [880, 1174, 1568].forEach((freq, i) => tone(freq, i * 0.07, 0.28, 'sine', 0.09));
}

// Little fanfare arpeggio for clearing a scene.
export function playClearFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.11, 0.42, 'triangle', 0.16));
  tone(1318, 0.48, 0.6, 'sine', 0.14);
}

// The lantern clock guttering out.
export function playTimeUp() {
  [392, 330, 262].forEach((freq, i) => tone(freq, i * 0.16, 0.4, 'triangle', 0.15));
}
