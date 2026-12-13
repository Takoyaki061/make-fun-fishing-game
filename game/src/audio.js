// Tiny WebAudio synth: splashes, reel clicks, bite plip, landing thump.
// No audio files, everything is oscillators and filtered noise.
let ctx = null;
let muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.15, freq = 900, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast() { noise(0.25, 0.06, 2400); tone(700, 0.22, 'sine', 0.03, 300); },
  splash(big = 1) { noise(0.35 * big, 0.16 * big, 1100); tone(320, 0.18, 'sine', 0.05, 140); },
  nibble() { tone(880, 0.07, 'sine', 0.05, 660); },
  bite() { tone(1180, 0.12, 'triangle', 0.16, 1560); noise(0.2, 0.12, 1600); },
  hook() { tone(520, 0.14, 'triangle', 0.14, 900); },
  reel() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.015); },
  strain() { tone(140, 0.2, 'sawtooth', 0.035, 110); },
  snap() { noise(0.12, 0.2, 3200); tone(1600, 0.25, 'sawtooth', 0.08, 240); },
  land() { noise(0.4, 0.2, 800); tone(196, 0.35, 'triangle', 0.16, 147); tone(392, 0.3, 'triangle', 0.1, null, 0.09); },
  coin() { tone(1318, 0.1, 'triangle', 0.1); tone(1760, 0.16, 'triangle', 0.1, null, 0.07); },
  buy() { tone(784, 0.1, 'triangle', 0.1); tone(1046, 0.14, 'triangle', 0.1, null, 0.08); },
  deny() { tone(220, 0.16, 'square', 0.05, 185); },
  dusk() { tone(523, 0.5, 'sine', 0.07); tone(659, 0.5, 'sine', 0.06, null, 0.18); tone(784, 0.7, 'sine', 0.06, null, 0.36); },
};
