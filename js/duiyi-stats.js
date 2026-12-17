/**
 * V5.13 江湖對弈：我的戰績（localStorage）、江湖戰績榜（Worker /api/duiyi/stats）、終局結算卡與匿名對局紀錄。
 * 後台只收：難度、結果、紅方手數、秒數、提示／悔棋次數、來源（ig／mobile／desktop）；不收任何個人資料。
 * 任何網路失敗都安靜降級，不影響下棋。
 */
const WORKER_URL = "https://gupu-yisha-api.7350b5.workers.dev";
const SITE_URL = "https://rayimagestudio.com/gupu-yisha/duiyi.html";
const LS_STATS = "gupu-yisha:duiyi-stats-v2";
const LS_LEGACY = "gupu-yisha:duiyi-record";
const LS_NICK = "gupu-yisha:duiyi-nick";
const LS_CLAIMED = "gupu-yisha:duiyi-claimed";
const LEVEL_KEYS = ["easy", "mid", "hard"];
const API_DIFF = { easy: "easy", mid: "medium", hard: "hard" };
const FROM_API = { easy: "easy", medium: "mid", hard: "hard" };
// Same rule as api.js: on localhost the remote is off (tests never touch the real board) unless ?remote=1.
const REMOTE = !(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && !/[?&]remote=1\b/.test(location.search || ""));

export const DY = {
  remote: REMOTE,
  cache: null, // { stats: {easy|mid|hard: {...}}, boards: {easy|mid|hard: [...] } }
  state: "idle", // idle | loading | ok | error | off
  tab: "easy",
  posts: [], // test hook: every payload sent
  lastGame: null,
  levels: null,
};

const $ = (id) => document.getElementById(id);

export function randomId(prefix, len = 24) {
  const abc = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  try {
    const b = crypto.getRandomValues(new Uint8Array(len));
    for (const x of b) s += abc[x % 36];
  } catch {
    for (let i = 0; i < len; i++) s += abc[Math.floor(Math.random() * 36)];
  }
  return prefix + s;
}

export function detectSource() {
  const ua = navigator.userAgent || "";
  if (/Instagram/i.test(ua)) return "ig";
  if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return "mobile";
  let coarse = false;
  try { coarse = matchMedia("(pointer: coarse)").matches; } catch { coarse = false; }
  if ((navigator.maxTouchPoints > 0 || coarse) && Math.min(screen.width, screen.height) < 900) return "mobile";
  return "desktop";
}

/* ---------------- 我的戰績 (localStorage) ---------------- */
const blank = () => ({ win: 0, loss: 0, draw: 0, games: 0, fastestWin: null, streak: 0, bestStreak: 0 });
export function readStats() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LS_STATS) || "null"); } catch { s = null; }
  if (!s || typeof s !== "object") {
    s = {};
    // migrate the V5.10–V5.12 counts (win/draw/loss only)
    try {
      const old = JSON.parse(localStorage.getItem(LS_LEGACY) || "{}") || {};
      for (const k of LEVEL_KEYS) if (old[k]) { const r = blank(); r.win = old[k].win | 0; r.draw = old[k].draw | 0; r.loss = old[k].loss | 0; r.games = r.win + r.draw + r.loss; s[k] = r; }
    } catch { /* ignore */ }
  }
  for (const k of LEVEL_KEYS) s[k] = { ...blank(), ...(s[k] || {}) };
  return s;
}
export function recordFinish(level, kind, moves) {
  const s = readStats();
  const r = s[level];
  r.games += 1;
  r[kind] += 1;
  if (kind === "win") {
    r.streak += 1;
    r.bestStreak = Math.max(r.bestStreak, r.streak);
    if (moves > 0 && (r.fastestWin == null || moves < r.fastestWin)) r.fastestWin = moves;
  } else r.streak = 0;
  try { localStorage.setItem(LS_STATS, JSON.stringify(s)); } catch { /* private mode */ }
  renderMine();
  return r;
}

function renderMine() {
  const host = $("dy-mine-grid");
  if (!host || !DY.levels) return;
  const s = readStats();
  const cur = DY.getLevel ? DY.getLevel() : "easy";
  host.replaceChildren();
  for (const k of LEVEL_KEYS) {
    const r = s[k];
    const col = document.createElement("div");
    col.className = "dy-mine-col" + (k === cur ? " on" : "");
    col.dataset.testid = "dy-mine-" + k;
    col.setAttribute("data-testid", "dy-mine-" + k);
    const h = document.createElement("p"); h.className = "dy-mine-lv"; h.textContent = DY.levels[k].name;
    const wl = document.createElement("p"); wl.className = "dy-mine-wl";
    wl.innerHTML = '<b class="w"></b><i>勝</i><b class="l"></b><i>敗</i><b class="d"></b><i>和</i>';
    wl.querySelector(".w").textContent = r.win; wl.querySelector(".l").textContent = r.loss; wl.querySelector(".d").textContent = r.draw;
    const dl = document.createElement("dl"); dl.className = "dy-mine-dl";
    const add = (t, v, id) => { const dt = document.createElement("dt"); dt.textContent = t; const dd = document.createElement("dd"); dd.textContent = v; if (id) dd.setAttribute("data-testid", id); dl.append(dt, dd); };
    add("總盤數", r.games, "dy-mine-" + k + "-games");
    add("最快勝", r.fastestWin ? r.fastestWin + " 手" : "—", "dy-mine-" + k + "-fast");
    add("連勝", r.streak, "dy-mine-" + k + "-streak");
    add("最佳連勝", r.bestStreak, "dy-mine-" + k + "-best");
    col.append(h, wl, dl);
    host.append(col);
  }
}

/* ---------------- network ---------------- */
async function req(method, path, body) {
  if (!REMOTE) throw new Error("remote_off");
  const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = setTimeout(() => ctl && ctl.abort(), 7000);
  try {
    const r = await fetch(WORKER_URL + path, {
      method,
      mode: "cors",
      credentials: "omit",
      cache: "no-store",
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: ctl ? ctl.signal : undefined,
    });
    let j = null;
    try { j = await r.json(); } catch { j = null; }
    if (!r.ok || !j || j.ok === false) { const e = new Error((j && j.error) || "http_" + r.status); e.status = r.status; throw e; }
    return j;
  } finally { clearTimeout(timer); }
}

function okStats(s) {
  return s && typeof s === "object" && typeof s.total_finished === "number";
}
function mergeStats(diffApi, stats, board) {
  const k = FROM_API[diffApi];
  if (!k) return;
  if (!DY.cache) DY.cache = { stats: {}, boards: {} };
  if (okStats(stats)) DY.cache.stats[k] = stats;
  if (Array.isArray(board)) DY.cache.boards[k] = board;
}

export async function apiStats() {
  if (!REMOTE) { DY.state = "off"; renderBoard(); return null; }
  DY.state = DY.cache ? "ok" : "loading";
  renderBoard();
  try {
    const j = await req("GET", "/api/duiyi/stats");
    if (!j.stats || !j.leaderboards) throw new Error("bad_shape");
    let n = 0;
    for (const d of Object.keys(API_DIFF).map((k) => API_DIFF[k])) { if (okStats(j.stats[d]) && Array.isArray(j.leaderboards[d])) { mergeStats(d, j.stats[d], j.leaderboards[d]); n++; } }
    if (!n) throw new Error("bad_shape");
    DY.state = "ok";
  } catch {
    DY.state = DY.cache ? "ok" : "error";
  }
  renderBoard();
  return DY.cache;
}

/** Anonymous record of one game. Resolves to the server reply or null; never throws to the caller. */
export async function submitGame(g) {
  const body = {
    id: g.id,
    difficulty: API_DIFF[g.level] || "easy",
    result: g.result,
    moves: g.moves,
    duration_sec: g.durationSec,
    hints_used: g.hints,
    undos_used: g.undos,
    source: detectSource(),
  };
  if (g.result === "win" && g.claimToken) body.claim_token = g.claimToken;
  DY.posts.push(body);
  if (!REMOTE) return null;
  try {
    const j = await req("POST", "/api/duiyi/game", body);
    if (j && j.difficulty) mergeStats(j.difficulty, j.stats, j.leaderboard);
    if (DY.cache) { DY.state = "ok"; renderBoard(); }
    return j;
  } catch { return null; }
}

/* ---------------- 江湖戰績榜 ---------------- */
function claimedIds() {
  try { return new Set(JSON.parse(localStorage.getItem(LS_CLAIMED) || "[]")); } catch { return new Set(); }
}
function addClaimed(id) {
  const s = claimedIds(); s.add(id);
  try { localStorage.setItem(LS_CLAIMED, JSON.stringify([...s].slice(-50))); } catch { /* ignore */ }
}
const mmss = (sec) => String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");

function renderBoard() {
  const list = $("dy-lb-list"), sum = $("dy-lb-sum"), empty = $("dy-lb-empty");
  if (!list || !DY.levels) return;
  for (const b of document.querySelectorAll("[data-lb]")) {
    const on = b.dataset.lb === DY.tab;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", on ? "true" : "false");
  }
  const name = DY.levels[DY.tab].name;
  list.replaceChildren();
  empty.hidden = true;
  $("dy-lb").dataset.state = DY.state;
  if (DY.state === "off" || DY.state === "error") {
    sum.textContent = "江湖榜暫時連不上，稍後再來看看（不影響下棋）";
    return;
  }
  if (!DY.cache || !DY.cache.stats[DY.tab]) { sum.textContent = "江湖榜讀取中…"; return; }
  const st = DY.cache.stats[DY.tab];
  sum.textContent = st.total_finished > 0
    ? "全服完賽 " + st.total_finished + " 盤・紅方勝率 " + st.win_rate + "%（勝 " + st.wins + "・敗 " + st.losses + "・和 " + st.draws + "）"
    : "「" + name + "」還沒有人下完一盤，等你開張！";
  const rows = DY.cache.boards[DY.tab] || [];
  if (!rows.length) {
    empty.textContent = "還沒有人留名，成為第一位打贏「" + name + "」的高手！";
    empty.hidden = false;
    return;
  }
  const mine = claimedIds();
  for (const r of rows) {
    const li = document.createElement("li");
    li.className = "dy-lb-row" + (r.rank <= 3 ? " top" + r.rank : "") + (mine.has(r.game_id) ? " me" : "");
    li.setAttribute("data-testid", "dy-lb-row");
    const rk = document.createElement("span"); rk.className = "rk"; rk.textContent = r.rank;
    const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = r.nickname;
    const mv = document.createElement("span"); mv.className = "mv"; mv.textContent = r.moves + " 手・" + mmss(r.duration_sec | 0);
    const tg = document.createElement("span"); tg.className = "tg" + (r.pure ? " pure" : "");
    tg.textContent = r.pure ? "純實力" : [r.hints_used ? "提示 " + r.hints_used : "", r.undos_used ? "悔棋 " + r.undos_used : ""].filter(Boolean).join("・");
    li.append(rk, nm, mv, tg);
    list.append(li);
  }
}

export function onLevelChanged(level) {
  if (DY.levels && DY.levels[level]) DY.tab = level;
  renderBoard();
  renderMine();
}

/* ---------------- 複製 ---------------- */
/** Copy during the click gesture first (execCommand works in IG/LINE in-app browsers), then the Clipboard API. */
export async function copyText(text) {
  let done = false;
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
    document.body.append(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
    done = document.execCommand && document.execCommand("copy");
    ta.remove();
  } catch { done = false; }
  if (!done && navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(text); done = true; } catch { done = false; }
  }
  return !!done;
}

function shareText(fin, name) {
  const extra = "（" + fin.hints + " 提示 " + fin.undos + " 悔棋）";
  if (fin.result === "win") return "我在《古譜一殺・江湖對弈》用 " + fin.moves + " 手擊敗「" + name + "」" + extra + "！來挑戰：" + SITE_URL;
  if (fin.result === "draw") return "我在《古譜一殺・江湖對弈》和「" + name + "」苦戰 " + fin.moves + " 手下成和棋！你能贏嗎？來挑戰：" + SITE_URL;
  return "我在《古譜一殺・江湖對弈》和「" + name + "」大戰 " + fin.moves + " 手，惜敗！你能贏嗎？來挑戰：" + SITE_URL;
}

/* ---------------- 結算卡 ---------------- */
let CARD = null; // { fin, name }

function globalLine(fin, name, st) {
  if (!okStats(st) || st.total_finished < 1) return "";
  if (fin.result === "win" && st.wins <= 5) return "你是第 " + st.wins + " 位打贏「" + name + "」的玩家！（全服完賽 " + st.total_finished + " 盤）";
  if (st.wins === 0) return "全服完賽 " + st.total_finished + " 盤，還沒有人打贏「" + name + "」，下一個就是你！";
  return "全服完賽 " + st.total_finished + " 盤，目前 " + st.win_rate + "% 玩家贏過「" + name + "」";
}

export function wireResultCard(fin, ctx) {
  CARD = { fin, name: ctx.name };
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set("dy-r-moves", fin.moves + " 手");
  set("dy-r-time", fin.mmss);
  set("dy-r-hints", fin.hints + " 次");
  set("dy-r-undos", fin.undos + " 次");
  const gl = $("dy-r-global");
  gl.textContent = "";
  gl.hidden = true;
  const pure = fin.hints === 0 && fin.undos === 0;
  $("dy-r-pure").hidden = !(fin.result === "win" && pure);
  const mineLine = $("dy-r-mine");
  if (ctx.mine && fin.result === "win") mineLine.textContent = ctx.mine.streak > 1 ? "「" + ctx.name + "」" + ctx.mine.streak + " 連勝中！" : ctx.mine.fastestWin === fin.moves ? "這是你在「" + ctx.name + "」最快的一勝！" : "";
  else mineLine.textContent = "";
  mineLine.hidden = !mineLine.textContent;
  // 留名
  const form = $("dy-claim");
  const msg = $("dy-claim-msg");
  const btn = $("dy-claim-btn");
  form.hidden = fin.result !== "win" || !ctx.recordable;
  form.dataset.state = "wait";
  msg.textContent = REMOTE ? "連線江湖榜中…" : "江湖榜暫時連不上，這盤已記在「我的戰績」";
  btn.disabled = true;
  btn.textContent = "留名江湖榜";
  const inp = $("dy-claim-nick");
  try { inp.value = localStorage.getItem(LS_NICK) || ""; } catch { inp.value = ""; }
  $("dy-copy-fallback").hidden = true;
  $("dy-copy-btn").textContent = "複製戰績";
  // The server reply (if any) fills the global line and unlocks 留名.
  queueMicrotask(async () => {
    const reply = fin.pending ? await fin.pending : null;
    if (!CARD || CARD.fin !== fin) return;
    const st = reply && okStats(reply.stats) ? reply.stats : DY.cache && DY.cache.stats[fin.level];
    const line = reply ? globalLine(fin, ctx.name, st) : "";
    gl.textContent = line;
    gl.hidden = !line;
    if (fin.result === "win" && ctx.recordable) {
      if (reply && reply.game_id && fin.claimToken) {
        fin.gameId = reply.game_id;
        form.dataset.state = "ready";
        btn.disabled = false;
        msg.textContent = "想讓大家看到你嗎？留個暱稱（選填，最多 16 字）";
      } else {
        form.dataset.state = "off";
        msg.textContent = "江湖榜暫時連不上，這盤已記在「我的戰績」";
      }
    }
  });
}

async function onClaim() {
  if (!CARD) return;
  const { fin } = CARD;
  const btn = $("dy-claim-btn"), msg = $("dy-claim-msg"), inp = $("dy-claim-nick");
  const nick = Array.from(String(inp.value || "").replace(/\s+/g, " ").trim()).slice(0, 16).join("").trim();
  if (!nick) { msg.textContent = "先輸入一個暱稱吧"; inp.focus(); return; }
  if (!fin.gameId || !fin.claimToken) { msg.textContent = "江湖榜暫時連不上，稍後再試"; return; }
  btn.disabled = true;
  btn.textContent = "送出中…";
  try { localStorage.setItem(LS_NICK, nick); } catch { /* ignore */ }
  try {
    const j = await req("POST", "/api/duiyi/leaderboard", { game_id: fin.gameId, claim_token: fin.claimToken, nickname: nick });
    if (CARD && CARD.fin !== fin) return;
    addClaimed(fin.gameId);
    if (j.difficulty) mergeStats(j.difficulty, j.stats, j.leaderboard);
    DY.tab = fin.level;
    DY.state = "ok";
    renderBoard();
    $("dy-claim").dataset.state = "done";
    msg.textContent = j.rank ? "已上榜！目前排第 " + j.rank + " 名" : "已留名！（這盤暫時沒進前 20）";
    btn.textContent = "更新暱稱";
  } catch {
    msg.textContent = "暫時送不出去，稍後再試一次";
    btn.textContent = "留名江湖榜";
  }
  btn.disabled = false;
}

async function onCopy() {
  if (!CARD) return;
  const text = shareText(CARD.fin, CARD.name);
  const btn = $("dy-copy-btn");
  const ok = await copyText(text);
  if (ok) {
    btn.textContent = "已複製！";
    clearTimeout(onCopy.t);
    onCopy.t = setTimeout(() => { btn.textContent = "複製戰績"; }, 2200);
  } else {
    const fb = $("dy-copy-fallback");
    fb.hidden = false;
    fb.value = text;
    fb.focus();
    fb.select();
    btn.textContent = "請長按文字複製";
  }
}

export function initPanels({ levels, getLevel }) {
  DY.levels = levels;
  DY.getLevel = getLevel;
  DY.tab = getLevel();
  for (const b of document.querySelectorAll("[data-lb]")) b.addEventListener("click", () => {
    DY.tab = b.dataset.lb;
    renderBoard();
    if (DY.state === "error") apiStats();
  });
  $("dy-claim-btn").addEventListener("click", onClaim);
  $("dy-claim-nick").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); onClaim(); } });
  $("dy-copy-btn").addEventListener("click", onCopy);
  renderMine();
  renderBoard();
  // Leaderboard is below the fold: fetch it after the board is up, never blocking play.
  const go = () => apiStats().catch(() => {});
  if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 1500 });
  else setTimeout(go, 600);
}
