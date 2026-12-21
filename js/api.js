/**
 * Leaderboard adapter.
 * Local storage is the source of truth today.
 * Global counter + leaderboard live on a Cloudflare Worker (D1):
 *   POST   {API_BASE}/api/results
 *   GET    {API_BASE}/api/stats?puzzle=qixing-juhui | qiuyin-xianglong (each puzzle has its own count/board)
 *   DELETE {API_BASE}/api/results/{id}   (when a player undoes a finished run)
 *   GET    {API_BASE}/api/insights?puzzle=<id>   (V5.4: first-move stats + off-tree positions)
 * Players show as 「地區・暱稱」 (region defaults to 江湖); legacy rows without a region show the nickname only.
 * Falls back to local stats if the network fails. On localhost the remote is
 * off (so tests don't pollute the real board) unless the URL has ?remote=1.
 */
const WORKER_URL = "https://gupu-yisha-api.7350b5.workers.dev";
export const DEFAULT_PUZZLE_ID = "qixing-juhui";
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
  // V5.18: same order as the Worker's GET /api/stats SQL.
  // Group: pure clears (0) -> other clears (1) -> losses (2).
  const tier = (r) => (r.pure ? 0 : r.outcome === "draw" || r.outcome === "red_win" ? 1 : 2);
  const d = tier(a) - tier(b);
  if (d) return d;
  // Clear groups: fewer moves first. Loss group: surviving more moves first.
  const key = (r) => (tier(r) === 2 ? (r.outcome === "black_win" ? -(r.moves || 0) : 0) : (r.moves || 0));
  if (key(a) !== key(b)) return key(a) - key(b);
  // Same moves: faster time first; missing / non-positive times go last.
  const ta = Number(a.elapsedMs), tb = Number(b.elapsedMs);
  const ma = !Number.isFinite(ta) || ta <= 0 ? 1 : 0;
  const mb = !Number.isFinite(tb) || tb <= 0 ? 1 : 0;
  if (ma !== mb) return ma - mb;
  if (!ma && ta !== tb) return ta - tb;
  // Everything equal: whoever got there first (created_at / at, then id).
  const ca = String(a.at || ""), cb = String(b.at || "");
  if (ca !== cb) return ca < cb ? -1 : 1;
  const ia = a.id == null ? "" : a.id, ib = b.id == null ? "" : b.id;
  if (ia !== ib) {
    const na = Number(ia), nb = Number(ib);
    if (Number.isFinite(na) && Number.isFinite(nb)) return na - nb;
    return String(ia) < String(ib) ? -1 : 1;
  }
  return 0;
}

export function readRuns() {
  const runs = readJson(KEYS.runs, []);
  return Array.isArray(runs) ? runs : [];
}

/** Runs of one puzzle (legacy rows saved before V5.3 have no puzzleId and belong to 七星聚會). */
export function readPuzzleRuns(puzzleId = DEFAULT_PUZZLE_ID) {
  return readRuns().filter((r) => (r.puzzleId || DEFAULT_PUZZLE_ID) === puzzleId);
}

/** 七星聚會 keeps the original key so existing unlocks survive; other puzzles get their own key. */
function codexKey(puzzleId) {
  return !puzzleId || puzzleId === DEFAULT_PUZZLE_ID ? KEYS.codex : KEYS.codex + ":" + puzzleId;
}

function writeRuns(runs) {
  writeRaw(KEYS.runs, runs);
}

export function readCodex(puzzleId = DEFAULT_PUZZLE_ID) {
  const ids = readJson(codexKey(puzzleId), []);
  return Array.isArray(ids) ? ids : [];
}

export function unlockCodex(ids, puzzleId = DEFAULT_PUZZLE_ID) {
  const have = new Set(readCodex(puzzleId));
  for (const id of ids) have.add(id);
  const next = [...have];
  writeRaw(codexKey(puzzleId), next);
  return next;
}

/** V5.4: tiny one-time flags (e.g. the iOS mute-switch hint), safe in restricted in-app browsers. */
export function readFlag(name) {
  return readRaw("gupu-yisha:flag:" + name) === "1";
}
export function writeFlag(name) {
  const key = "gupu-yisha:flag:" + name;
  memory.set(key, "1");
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(key, "1");
  } catch {
    /* memory copy is enough */
  }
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
    puzzleId: result.puzzleId || DEFAULT_PUZZLE_ID,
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
    // V5.4 telemetry: which first move was played and where (if ever) the game left the precomputed tree.
    firstMove: result.firstMove ? String(result.firstMove).slice(0, 40) : "",
    offTree: !!result.offTree,
    offTreeFen: result.offTree && result.offTreeFen ? String(result.offTreeFen).slice(0, 120) : "",
    offTreeMove: result.offTree && result.offTreeMove ? String(result.offTreeMove).slice(0, 80) : "",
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

/** V5.4: first-move distribution + off-tree positions (read-only; used by Koko's daily data check). */
export async function fetchInsights(puzzleId = DEFAULT_PUZZLE_ID) {
  if (!API_BASE) return null;
  try {
    const res = await fetch(API_BASE + "/api/insights?puzzle=" + encodeURIComponent(puzzleId), withTimeout(8000));
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export async function fetchStats(puzzleId = DEFAULT_PUZZLE_ID) {
  const runs = readPuzzleRuns(puzzleId);
  const local = {
    source: "local",
    apiBase: API_BASE || null,
    puzzleId,
    totalChallenges: runs.length,
    banner: API_BASE ? OFFLINE_BANNER : REMOTE_BANNER,
    leaderboard: runs.slice().sort(compareRuns).slice(0, 10),
    remote: false,
  };
  if (!API_BASE) return local;
  try {
    const res = await fetch(API_BASE + "/api/stats?puzzle=" + encodeURIComponent(puzzleId), withTimeout(8000));
    if (!res.ok) return local;
    const data = await res.json();
    if (!data || !Array.isArray(data.leaderboard) || !Number.isFinite(data.totalAttempts)) return local;
    if (data.puzzle && data.puzzle !== puzzleId) return local;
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
      puzzleId,
    };
  } catch {
    return local;
  }
}

/**
 * V5.10 最近挑戰: read-only. GETs each puzzle's public /api/stats (the same rows the leaderboard already shows:
 * region・nickname, outcome, moves, time) and merges them newest first. No new endpoint, nothing written.
 * Returns null when the remote is off (localhost without ?remote=1) or every request failed.
 */
export async function fetchRecent(puzzleIds, limit = 6) {
  if (!API_BASE || !Array.isArray(puzzleIds) || !puzzleIds.length) return null;
  const res = await Promise.all(puzzleIds.map(async (pid) => {
    try {
      const r = await fetch(API_BASE + "/api/stats?puzzle=" + encodeURIComponent(pid), withTimeout(8000));
      if (!r.ok) return null;
      const d = await r.json();
      if (!d || !Array.isArray(d.leaderboard)) return null;
      return d.leaderboard.map((row) => ({ ...row, puzzleId: pid }));
    } catch {
      return null;
    }
  }));
  if (res.every((x) => x === null)) return null;
  const seen = new Set();
  const rows = [];
  for (const row of res.flat()) {
    if (!row || !row.at || seen.has(row.id)) continue;
    seen.add(row.id);
    rows.push(row);
  }
  const t = (row) => Date.parse(String(row.at).replace(" ", "T") + "Z") || 0;
  rows.sort((a, b) => t(b) - t(a));
  return rows.slice(0, limit).map((row) => ({ ...row, atMs: t(row) }));
}
