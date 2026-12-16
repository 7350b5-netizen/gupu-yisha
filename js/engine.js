/**
 * Optional in-browser engine for off-tree play (V5.9.0).
 * Lazy-loaded only when the player leaves the precomputed tree. Every failure path rejects or resolves null,
 * so the caller can fall back to the built-in alpha-beta AI and the game never waits on the engine for long.
 * The engine speaks UCI; its xiangqi ranks are 1..10 where our UCI uses 0..9.
 */
// V5.9.1: single-threaded engine in a plain worker (no SharedArrayBuffer / isolation needed, so in-app browsers work too).
const ENGINE_VER = "v5.9.1";
const ENGINE_BASE = new URL("../engine-kh/", import.meta.url).href;
const HOST_URL = new URL("../engine-kh/host.js?v=" + ENGINE_VER, import.meta.url).href;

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

// This engine numbers ranks 0..9 exactly like our UCI, so moves pass through unchanged.
const up = (u) => u;
const down = (u) => u;

export function engineSupported() {
  try {
    return typeof WebAssembly === "object" && typeof Worker === "function";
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
export function preloadEngine(timeoutMs = 45000) {
  if (loadPromise) return loadPromise;
  if (!engineSupported()) {
    ENGINE_STATE.state = "unsupported";
    ENGINE_STATE.reason = "no wasm/worker";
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
      w.postMessage({ type: "init", base: ENGINE_BASE, v: ENGINE_VER });
    });
    const send = (c) => inst.postMessage(c);
    send("uci");
    await waitFor((l) => l === "uciok", 8000);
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

/**
 * V5.10 江湖對弈: ask for several candidate moves (MultiPV) at a fixed depth or move time.
 * Resolves [{uci, cp, mate, rank}] best first (scores from the side to move), or null when the engine is unavailable / times out.
 * Only the full-game page uses this; the puzzle page keeps using engineMove (MultiPV stays 1 there).
 */
export function engineAnalyse({ fen, moves = [], legalUcis = [], depth = 0, movetime = 0, multipv = 1, waitLoadMs = 4000 } = {}) {
  const run = async () => {
    if (ENGINE_STATE.state === "failed" || ENGINE_STATE.state === "unsupported") return null;
    let ready;
    try {
      ready = await Promise.race([
        preloadEngine().then(() => true),
        new Promise((r) => setTimeout(() => r(false), waitLoadMs)),
      ]);
    } catch {
      return null;
    }
    if (!ready || !sf) return null;
    const hardMs = (movetime || 2500) + 4000;
    lines = [];
    try {
      sf.postMessage("setoption name MultiPV value " + Math.max(1, Math.min(16, multipv | 0)));
      sf.postMessage("position fen " + fen + (moves.length ? " moves " + moves.map(up).join(" ") : ""));
      if (!(typeof window !== "undefined" && window.__gupuEngineDropGo)) sf.postMessage(depth ? "go depth " + depth : "go movetime " + (movetime || 1000));
      const t0 = performance.now();
      const best = await waitFor((l) => l.startsWith("bestmove"), hardMs);
      const ms = Math.round(performance.now() - t0);
      const byRank = new Map();
      for (const l of lines) {
        const m = l.match(/^info depth (\d+).*? multipv (\d+) score (cp|mate) (-?\d+).*? pv (\S+)/);
        if (!m) continue;
        const rank = Number(m[2]);
        const cur = byRank.get(rank);
        if (cur && cur.depth > Number(m[1])) continue;
        byRank.set(rank, { rank, depth: Number(m[1]), uci: down(m[5]), cp: m[3] === "cp" ? Number(m[4]) : null, mate: m[3] === "mate" ? Number(m[4]) : null });
      }
      const bm = down((best.split(/\s+/)[1] || "").trim());
      let out = [...byRank.values()].sort((a, b) => a.rank - b.rank).filter((c) => legalUcis.includes(c.uci));
      if (!out.length && legalUcis.includes(bm)) out = [{ rank: 1, depth: 0, uci: bm, cp: 0, mate: null }];
      if (!out.length) throw new Error("engine returned no legal move");
      ENGINE_STATE.moves += 1;
      ENGINE_STATE.lastMs = ms;
      ENGINE_STATE.lastDepth = out[0].depth;
      return out;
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

// app.js warms the engine up after page load (idle) unless the connection is on data-saver / 2G; there the player's first move
// or the first off-tree move starts it instead (and the built-in AI answers meanwhile).
export function lowDataConnection() {
  try {
    const conn = (typeof navigator !== "undefined" && navigator.connection) || {};
    return conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
  } catch {
    return false;
  }
}
