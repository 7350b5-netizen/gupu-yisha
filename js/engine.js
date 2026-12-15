/**
 * Optional in-browser engine for off-tree play (V5.9.0).
 * Lazy-loaded only when the player leaves the precomputed tree. Every failure path rejects or resolves null,
 * so the caller can fall back to the built-in alpha-beta AI and the game never waits on the engine for long.
 * The engine speaks UCI; its xiangqi ranks are 1..10 where our UCI uses 0..9.
 */
const ENGINE_URL = new URL("../engine/stockfish.js", import.meta.url).href;
const HOST_URL = new URL("../engine/host.js?v=v5.9.0", import.meta.url).href;

export const ENGINE_STATE = {
  state: "idle", // idle | loading | ready | failed | unsupported
  reason: "",
  loadMs: 0,
  moves: 0,
  lastMs: 0,
  lastDepth: 0,
  lastScore: "",
  lastNps: 0,
  fallbacks: 0,
};
if (typeof window !== "undefined") window.__gupuEngine = ENGINE_STATE;

let sf = null;
let loadPromise = null;
let lines = [];
let listeners = [];
let chain = Promise.resolve();
let waitedOnce = false;

const up = (u) => u.replace(/([a-i])(\d)/g, (m, f, r) => f + (Number(r) + 1));
const down = (u) => u.replace(/([a-i])(\d+)/g, (m, f, r) => f + (Number(r) - 1));

export function engineSupported() {
  try {
    return (
      typeof WebAssembly === "object" &&
      typeof SharedArrayBuffer === "function" &&
      typeof self !== "undefined" &&
      self.crossOriginIsolated === true
    );
  } catch {
    return false;
  }
}

function emit(line) {
  lines.push(line);
  for (const fn of listeners.slice()) fn(line);
}

function waitFor(pred, ms) {
  return new Promise((resolve, reject) => {
    const hit = lines.find(pred);
    if (hit !== undefined) return resolve(hit);
    const timer = setTimeout(() => {
      listeners = listeners.filter((x) => x !== fn);
      reject(new Error("engine timeout"));
    }, ms);
    const fn = (line) => {
      if (pred(line)) {
        clearTimeout(timer);
        listeners = listeners.filter((x) => x !== fn);
        resolve(line);
      }
    };
    listeners.push(fn);
  });
}

function fail(reason) {
  ENGINE_STATE.state = ENGINE_STATE.state === "unsupported" ? "unsupported" : "failed";
  ENGINE_STATE.reason = String(reason && reason.message ? reason.message : reason);
  try {
    if (sf && sf.terminate) sf.terminate();
  } catch {
    /* ignore */
  }
  sf = null;
}

/** Start loading the engine in the background. Safe to call many times. */
export function preloadEngine(timeoutMs = 20000) {
  if (loadPromise) return loadPromise;
  if (!engineSupported()) {
    ENGINE_STATE.state = "unsupported";
    ENGINE_STATE.reason = typeof self !== "undefined" && self.crossOriginIsolated ? "no wasm" : "not cross-origin isolated";
    loadPromise = Promise.reject(new Error(ENGINE_STATE.reason));
    loadPromise.catch(() => {});
    return loadPromise;
  }
  ENGINE_STATE.state = "loading";
  const t0 = performance.now();
  const work = (async () => {
    // The engine lives in its own worker (engine/host.js): the page's main thread only passes text lines back and forth.
    const w = new Worker(HOST_URL);
    const inst = { postMessage: (c) => w.postMessage({ type: "cmd", cmd: c }), terminate: () => w.terminate() };
    sf = inst;
    await new Promise((resolve, reject) => {
      w.onmessage = (event) => {
        const d = event.data || {};
        if (d.type === "line") emit(d.line);
        else if (d.type === "ready") resolve();
        else if (d.type === "error") reject(new Error(d.message || "engine worker failed"));
      };
      w.onerror = (event) => {
        if (event && event.preventDefault) event.preventDefault();
        const err = new Error("engine worker error");
        if (ENGINE_STATE.state === "ready") fail(err);
        reject(err);
      };
      w.postMessage({ type: "init", url: ENGINE_URL });
    });
    const send = (c) => inst.postMessage(c);
    send("uci");
    await waitFor((l) => l === "uciok", 8000);
    send("setoption name UCI_Variant value xiangqi");
    send("setoption name Threads value 1");
    send("setoption name Hash value 16");
    send("isready");
    await waitFor((l) => l === "readyok", 8000);
    ENGINE_STATE.state = "ready";
    ENGINE_STATE.loadMs = Math.round(performance.now() - t0);
  })();
  loadPromise = Promise.race([
    work,
    new Promise((_, rej) => setTimeout(() => rej(new Error("engine load timeout")), timeoutMs)),
  ]).catch((e) => {
    fail(e);
    throw e;
  });
  loadPromise.catch(() => {});
  return loadPromise;
}

/**
 * Ask the engine for a move. Resolves {uci, depth, score, ms} or null when the engine is unavailable,
 * too slow to load within waitLoadMs, times out, or answers with something the caller can't verify.
 */
export function engineMove(fen, legalUcis, { movetime = 1500, waitLoadMs = 2500, history = null } = {}) {
  const run = async () => {
    if (ENGINE_STATE.state === "failed" || ENGINE_STATE.state === "unsupported") return null;
    // Only the first off-tree move may wait for a slow download; after that a still-loading engine is skipped at once.
    if (ENGINE_STATE.state === "loading" && waitedOnce) return null;
    let ready;
    try {
      ready = await Promise.race([
        preloadEngine().then(() => true),
        new Promise((r) => setTimeout(() => r(false), waitLoadMs)),
      ]);
    } catch {
      return null;
    }
    if (!ready || !sf) {
      waitedOnce = true;
      return null;
    }
    const hardMs = movetime + 2000;
    lines = [];
    const mark = lines.length;
    try {
      // With the game history the engine sees repetitions (so it does not shuffle a won position into a draw).
      if (history && history.fen && history.moves && history.moves.length) {
        sf.postMessage("position fen " + history.fen + " moves " + history.moves.map(up).join(" "));
      } else {
        sf.postMessage("position fen " + fen);
      }
      // (test hook: lets QA prove the hard timeout falls back instead of hanging)
      if (!(typeof window !== "undefined" && window.__gupuEngineDropGo)) sf.postMessage("go movetime " + movetime);
      const t0 = performance.now();
      const best = await waitFor((l) => l.startsWith("bestmove"), hardMs);
      const ms = Math.round(performance.now() - t0);
      const uci = down((best.split(/\s+/)[1] || "").trim());
      let depth = 0;
      let score = "";
      let nps = 0;
      for (let i = lines.length - 1; i >= mark; i--) {
        const m = lines[i].match(/^info depth (\d+).*? score (cp|mate) (-?\d+).*? nps (\d+)/);
        if (m) {
          depth = Number(m[1]);
          score = m[2] + " " + m[3];
          nps = Number(m[4]);
          break;
        }
      }
      if (!legalUcis.includes(uci)) throw new Error("engine returned illegal move " + uci);
      ENGINE_STATE.moves += 1;
      ENGINE_STATE.lastMs = ms;
      ENGINE_STATE.lastDepth = depth;
      ENGINE_STATE.lastScore = score;
      ENGINE_STATE.lastNps = nps;
      return { uci, depth, score, ms };
    } catch (e) {
      try {
        sf && sf.postMessage("stop");
      } catch {
        /* ignore */
      }
      fail(e);
      return null;
    }
  };
  const p = chain.then(run, run);
  chain = p.catch(() => {});
  return p;
}

export { up as toEngineUci, down as fromEngineUci };

// ?engdebug=1 shows a small badge so a phone screenshot tells us whether the engine loaded and how fast it answers.
if (typeof document !== "undefined" && /[?&]engdebug=1/.test(location.search)) {
  const mount = () => {
    const el = document.createElement("div");
    el.style.cssText =
      "position:fixed;left:4px;bottom:4px;z-index:99999;font:11px/1.35 monospace;background:rgba(0,0,0,.72);color:#9f9;padding:4px 6px;border-radius:6px;pointer-events:none;max-width:92vw;white-space:pre-wrap";
    document.body.appendChild(el);
    const paint = () => {
      const s = ENGINE_STATE;
      el.textContent =
        "引擎測試 COI:" + (self.crossOriginIsolated ? "是" : "否") + " 狀態:" + s.state + (s.reason ? "(" + s.reason + ")" : "") +
        "\n載入 " + s.loadMs + "ms・引擎手數 " + s.moves + "・退回內建 " + s.fallbacks +
        "\n最近一手 " + s.lastMs + "ms 深度" + s.lastDepth + " " + s.lastScore + " " + Math.round(s.lastNps / 1000) + "k nps";
    };
    paint();
    setInterval(paint, 500);
  };
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount);
}

// Warm up in the background a couple of seconds after the page has loaded (never on data-saver / 2G), so the engine is
// usually ready by the time the tree ends. The game itself never waits for this; a failed warm-up just means the fallback AI.
if (typeof window !== "undefined" && !/[?&]engine=0(&|$)/.test(location.search)) {
  const conn = navigator.connection || {};
  const slow = conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
  if (!slow && engineSupported()) {
    const go = () => setTimeout(() => preloadEngine().catch(() => {}), 2500);
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
  }
}
