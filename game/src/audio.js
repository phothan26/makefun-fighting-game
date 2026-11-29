// Synthesised sound effects through WebAudio only: no audio files, no network.
// Every effect is a short burst of oscillator + noise shaped by a gain envelope.
// The context is created lazily on the first user gesture, so browsers that
// block autoplay never see a sound call before the player has clicked or typed.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freqFrom, freqTo, dur, type, volume) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + dur);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, volume, filterFreq) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  punch() { tone(180, 70, 0.09, 'square', 0.22); noise(0.06, 0.18, 1800); },
  kick() { noise(0.14, 0.25, 900); tone(120, 45, 0.14, 'sine', 0.3); },
  block() { tone(900, 620, 0.06, 'triangle', 0.16); },
  whiff() { noise(0.08, 0.1, 2400); },
  jump() { tone(280, 520, 0.1, 'sine', 0.1); },
  special() { tone(90, 40, 0.3, 'sawtooth', 0.32); noise(0.25, 0.28, 700); },
  ko() { tone(70, 28, 0.7, 'sawtooth', 0.4); noise(0.6, 0.35, 500); },
  bell() { tone(880, 880, 0.5, 'sine', 0.22); tone(1320, 1320, 0.4, 'sine', 0.12); },
  select() { tone(520, 780, 0.07, 'triangle', 0.14); },
};
