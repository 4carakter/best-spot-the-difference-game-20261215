// Tiny WebAudio synth: every sound is generated, no audio files are loaded.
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

function tone(freq, start, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function soundFound(streak = 0) {
  const base = 660 + Math.min(streak, 6) * 60;
  tone(base, 0, 0.16, 'sine', 0.18);
  tone(base * 1.5, 0.07, 0.22, 'sine', 0.16);
}

export function soundWrong() {
  tone(190, 0, 0.2, 'triangle', 0.14, 130);
}

export function soundHint() {
  tone(880, 0, 0.14, 'sine', 0.1);
  tone(1174, 0.1, 0.2, 'sine', 0.1);
}

export function soundClick() {
  tone(520, 0, 0.07, 'triangle', 0.08);
}

export function soundLevelClear() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, 'sine', 0.16));
}

export function soundGameOver() {
  [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.34, 'triangle', 0.14));
}
