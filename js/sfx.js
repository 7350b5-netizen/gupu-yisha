/** Synthesized wooden clicks. No audio files. */
let ctx = null;
let muted = false;

export function setMuted(next) {
  muted = !!next;
}

export function isMuted() {
  return muted;
}

export function unlockAudio() {
  if (muted) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}

function ac() {
  if (muted) return null;
  unlockAudio();
  return ctx;
}

function envGain(audio, start, peak, dur) {
  const g = audio.createGain();
  const t = audio.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}

function noiseBurst(audio, dur, freq, peak) {
  const n = Math.max(1, Math.floor(audio.sampleRate * dur));
  const buffer = audio.createBuffer(1, n, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const fade = Math.pow(1 - i / n, 2.4);
    data[i] = (Math.random() * 2 - 1) * fade;
  }
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  filter.Q.value = 0.7;
  const g = envGain(audio, 0, peak, dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.destination);
  src.start();
  src.stop(audio.currentTime + dur + 0.02);
}

function tone(audio, freq, dur, type, peak) {
  const o = audio.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, audio.currentTime);
  const g = envGain(audio, 0, peak, dur);
  o.connect(g);
  g.connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + dur + 0.02);
}

export function playClick() {
  const audio = ac();
  if (!audio) return;
  noiseBurst(audio, 0.045, 1400, 0.22);
  tone(audio, 210, 0.07, "sine", 0.12);
}

export function playCapture() {
  const audio = ac();
  if (!audio) return;
  noiseBurst(audio, 0.09, 420, 0.32);
  tone(audio, 120, 0.12, "triangle", 0.16);
}

export function playCheck() {
  const audio = ac();
  if (!audio) return;
  tone(audio, 740, 0.12, "sine", 0.1);
  window.setTimeout(() => {
    const live = ac();
    if (live) tone(live, 990, 0.16, "sine", 0.09);
  }, 90);
}

export function playWin() {
  const audio = ac();
  if (!audio) return;
  [523, 659, 784, 1046].forEach((freq, i) => {
    window.setTimeout(() => {
      const live = ac();
      if (live) tone(live, freq, 0.18, "triangle", 0.08);
    }, i * 110);
  });
}

export function playLoss() {
  const audio = ac();
  if (!audio) return;
  [392, 311, 233].forEach((freq, i) => {
    window.setTimeout(() => {
      const live = ac();
      if (live) tone(live, freq, 0.22, "sine", 0.09);
    }, i * 140);
  });
}
