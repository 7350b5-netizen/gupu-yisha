/**
 * Leaderboard adapter.
 * Local storage is the source of truth today.
 * Set API_BASE to a Cloudflare Worker origin (no trailing slash) later:
 *   POST {API_BASE}/api/results
 *   GET  {API_BASE}/api/stats
 * No other call site needs to change.
 */
export const API_BASE = "";

const KEYS = {
  runs: "gupu-yisha:runs",
  codex: "gupu-yisha:codex",
  profile: "gupu-yisha:profile",
};

const memory = new Map();

export const REMOTE_BANNER = "全服累計挑戰次數 & 公開積分榜即將接通";

function readRaw(key) {
  try {
    if (typeof localStorage === "undefined") return memory.has(key) ? memory.get(key) : null;
    return localStorage.getItem(key);
  } catch {
    return memory.has(key) ? memory.get(key) : null;
  }
}

function writeRaw(key, value) {
  const text = JSON.stringify(value);
  memory.set(key, text);
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, text);
  } catch {
    /* quota or private mode: memory copy still works for this session */
  }
}

function readJson(key, fallback) {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function compareRuns(a, b) {
  const tier = (r) => (r.pure ? 0 : r.outcome === "draw" || r.outcome === "red_win" ? 1 : 2);
  const d = tier(a) - tier(b);
  if (d) return d;
  if ((a.elapsedMs || 0) !== (b.elapsedMs || 0)) return (a.elapsedMs || 0) - (b.elapsedMs || 0);
  return (a.moves || 0) - (b.moves || 0);
}

export function readRuns() {
  const runs = readJson(KEYS.runs, []);
  return Array.isArray(runs) ? runs : [];
}

function writeRuns(runs) {
  writeRaw(KEYS.runs, runs);
}

export function readCodex() {
  const ids = readJson(KEYS.codex, []);
  return Array.isArray(ids) ? ids : [];
}

export function unlockCodex(ids) {
  const have = new Set(readCodex());
  for (const id of ids) have.add(id);
  const next = [...have];
  writeRaw(KEYS.codex, next);
  return next;
}

export function readProfile() {
  const p = readJson(KEYS.profile, {});
  return {
    nickname: typeof p.nickname === "string" ? p.nickname : "",
    muted: !!p.muted,
  };
}

export function writeProfile(profile) {
  const prev = readProfile();
  writeRaw(KEYS.profile, {
    nickname: profile.nickname != null ? profile.nickname : prev.nickname,
    muted: profile.muted != null ? !!profile.muted : prev.muted,
  });
}

function uid() {
  return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export async function submitResult(result) {
  const rec = {
    id: result.id || uid(),
    nickname: result.nickname || "匿名棋客",
    puzzleId: result.puzzleId || "qixing-juhui",
    outcome: result.outcome,
    pure: !!result.pure,
    assisted: !!result.assisted,
    usedUndo: !!result.usedUndo,
    elapsedMs: result.elapsedMs || 0,
    moves: result.moves || 0,
    decisive: result.decisive || "",
    explanation: result.explanation || "",
    codexIds: result.codexIds || [],
    at: result.at || new Date().toISOString(),
    fallback: !!result.fallback,
  };
  const runs = readRuns();
  runs.push(rec);
  writeRuns(runs);
  if (API_BASE) {
    try {
      await fetch(API_BASE + "/api/results", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(rec),
      });
    } catch {
      /* remote leaderboard is optional */
    }
  }
  return rec;
}

export function retractResult(id) {
  if (!id) return;
  writeRuns(readRuns().filter((r) => r.id !== id));
}

export async function fetchStats() {
  const runs = readRuns();
  const local = {
    source: "local",
    apiBase: API_BASE || null,
    totalChallenges: runs.length,
    banner: REMOTE_BANNER,
    leaderboard: runs.slice().sort(compareRuns).slice(0, 10),
    remote: false,
  };
  if (!API_BASE) return local;
  try {
    const res = await fetch(API_BASE + "/api/stats");
    if (!res.ok) return local;
    const data = await res.json();
    return {
      ...local,
      ...data,
      remote: true,
      source: "remote",
      banner: data.banner || local.banner,
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : local.leaderboard,
      totalChallenges: Number.isFinite(data.totalChallenges) ? data.totalChallenges : local.totalChallenges,
    };
  } catch {
    return local;
  }
}
