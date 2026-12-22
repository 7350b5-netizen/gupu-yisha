const ALLOWED = new Set([
  "https://rayimagestudio.com",
  "https://7350b5-netizen.github.io",
  "http://127.0.0.1:4173",
  "http://localhost:4173",
  "http://127.0.0.1:4174",
  "http://localhost:4174",
  "http://127.0.0.1:8787",
  "http://localhost:8787",
]);
const DEFAULT_PUZZLE = "qixing-juhui";
const CLEAR = "(pure = 1 OR outcome IN ('draw','red_win'))";

function cors(req) {
  const o = req.headers.get("Origin");
  const h = { "Vary": "Origin", "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS", "Access-Control-Allow-Headers": "content-type, X-Admin-Token", "Access-Control-Max-Age": "86400" };
  if (o && ALLOWED.has(o)) h["Access-Control-Allow-Origin"] = o;
  return h;
}
function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors(req), "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
const err = (req, status, message) => json(req, { ok: false, error: message }, status);

function puzzleId(v) {
  const s = String(v == null || v === "" ? DEFAULT_PUZZLE : v);
  return /^[a-z0-9-]{1,40}$/.test(s) ? s : null;
}
function nick(v) {
  const s = Array.from(String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim()).slice(0, 16).join("").trim();
  return s || "匿名棋客";
}
function regionOf(v) {
  const s = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>・]/g, " ").replace(/\s+/g, " ").trim();
  return [...s].slice(0, 6).join("").trim();
}
function int(v, min, max) {
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null;
}

function clip(v, max, re) {
  if (v == null || v === "") return null;
  const s = Array.from(String(v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>]/g, " ").replace(/\s+/g, " ").trim()).slice(0, max).join("").trim();
  if (!s) return null;
  return re && !re.test(s) ? null : s;
}
const FEN_RE = /^[1-9a-zA-Z\/]{17,95} [wb]( - - \d{1,3} \d{1,3})?$/;

/* ===================== V5.13 江湖對弈：匿名對局紀錄＋江湖榜 ===================== */
const DY_DIFF = ["easy", "medium", "hard"];
const DY_RESULT = ["win", "loss", "draw", "abandon"];
const DY_SOURCE = ["ig", "mobile", "desktop"];
const DY_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const DY_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;
const DY_RANK = "ORDER BY (hints_used = 0 AND undos_used = 0) DESC, (hints_used + undos_used) ASC, moves ASC, duration_sec ASC, created_at ASC, id ASC";

function dyDiff(v) {
  const s = String(v == null ? "" : v).toLowerCase();
  const m = s === "mid" ? "medium" : s;
  return DY_DIFF.includes(m) ? m : null;
}
function dyNick(v) {
  const s = Array.from(String(v == null ? "" : v).normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff<>&"'\x60\\]/g, " ").replace(/\s+/g, " ").trim()).slice(0, 16).join("").trim();
  return s || null;
}
async function dyHash(token) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("gupu-duiyi:" + token));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
function dyRow(r, i) {
  return {
    rank: i + 1,
    game_id: r.id,
    nickname: r.nickname,
    moves: r.moves,
    duration_sec: r.duration_sec,
    hints_used: r.hints_used,
    undos_used: r.undos_used,
    pure: r.hints_used === 0 && r.undos_used === 0,
    at: r.created_at,
  };
}
async function dyStats(env, onlyDiff) {
  const agg = env.DB.prepare("SELECT difficulty, COALESCE(SUM(CASE WHEN result <> 'abandon' THEN 1 ELSE 0 END),0) AS finished, COALESCE(SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END),0) AS wins, COALESCE(SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END),0) AS losses, COALESCE(SUM(CASE WHEN result = 'draw' THEN 1 ELSE 0 END),0) AS draws, COALESCE(SUM(CASE WHEN result = 'abandon' THEN 1 ELSE 0 END),0) AS abandons, AVG(CASE WHEN result <> 'abandon' THEN moves END) AS avg_moves, AVG(CASE WHEN result <> 'abandon' THEN hints_used END) AS avg_hints FROM duiyi_games GROUP BY difficulty");
  const diffs = onlyDiff ? [onlyDiff] : DY_DIFF;
  const boards = diffs.map((d) => env.DB.prepare("SELECT id, nickname, moves, duration_sec, hints_used, undos_used, created_at FROM duiyi_games WHERE difficulty = ?1 AND result = 'win' AND nickname IS NOT NULL AND nickname <> '' " + DY_RANK + " LIMIT 20").bind(d));
  const out = await env.DB.batch([agg, ...boards]);
  const stats = {};
  for (const d of DY_DIFF) stats[d] = { total_finished: 0, wins: 0, losses: 0, draws: 0, win_rate: null, abandons: 0, avg_moves: null, avg_hints: null };
  for (const r of out[0].results) {
    if (!stats[r.difficulty]) continue;
    const fin = r.finished || 0;
    stats[r.difficulty] = {
      total_finished: fin,
      wins: r.wins || 0,
      losses: r.losses || 0,
      draws: r.draws || 0,
      win_rate: fin > 0 ? Math.round(((r.wins || 0) / fin) * 1000) / 10 : null,
      abandons: r.abandons || 0,
      avg_moves: r.avg_moves == null ? null : Math.round(r.avg_moves * 10) / 10,
      avg_hints: r.avg_hints == null ? null : Math.round(r.avg_hints * 100) / 100,
    };
  }
  const leaderboards = {};
  diffs.forEach((d, i) => { leaderboards[d] = out[i + 1].results.map(dyRow); });
  return { stats, leaderboards };
}
async function dyBody(req) {
  try { const b = await req.json(); return b && typeof b === "object" && !Array.isArray(b) ? b : null; } catch { return null; }
}
async function dyGame(req, env) {
  const b = await dyBody(req);
  if (!b) return err(req, 400, "invalid_json");
  const cid = typeof b.id === "string" && DY_ID_RE.test(b.id) ? b.id : null;
  if (!cid) return err(req, 400, "invalid_id");
  const difficulty = dyDiff(b.difficulty);
  if (!difficulty) return err(req, 400, "invalid_difficulty");
  const result = String(b.result || "");
  if (!DY_RESULT.includes(result)) return err(req, 400, "invalid_result");
  const moves = int(b.moves, result === "abandon" ? 3 : 1, 400);
  if (moves === null) return err(req, 400, "invalid_moves");
  const dur = int(b.duration_sec != null ? b.duration_sec : b.durationSec, 0, 86400);
  if (dur === null) return err(req, 400, "invalid_duration");
  const hints = int(b.hints_used != null ? b.hints_used : b.hintsUsed != null ? b.hintsUsed : 0, 0, 999);
  const undos = int(b.undos_used != null ? b.undos_used : b.undosUsed != null ? b.undosUsed : 0, 0, 999);
  if (hints === null || undos === null) return err(req, 400, "invalid_counts");
  const source = DY_SOURCE.includes(String(b.source)) ? String(b.source) : null;
  let claimHash = null;
  if (result === "win") {
    const tok = b.claim_token != null ? b.claim_token : b.claimToken;
    if (tok != null && tok !== "") {
      if (typeof tok !== "string" || !DY_TOKEN_RE.test(tok)) return err(req, 400, "invalid_claim_token");
      claimHash = await dyHash(tok);
    }
  }
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO duiyi_games (client_id, difficulty, result, moves, duration_sec, hints_used, undos_used, source, claim_hash) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
    .bind(cid, difficulty, result, moves, dur, hints, undos, source, claimHash).run();
  const duplicate = !(ins && ins.meta && ins.meta.changes > 0);
  const row = await env.DB.prepare("SELECT id, difficulty, result FROM duiyi_games WHERE client_id = ?1").bind(cid).first();
  const s = await dyStats(env, difficulty);
  return json(req, { ok: true, game_id: row ? row.id : null, duplicate, difficulty, stats: s.stats[difficulty], all_stats: s.stats, leaderboard: s.leaderboards[difficulty] }, duplicate ? 200 : 201);
}
async function dyClaim(req, env) {
  const b = await dyBody(req);
  if (!b) return err(req, 400, "invalid_json");
  const gid = int(b.game_id != null ? b.game_id : b.gameId, 1, 1e12);
  if (gid === null) return err(req, 400, "invalid_game_id");
  const tok = b.claim_token != null ? b.claim_token : b.claimToken;
  if (typeof tok !== "string" || !DY_TOKEN_RE.test(tok)) return err(req, 403, "invalid_claim_token");
  const name = dyNick(b.nickname);
  if (!name) return err(req, 400, "invalid_nickname");
  const row = await env.DB.prepare("SELECT id, difficulty, result, claim_hash FROM duiyi_games WHERE id = ?1").bind(gid).first();
  if (!row) return err(req, 404, "game_not_found");
  if (row.result !== "win") return err(req, 409, "not_a_win");
  if (!row.claim_hash || row.claim_hash !== (await dyHash(tok))) return err(req, 403, "claim_denied");
  await env.DB.prepare("UPDATE duiyi_games SET nickname = ?1 WHERE id = ?2 AND result = 'win' AND claim_hash = ?3").bind(name, gid, row.claim_hash).run();
  const s = await dyStats(env, row.difficulty);
  const board = s.leaderboards[row.difficulty];
  const mine = board.find((r) => r.game_id === gid);
  return json(req, { ok: true, game_id: gid, nickname: name, difficulty: row.difficulty, rank: mine ? mine.rank : null, stats: s.stats[row.difficulty], leaderboard: board });
}

async function insights(env, puzzle) {
  const [tot, first, off, offTop, offRecent] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN first_move IS NOT NULL THEN 1 ELSE 0 END),0) AS tracked FROM results WHERE puzzle = ?1").bind(puzzle),
    env.DB.prepare("SELECT first_move, COUNT(*) AS n, COALESCE(SUM(CASE WHEN outcome = 'black_win' THEN 1 ELSE 0 END),0) AS losses FROM results WHERE puzzle = ?1 AND first_move IS NOT NULL GROUP BY first_move ORDER BY n DESC, first_move ASC LIMIT 10").bind(puzzle),
    env.DB.prepare("SELECT COUNT(*) AS n FROM results WHERE puzzle = ?1 AND off_tree = 1").bind(puzzle),
    env.DB.prepare("SELECT off_tree_fen, off_tree_move, COUNT(*) AS n, MAX(created_at) AS last_at FROM results WHERE puzzle = ?1 AND off_tree = 1 AND off_tree_fen IS NOT NULL GROUP BY off_tree_fen, off_tree_move ORDER BY n DESC, last_at DESC LIMIT 10").bind(puzzle),
    env.DB.prepare("SELECT off_tree_fen, off_tree_move, first_move, outcome, turns, created_at FROM results WHERE puzzle = ?1 AND off_tree = 1 ORDER BY id DESC LIMIT 10").bind(puzzle),
  ]);
  const t = tot.results[0] || { total: 0, tracked: 0 };
  const tracked = t.tracked || 0;
  return {
    ok: true,
    puzzle,
    totalAttempts: t.total || 0,
    trackedAttempts: tracked,
    firstMoves: first.results.map((r) => ({ move: r.first_move, count: r.n, losses: r.losses, share: tracked ? Math.round((r.n / tracked) * 1000) / 10 : 0 })),
    offTreeCount: (off.results[0] && off.results[0].n) || 0,
    topOffTree: offTop.results.map((r) => ({ fen: r.off_tree_fen, move: r.off_tree_move, count: r.n, lastAt: r.last_at })),
    recentOffTree: offRecent.results.map((r) => ({ fen: r.off_tree_fen, move: r.off_tree_move, firstMove: r.first_move, outcome: r.outcome, moves: r.turns, at: r.created_at })),
  };
}

async function stats(env, puzzle) {
  const [tot, top] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN " + CLEAR + " THEN 1 ELSE 0 END),0) AS clears, COALESCE(SUM(pure),0) AS pures FROM results WHERE puzzle = ?1").bind(puzzle),
    env.DB.prepare("SELECT client_id, id, nickname, region, outcome, pure, assisted, used_undo, elapsed_ms, turns, ending_id, created_at FROM results WHERE puzzle = ?1 ORDER BY CASE WHEN pure = 1 THEN 0 WHEN outcome IN ('draw','red_win') THEN 1 ELSE 2 END, CASE WHEN outcome = 'black_win' THEN -turns ELSE turns END ASC, CASE WHEN elapsed_ms IS NULL OR elapsed_ms <= 0 THEN 1 ELSE 0 END ASC, elapsed_ms ASC, created_at ASC, id ASC LIMIT 20").bind(puzzle),
  ]);
  const t = tot.results[0] || { total: 0, clears: 0, pures: 0 };
  const total = t.total || 0, clears = t.clears || 0, pures = t.pures || 0;
  const pct = total ? Math.round((clears / total) * 1000) / 10 : 0;
  return {
    ok: true,
    puzzle,
    totalAttempts: total,
    totalChallenges: total,
    clears,
    pureClears: pures,
    clearRate: total ? clears / total : 0,
    banner: "全服累計挑戰 " + total + " 局・破局率 " + pct + "%",
    leaderboard: top.results.map((r) => ({
      id: r.client_id || "d" + r.id,
      nickname: r.nickname,
      region: r.region || "",
      outcome: r.outcome,
      pure: !!r.pure,
      assisted: !!r.assisted,
      usedUndo: !!r.used_undo,
      elapsedMs: r.elapsed_ms,
      moves: r.turns,
      endingId: r.ending_id,
      at: r.created_at,
    })),
  };
}

async function submit(req, env) {
  let b;
  try { b = await req.json(); } catch { return err(req, 400, "invalid_json"); }
  if (!b || typeof b !== "object") return err(req, 400, "invalid_body");
  const puzzle = puzzleId(b.puzzleId != null ? b.puzzleId : b.puzzle);
  if (!puzzle) return err(req, 400, "invalid_puzzle");
  const outcome = String(b.outcome || "");
  if (!["black_win", "red_win", "draw"].includes(outcome)) return err(req, 400, "invalid_outcome");
  const elapsed = int(b.elapsedMs != null ? b.elapsedMs : b.elapsed_ms, 0, 86400000);
  const turns = int(b.moves != null ? b.moves : b.turns, 0, 500);
  if (elapsed === null) return err(req, 400, "invalid_elapsed");
  if (turns === null) return err(req, 400, "invalid_turns");
  const assisted = b.assisted ? 1 : 0, undo = (b.usedUndo != null ? b.usedUndo : b.used_undo) ? 1 : 0;
  const pure = b.pure && outcome !== "black_win" && !assisted && !undo ? 1 : 0;
  const cid = typeof b.id === "string" && /^[A-Za-z0-9_-]{4,64}$/.test(b.id) ? b.id : null;
  const ending = b.endingId != null ? String(b.endingId).slice(0, 40) : null;
  // V5.4 telemetry (all optional; older clients simply leave them NULL / 0).
  const firstMove = clip(b.firstMove != null ? b.firstMove : b.first_move, 40);
  const offTree = (b.offTree != null ? b.offTree : b.off_tree) ? 1 : 0;
  const offFen = offTree ? clip(b.offTreeFen != null ? b.offTreeFen : b.off_tree_fen, 120, FEN_RE) : null;
  const offMove = offTree ? clip(b.offTreeMove != null ? b.offTreeMove : b.off_tree_move, 80) : null;
  await env.DB.prepare("INSERT OR IGNORE INTO results (client_id, puzzle, nickname, region, outcome, pure, assisted, used_undo, elapsed_ms, turns, ending_id, first_move, off_tree, off_tree_fen, off_tree_move) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)")
    .bind(cid, puzzle, nick(b.nickname), regionOf(b.region), outcome, pure, assisted, undo, elapsed, turns, ending, firstMove, offTree, offFen, offMove).run();
  return json(req, await stats(env, puzzle), 201);
}


/* ===================== V5.17 棋友回饋與回覆區 (Guest Feedback & Official Replies) ===================== */
const FB_CATEGORIES = new Set(["move_discussion", "suggestion", "bug_report", "puzzle_request"]);
const FB_LANGS = new Set(["zh-TW", "zh-CN", "en", "vi"]);
const FB_PUZZLES = new Set([
  "general", "duiyi",
  "qixing", "qiuyin", "qianli", "yema",
  "kaichuang", "cema", "beishui", "luohua", "paoda", "xiaozhengdong", "dazhengxi",
  "hongmen", "huoshao",
]);
const FB_RATE_WINDOW_MIN = 10;
const FB_RATE_MAX = 5;

function fbCleanText(v, maxLen, keepNewlines = false) {
  let s = String(v == null ? "" : v).normalize("NFC");
  if (keepNewlines) {
    s = s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, " ");
    s = s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  } else {
    s = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029<>]/g, " ").replace(/\s+/g, " ").trim();
  }
  return Array.from(s).slice(0, maxLen).join("").trim();
}

async function fbIpHash(req) {
  const ip = req.headers.get("CF-Connecting-IP") || req.headers.get("X-Forwarded-For") || "unknown";
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("gupu-fb-ip:" + ip.split(",")[0].trim()));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

function fbSafeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a.length || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function fbRow(r) {
  return {
    id: r.id,
    nickname: r.nickname,
    category: r.category,
    puzzle: r.puzzle,
    lang: r.lang,
    message: r.message,
    reply_text: r.reply_text || null,
    replied_at: r.replied_at || null,
    created_at: r.created_at,
  };
}

async function fbList(req, env, url) {
  const limit = int(url.searchParams.get("limit") || 30, 1, 50) || 30;
  const offset = int(url.searchParams.get("offset") || 0, 0, 500) || 0;
  const puzzleParam = url.searchParams.get("puzzle") || "";
  const catParam = url.searchParams.get("category") || "";
  const conds = ["status = 'visible'"];
  const binds = [];
  if (puzzleParam && FB_PUZZLES.has(puzzleParam)) {
    binds.push(puzzleParam);
    conds.push("puzzle = ?" + binds.length);
  }
  if (catParam && FB_CATEGORIES.has(catParam)) {
    binds.push(catParam);
    conds.push("category = ?" + binds.length);
  }
  const where = conds.join(" AND ");
  const countSql = "SELECT COUNT(*) AS n FROM feedback_posts WHERE " + where;
  const listSql = "SELECT id, nickname, category, puzzle, lang, message, reply_text, replied_at, created_at FROM feedback_posts WHERE " + where + " ORDER BY created_at DESC, id DESC LIMIT ?" + (binds.length + 1) + " OFFSET ?" + (binds.length + 2);
  const [cnt, rows] = await env.DB.batch([
    env.DB.prepare(countSql).bind(...binds),
    env.DB.prepare(listSql).bind(...binds, limit, offset),
  ]);
  return json(req, {
    ok: true,
    total: (cnt.results[0] && cnt.results[0].n) || 0,
    limit,
    offset,
    items: (rows.results || []).map(fbRow),
  });
}

async function fbCreate(req, env) {
  const b = await dyBody(req);
  if (!b) return err(req, 400, "invalid_json");
  const category = String(b.category || "");
  if (!FB_CATEGORIES.has(category)) return err(req, 400, "invalid_category");
  const puzzle = String(b.puzzle || "general");
  if (!FB_PUZZLES.has(puzzle)) return err(req, 400, "invalid_puzzle");
  const lang = FB_LANGS.has(String(b.lang || "")) ? String(b.lang) : "zh-TW";
  const defaultNick = lang === "en" ? "Guest" : lang === "vi" ? "Kỳ thủ ẩn danh" : "匿名棋友";
  const nickname = fbCleanText(b.nickname, 20, false) || defaultNick;
  const message = fbCleanText(b.message, 500, true);
  const msgLen = Array.from(message).length;
  if (msgLen < 5 || msgLen > 500) return err(req, 400, "invalid_message_length");

  const ipHash = await fbIpHash(req);
  const recent = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM feedback_posts WHERE ip_hash = ?1 AND created_at >= datetime('now', ?2)"
  ).bind(ipHash, "-" + FB_RATE_WINDOW_MIN + " minutes").first();
  if (recent && recent.n >= FB_RATE_MAX) {
    return err(req, 429, "rate_limited");
  }

  const ins = await env.DB.prepare(
    "INSERT INTO feedback_posts (nickname, category, puzzle, lang, message, status, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5, 'visible', ?6)"
  ).bind(nickname, category, puzzle, lang, message, ipHash).run();
  const id = ins && ins.meta ? ins.meta.last_row_id : null;
  const row = id
    ? await env.DB.prepare("SELECT id, nickname, category, puzzle, lang, message, reply_text, replied_at, created_at FROM feedback_posts WHERE id = ?1").bind(id).first()
    : null;
  return json(req, { ok: true, id, item: row ? fbRow(row) : null }, 201);
}

async function fbReply(req, env) {
  const secret = env && typeof env.FEEDBACK_ADMIN_TOKEN === "string" ? env.FEEDBACK_ADMIN_TOKEN : "";
  if (!secret) return err(req, 503, "admin_token_not_configured");
  const token = req.headers.get("X-Admin-Token") || "";
  if (!fbSafeEqual(token, secret)) return err(req, 401, "unauthorized");

  const b = await dyBody(req);
  if (!b) return err(req, 400, "invalid_json");
  const id = int(b.id, 1, 2147483647);
  if (id === null) return err(req, 400, "invalid_id");
  const replyText = fbCleanText(b.reply_text != null ? b.reply_text : b.replyText, 1000, true);
  if (!replyText) return err(req, 400, "invalid_reply_text");
  const status = b.status === "hidden" ? "hidden" : "visible";

  const upd = await env.DB.prepare(
    "UPDATE feedback_posts SET reply_text = ?1, replied_at = datetime('now'), status = ?2 WHERE id = ?3"
  ).bind(replyText, status, id).run();
  if (!upd || !upd.meta || upd.meta.changes === 0) return err(req, 404, "not_found");
  const row = await env.DB.prepare(
    "SELECT id, nickname, category, puzzle, lang, message, reply_text, replied_at, created_at FROM feedback_posts WHERE id = ?1"
  ).bind(id).first();
  return json(req, { ok: true, item: row ? fbRow(row) : null });
}

export default {
  async fetch(req, env) {
    try {
      const url = new URL(req.url);
      const path = url.pathname.replace(/\/+$/, "") || "/";
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
      if (path === "/" || path === "/api/health") return json(req, { ok: true, service: "gupu-yisha-api" });
      if (path === "/api/stats" && req.method === "GET") {
        const p = puzzleId(url.searchParams.get("puzzle") === "qixing" ? DEFAULT_PUZZLE : url.searchParams.get("puzzle"));
        if (!p) return err(req, 400, "invalid_puzzle");
        return json(req, await stats(env, p));
      }
      if (path === "/api/insights" && req.method === "GET") {
        const p = puzzleId(url.searchParams.get("puzzle") === "qixing" ? DEFAULT_PUZZLE : url.searchParams.get("puzzle") === "qiuyin" ? "qiuyin-xianglong" : url.searchParams.get("puzzle"));
        if (!p) return err(req, 400, "invalid_puzzle");
        return json(req, await insights(env, p));
      }
      // V5.13 江湖對弈
      if (path === "/api/duiyi/stats" && req.method === "GET") {
        const raw = url.searchParams.get("difficulty");
        const d = raw ? dyDiff(raw) : null;
        if (raw && !d) return err(req, 400, "invalid_difficulty");
        const s = await dyStats(env, d);
        return json(req, { ok: true, difficulty: d, stats: s.stats, leaderboards: s.leaderboards, leaderboard: d ? s.leaderboards[d] : undefined });
      }
      if (path === "/api/duiyi/game" && req.method === "POST") return await dyGame(req, env);
      if (path === "/api/duiyi/leaderboard" && req.method === "POST") return await dyClaim(req, env);
      // V5.17 棋友回饋與回覆區
      if (path === "/api/feedback" && req.method === "GET") return await fbList(req, env, url);
      if (path === "/api/feedback" && req.method === "POST") return await fbCreate(req, env);
      if (path === "/api/feedback/reply" && req.method === "POST") return await fbReply(req, env);
      if ((path === "/api/results" || path === "/api/result") && req.method === "POST") return await submit(req, env);
      const m = path.match(/^\/api\/results\/([A-Za-z0-9_-]{4,64})$/);
      if (m && req.method === "DELETE") {
        await env.DB.prepare("DELETE FROM results WHERE client_id = ?1").bind(m[1]).run();
        return json(req, { ok: true });
      }
      return err(req, 404, "not_found");
    } catch (e) {
      return err(req, 500, "internal_error");
    }
  },
};
