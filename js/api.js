/**
 * Leaderboard adapter.
 * Local storage is the source of truth today.
 * Global counter + leaderboard live on a Cloudflare Worker (D1):
 *   POST   {API_BASE}/api/results
 *   GET    {API_BASE}/api/stats?puzzle=qixing-juhui
 *   DELETE {API_BASE}/api/results/{id}   (when a player undoes a finished run)
 * Players show as 「地區・暱稱」 (region defaults to 江湖); legacy rows without a region show the nickname only.
 * Falls back to local stats if the network fails. On localhost the remote is
 * off (so tests don't pollute the real board) unless the URL has ?remote=1.
 */
const WORKER_URL = "https://gupu-yisha-api.7350b5.workers.dev";
const PUZZLE_ID = "qixing-juhui";
const IS_LOCAL =
  typeof location !== "undefined" &&
  /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) &&
  !/[?&]remote=1\b/.test(location.search || "");
export const API_BASE = IS_LOCAL ? "" : WORKER_URL;

const KEYS = {
  runs: "gupu-yisha:runs",
  codex: "gupu-yisha:codex",
  profile: "gupu-yisha:profile",
};

export const DEFAULT_REGION = "江湖";
export const REGION_MAX = 6;

/** Clean a free-typed region: strip control chars, the 「・」 separator and angle brackets, trim, cap at 6 characters. */
export function cleanRegion(value) {
  const s = String(value == null ? "" : value)
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>・]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...s].slice(0, REGION_MAX).join("").trim();
}

/** 「地區・暱稱」; a legacy row with an empty region is just the nickname. */
export function formatPlayerLabel(region, nickname) {
  const r = typeof region === "string" ? region.trim() : "";
  const n = nickname == null ? "" : String(nickname);
  return r ? r + "・" + n : n;
}

const memory = new Map();

export const REMOTE_BANNER = "全服累計挑戰次數 & 公開積分榜即將接通";
const OFFLINE_BANNER = "全服排行榜暫時連不上，先顯示本機戰績";

function withTimeout(ms) {
  if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) return { signal: AbortSignal.timeout(ms) };
  return {};
}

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
    region: typeof p.region === "string" ? cleanRegion(p.region) : "",
    muted: !!p.muted,
  };
}

export function writeProfile(profile) {
  const prev = readProfile();
  writeRaw(KEYS.profile, {
    nickname: profile.nickname != null ? profile.nickname : prev.nickname,
    region: profile.region != null ? cleanRegion(profile.region) : prev.region,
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
    region: cleanRegion(result.region != null ? result.region : DEFAULT_REGION) || DEFAULT_REGION,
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
        ...withTimeout(8000),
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
  if (API_BASE) {
    try {
      fetch(API_BASE + "/api/results/" + encodeURIComponent(id), { method: "DELETE", ...withTimeout(8000) }).catch(() => {});
    } catch {
      /* remote is optional */
    }
  }
}

export async function fetchStats() {
  const runs = readRuns();
  const local = {
    source: "local",
    apiBase: API_BASE || null,
    totalChallenges: runs.length,
    banner: API_BASE ? OFFLINE_BANNER : REMOTE_BANNER,
    leaderboard: runs.slice().sort(compareRuns).slice(0, 10),
    remote: false,
  };
  if (!API_BASE) return local;
  try {
    const res = await fetch(API_BASE + "/api/stats?puzzle=" + PUZZLE_ID, withTimeout(8000));
    if (!res.ok) return local;
    const data = await res.json();
    if (!data || !Array.isArray(data.leaderboard) || !Number.isFinite(data.totalAttempts)) return local;
    return {
      ...local,
      ...data,
      remote: true,
      source: "remote",
      // totalChallenges stays the player's own count (「本機已挑戰」); the global count is in the banner.
      globalChallenges: data.totalAttempts,
      banner: data.banner || "全服累計挑戰 " + data.totalAttempts + " 局",
      leaderboard: data.leaderboard,
      totalChallenges: local.totalChallenges,
    };
  } catch {
    return local;
  }
}
