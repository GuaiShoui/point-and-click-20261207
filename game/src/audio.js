// The Keeper's Light — every sound is synthesised in WebAudio. No audio
// files, no network. A quiet sea ambience loops underneath; everything else
// is a short blip, sweep or chord.
let ctx = null;
let muted = false;
let ambience = null;

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (ambience) ambience.gain.gain.value = muted ? 0 : 0.05;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const c = ac();
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, filterFreq, vol = 0.1, when = 0) {
  if (muted) return;
  const c = ac();
  const t0 = c.currentTime + when;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filterFreq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

/** Start the sea: low filtered noise, swelling slowly, like waves. */
export function startAmbience() {
  if (ambience) return;
  const c = ac();
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = (Math.random() * 2 - 1) * 0.5;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 320;
  const g = c.createGain();
  g.gain.value = muted ? 0 : 0.05;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.12;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(f).connect(g).connect(c.destination);
  src.start();
  lfo.start();
  ambience = { gain: g };
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  select() { tone(520, 0.08, 'triangle', 0.1); tone(780, 0.1, 'triangle', 0.08, 0.05); },
  page() { noiseBurst(0.25, 1800, 0.12); },
  unlock() { tone(392, 0.1, 'square', 0.07); tone(523, 0.12, 'square', 0.07, 0.09); },
  pour() { noiseBurst(0.7, 700, 0.14); },
  dial() { tone(220, 0.06, 'square', 0.09); },
  wrong() { tone(196, 0.5, 'sawtooth', 0.07, 0, 98); },
  lit() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, i * 0.09));
  },
  dark() {
    [330, 262, 196, 131].forEach((f, i) => tone(f, 0.7, 'triangle', 0.09, i * 0.16));
  },
  gull() { tone(1400, 0.18, 'sine', 0.03, 0, 900); tone(1500, 0.14, 'sine', 0.025, 0.2, 1000); },
};
