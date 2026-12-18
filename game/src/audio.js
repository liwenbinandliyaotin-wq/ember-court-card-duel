// Synthesised WebAudio sounds: card snaps, counter chimes, damage thuds, win/lose flourishes.
// No audio files, nothing downloaded. Created lazily on the first user gesture.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0, freq = 1800) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.06, 'triangle', 0.05); },
  deal() { noise(0.09, 0.05, 0, 2400); },
  play() { noise(0.12, 0.09, 0, 1600); tone(220, 0.1, 'triangle', 0.07); },
  flip() { noise(0.16, 0.07, 0, 3000); },
  counter() { tone(880, 0.16, 'sine', 0.1); tone(1318, 0.22, 'sine', 0.09, 0.07); },
  hit(big) { tone(big ? 90 : 130, 0.28, 'sine', 0.2, 0, 45); noise(0.18, 0.1, 0, 500); },
  shield() { tone(520, 0.2, 'triangle', 0.08, 0, 780); },
  tie() { tone(392, 0.14, 'triangle', 0.08); tone(392, 0.14, 'triangle', 0.08, 0.16); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, i * 0.13)); },
  lose() { [440, 349, 293, 220].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, i * 0.16)); },
};
