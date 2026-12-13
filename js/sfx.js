/** 《策馬入城》 board SFX: 落子「喀嚓」 + fierce voice 「吃！」/「將軍！」. Falls back to synthesized tones until decoded. */
import { MOVE_MP3_B64, CAPTURE_MP3_B64, CHECK_MP3_B64 } from "./sfx-assets.js";

let ctx = null;
let muted = false;
const buffers = { move: null, capture: null, check: null };
let decodeStarted = false;
let unlockedOnce = false;
let lastMoveAt = -Infinity;
const VOICE_DELAY = 0.09; // voice call starts ~90 ms after the wood snap
const MASTER_GAIN = 1.0;

export function setMuted(next) {
  muted = !!next;
}

export function isMuted() {
  return muted;
}

function b64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeOne(audio, b64, key) {
  try {
    const bytes = b64ToBytes(b64);
    // Copy into a fresh ArrayBuffer: iOS Safari may detach/reject reused buffers.
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const ok = (buf) => { if (buf) buffers[key] = buf; };
    const fail = () => {};
    const p = audio.decodeAudioData(ab.slice(0), ok, fail);
    if (p && typeof p.then === "function") p.then(ok, fail);
  } catch (e) {
    /* keep synthesized fallback */
  }
}

function startDecode(audio) {
  if (decodeStarted || !audio) return;
  decodeStarted = true;
  decodeOne(audio, MOVE_MP3_B64, "move");
  decodeOne(audio, CAPTURE_MP3_B64, "capture");
  decodeOne(audio, CHECK_MP3_B64, "check");
}

function ensureCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    try { ctx = new AC(); } catch (e) { return null; }
  }
  return ctx;
}

function playSilent(audio) {
  // iOS Safari: starting any source inside the user gesture unlocks output.
  try {
    const b = audio.createBuffer(1, 1, audio.sampleRate || 22050);
    const s = audio.createBufferSource();
    s.buffer = b;
    s.connect(audio.destination);
    s.start(0);
  } catch (e) {}
}

export function unlockAudio() {
  const audio = ensureCtx();
  if (!audio) return;
  if (audio.state === "suspended" || audio.state === "interrupted") {
    try { audio.resume().catch(() => {}); } catch (e) {}
  }
  if (!unlockedOnce) {
    unlockedOnce = true;
    playSilent(audio);
    // iOS 16.4+: let Web Audio play even when the ring/silent switch is on silent.
    try {
      if (navigator.audioSession && navigator.audioSession.type !== "playback") {
        navigator.audioSession.type = "playback";
      }
    } catch (e) {}
  }
  startDecode(audio);
}

/** iPhone / iPad (incl. iPadOS desktop UA) without navigator.audioSession: the ring/silent switch mutes Web Audio. */
export function needsMuteHint() {
  try {
    const ua = navigator.userAgent || "";
    const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return ios && !navigator.audioSession;
  } catch (e) {
    return false;
  }
}

/** In-app browsers (IG / Threads / LINE) sometimes suspend the context when the app is backgrounded. */
export function wireAudioUnlock() {
  const once = () => unlockAudio();
  try {
    document.addEventListener("touchend", once, { passive: true });
    document.addEventListener("keydown", once);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && ctx && ctx.state !== "running") {
        try { ctx.resume().catch(() => {}); } catch (e) {}
      }
    });
  } catch (e) {}
}

function ac() {
  if (muted) return null;
  unlockAudio();
  return ctx;
}

function playSample(audio, buf, delay, gain) {
  const src = audio.createBufferSource();
  src.buffer = buf;
  const g = audio.createGain();
  g.gain.value = gain == null ? MASTER_GAIN : gain;
  src.connect(g);
  g.connect(audio.destination);
  src.start(audio.currentTime + (delay || 0));
}

/** Play the 喀嚓 wood snap once (deduped if capture+check fire in the same instant). */
function playMoveSample(audio) {
  const now = performance.now();
  if (now - lastMoveAt < 30) return;
  lastMoveAt = now;
  playSample(audio, buffers.move, 0);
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

function synthClick(audio) {
  noiseBurst(audio, 0.045, 1400, 0.22);
  tone(audio, 210, 0.07, "sine", 0.12);
}

function synthCapture(audio) {
  noiseBurst(audio, 0.09, 420, 0.32);
  tone(audio, 120, 0.12, "triangle", 0.16);
}

function synthCheck(audio) {
  tone(audio, 740, 0.12, "sine", 0.1);
  window.setTimeout(() => {
    const live = ac();
    if (live) tone(live, 990, 0.16, "sine", 0.09);
  }, 90);
}

export function playClick() {
  const audio = ac();
  if (!audio) return;
  if (buffers.move) playMoveSample(audio);
  else synthClick(audio);
}

export function playCapture() {
  const audio = ac();
  if (!audio) return;
  if (buffers.move && buffers.capture) {
    playMoveSample(audio);
    playSample(audio, buffers.capture, VOICE_DELAY);
  } else if (buffers.move) {
    playMoveSample(audio);
  } else {
    synthCapture(audio);
  }
}

export function playCheck() {
  const audio = ac();
  if (!audio) return;
  if (buffers.move && buffers.check) {
    playMoveSample(audio);
    playSample(audio, buffers.check, VOICE_DELAY);
  } else if (buffers.move) {
    playMoveSample(audio);
  } else {
    synthCheck(audio);
  }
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
