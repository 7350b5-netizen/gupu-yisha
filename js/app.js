[... earlier output omitted: 870 lines, 32986 characters dropped from the start ...]
  const node = board.querySelector('[data-piece-sq="' + from + '"]');
  if (!node) return;
  const firstHit = board.querySelector(".hit");
  if (firstHit) firstHit.parentNode.insertBefore(node, firstHit);
  const a = parseSq(from);
  const b = parseSq(to);
  const anim = node.animate(
    [
      { transform: "translate(" + X(a.x) + "px, " + Y(a.y) + "px)" },
      { transform: "translate(" + X(b.x) + "px, " + Y(b.y) + "px)" },
    ],
    { duration: ANIM_MS, easing: "ease-out", fill: "forwards" }
  );
  try {
    await anim.finished;
  } catch {
    /* node replaced */
  }
}

async function runTurn(uci) {
  S.history.push(snapshot());
  S.callout = "";
  S.hint = null;
  S.selected = null;
  S.legal = [];
  const key = S.pos.key();
  const node = S.nodes[key];
  const info = node ? node.moves.find((m) => m.uci === uci) : null;
  const cn = info ? info.cn : S.pos.notation(uci);
  const gives = info ? !!info.isCheck : moveGivesCheck(uci);
  const caps = info ? !!info.isCapture : !!S.pos.pieceAtSq(uci.slice(2, 4));
  if (S.redUcis.length === 0) S.firstCheck = gives;

  const preview = S.pos.clone();
  preview.make(uci);
  let nextKey = preview.key();
  if (info) {
    preview.make(info.replyUci);
    nextKey = preview.key();
  }
  const terminal = info && (info.end === "draw" || info.end === "black_win" || info.end === "red_win");
  const leaving = !terminal && (!info || info.end === "ongoing" || !S.nodes[nextKey]);
  let text = info ? (info.comment || synthesize(info)) : "你走出" + cn + "。這步不在古譜應著裡，本地 AI 接手續弈。";
  if (leaving && info) text += " 古譜樹到此為止，接下來由本地 AI 續弈。";
  S.comment = text;
  S.scoreText = info ? scoreLabel(info.score) : "";
  if (leaving) S.fallback = true;
  if (leaving && !S.offTree) {
    // V5.4: remember the first position the precomputed tree doesn't cover, so Koko can add it later.
    S.offTree = true;
    if (!info) {
      S.offTreeFen = S.pos.fen();
      S.offTreeMove = cn + " (" + uci + ")";
    } else {
      S.offTreeFen = preview.fen();
      S.offTreeMove = "樹尾：" + cn + " (" + uci + ") → " + (info.replyCn || "") + " (" + info.replyUci + ")";
    }
  }
  S.redUcis.push(uci);
  S.log.push({ side: "w", uci, cn, callout: "" });
  S.last = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
  syncChrome();
  if (caps) playCapture();
  else playClick();
  if (gives) playCheck();
  await animateMove(uci);
  S.pos.make(uci);
  bump();

  if (!S.pos.legalMoves().length) {
    await finish("red_win", null, { reason: S.pos.isCheck() ? "checkmate" : "stalemate" });
    return;
  }

  const aiPromise = info ? null : Promise.resolve().then(() => aiMove());
  await sleep(PAUSE_MS);
  let reply = info ? info.replyUci : null;
  let replyCn = info ? info.replyCn : "";
  if (!info) {
    const ai = await aiPromise;
    if (!ai) {
      await finish("red_win", null, { reason: S.pos.isCheck() ? "checkmate" : "stalemate" });
      return;
    }
    reply = ai.uci;
    replyCn = ai.cn || S.pos.notation(reply);
  }

  const parts = [];
  const replyCaps = info ? !!info.replyIsCapture : !!S.pos.pieceAtSq(reply.slice(2, 4));
  const replyDisc = info ? !!info.replyDiscovered : false;
  const replyCheck = info ? !!info.replyIsCheck : moveGivesCheck(reply);
  if (replyCaps) parts.push("吃！");
  if (replyDisc) parts.push("閃將！");
  else if (replyCheck) parts.push("將軍！");
  S.callout = parts.join("\n");
  S.replies.push(reply);
  S.log.push({ side: "b", uci: reply, cn: replyCn, callout: S.callout });
  S.last = { from: reply.slice(0, 2), to: reply.slice(2, 4) };
  syncChrome();
  if (replyCaps) playCapture();
  else playClick();
  if (replyDisc || replyCheck) playCheck();
  await animateMove(reply);
  S.pos.make(reply);
  const repeats = bump();

  if (terminal) {
    await finish(info.end === "red_win" ? "red_win" : info.end, info);
    return;
  }
  if (leaving) S.fallback = true;
  if (S.fallback && repeats >= 3) {
    await finish("draw", null, { reason: "repeat" });
    return;
  }
  const outcome = S.pos.outcome();
  if (outcome) {
    await finish(outcome.end, null, { reason: outcome.reason });
    return;
  }
  if (S.fallback && S.redUcis.length >= 80) {
    await finish("draw", null, { reason: "limit" });
    return;
  }
  S.busy = false;
  paint();
}

async function playerMove(uci) {
  if (S.busy || S.status !== "playing" || !S.pos || S.pos.side !== "w") return;
  if (!S.redUcis.length) maybeMuteHint();
  S.busy = true;
  syncChrome();
  try {
    await runTurn(uci);
  } catch {
    S.busy = false;
    S.status = "playing";
    toast("這步沒走成，請悔棋或重開。");
    paint();
  }
}

function explainIllegal(from, to) {
  if (S.pos.key() === S.startKey) {
    for (const blocked of S.puzzle.blocked || []) {
      const bf = blocked.uci.slice(0, 2);
      const bt = blocked.uci.slice(2, 4);
      if (bf === from && sameDirection(from, bt, to) && isBeyondBlocker(S.pos, from, to)) {
        toast(blocked.reason);
        return;
      }
    }
  }
  toast("這一步走不到。");
}

function handleTap(sq) {
  if (R.active || S.busy || S.status !== "playing" || S.pos.side !== "w") return;
  const piece = S.pos.pieceAtSq(sq);
  const mine = piece && pieceColor(piece) === "w";
  if (S.selected) {
    const mv = S.legal.find((m) => m.to === sq);
    if (mv) {
      playerMove(mv.uci);
      return;
    }
    if (sq === S.selected) {
      S.selected = null;
      S.legal = [];
      paint();
      return;
    }
    if (!mine) {
      explainIllegal(S.selected, sq);
      return;
    }
  }
  if (mine) {
    S.selected = sq;
    S.legal = S.pos.legalMoves().filter((m) => m.from === sq);
    paint();
  }
}

function tryMove(from, to) {
  const mv = S.pos.legalMoves().find((m) => m.from === from && m.to === to);
  if (!mv) {
    explainIllegal(from, to);
    S.selected = from;
    S.legal = S.pos.legalMoves().filter((m) => m.from === from);
    paint();
    return;
  }
  playerMove(mv.uci);
}

function clientPoint(clientX, clientY) {
  const pt = board.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const ctm = board.getScreenCTM();
  if (!ctm) return null;
  return pt.matrixTransform(ctm.inverse());
}

function clientToSquare(clientX, clientY) {
  const p = clientPoint(clientX, clientY);
  if (!p) return null;
  let best = null;
  let bestD = Infinity;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const dx = p.x - X(x);
      const dy = p.y - Y(y);
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = sqName(x, y);
      }
    }
  }
  if (bestD > (CELL * 0.55) ** 2) return null;
  return best;
}

function clearGhost() {
  if (ghost) ghost.remove();
  ghost = null;
}

function showGhost(sq, clientX, clientY) {
  clearGhost();
  const piece = S.pos.pieceAtSq(sq);
  if (!piece) return;
  ghost = pieceNode(piece, "ghost");
  ghost.style.pointerEvents = "none";
  board.appendChild(ghost);
  const origin = board.querySelector('[data-piece-sq="' + sq + '"]');
  if (origin) origin.style.opacity = "0.35";
  const p = clientPoint(clientX, clientY);
  if (p) ghost.style.transform = "translate(" + p.x + "px, " + p.y + "px)";
}

function onHint() {
  if (S.busy || S.status !== "playing") return;
  unlockAudio();
  S.assisted = true;
  const node = S.nodes[S.pos.key()];
  if (node) {
    const best = node.moves.find((m) => m.uci === node.best) || node.moves[0];
    S.hint = { from: best.uci.slice(0, 2), to: best.uci.slice(2, 4) };
    S.comment = "提示：" + best.cn + "。" + (best.comment || synthesize(best));
    S.scoreText = scoreLabel(best.score);
  } else {
    const ai = chooseMove(S.pos, { maxDepth: 4, minDepth: 3, budgetMs: 180 });
    if (!ai) return;
    S.hint = { from: ai.uci.slice(0, 2), to: ai.uci.slice(2, 4) };
    S.comment = "提示（本地 AI）：" + ai.cn + "。古譜沒有這一步的應著。";
    S.scoreText = "";
    S.fallback = true;
    if (!S.offTree) {
      S.offTree = true;
      S.offTreeFen = S.pos.fen();
      S.offTreeMove = "提示時已在樹外";
    }
  }
  S.callout = "";
  paint();
}

function onUndo() {
  if (S.busy) return;
  if (!S.history.length) {
    toast("沒有可悔的棋。");
    return;
  }
  const snap = S.history.pop();
  const assisted = S.assisted;
  restore(snap);
  S.assisted = assisted || S.assisted;
  S.usedUndo = true;
  if (S.runId) {
    retractResult(S.runId);
    S.runId = null;
    refreshLeaderboard();
  }
  paint();
}

function onReset() {
  if (S.busy) return;
  closeReview();
  resetPosition();
  paint();
}

function currentRegionInput() {
  return cleanRegion(document.getElementById("region-input").value);
}

function syncRegionUi() {
  const region = currentRegionInput() || DEFAULT_REGION;
  for (const b of document.querySelectorAll("#region-chips button")) {
    const on = b.dataset.region === region;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  const nick = document.getElementById("nick-input").value.trim() || "匿名棋客";
  document.getElementById("nick-preview").textContent = "榜上顯示：" + formatPlayerLabel(region, nick);
}

function buildRegionChips() {
  const box = document.getElementById("region-chips");
  if (box.children.length) return;
  for (const name of REGION_CHIPS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.dataset.region = name;
    b.addEventListener("click", () => {
      document.getElementById("region-input").value = name;
      syncRegionUi();
    });
    box.append(b);
  }
}

function openNick() {
  buildRegionChips();
  const input = document.getElementById("nick-input");
  document.getElementById("region-input").value = S.region || "";
  input.value = S.nickname && S.nickname !== "匿名棋客" ? S.nickname : "";
  syncRegionUi();
  document.getElementById("nick-start").textContent = S.clockOn ? "儲存稱呼" : "進入棋局";
  document.getElementById("nick-modal").hidden = false;
  input.focus();
}

function confirmNick(name, region) {
  S.nickname = (name || "").trim() || "匿名棋客";
  S.region = cleanRegion(region != null ? region : S.region) || DEFAULT_REGION;
  writeProfile({ nickname: S.nickname, region: S.region });
  document.getElementById("nick-modal").hidden = true;
  if (!S.clockOn) {
    S.startedAt = Date.now();
    S.clockOn = true;
  }
  paint();
}

function openCodex() {
  renderCodex();
  document.getElementById("codex-modal").hidden = false;
}

/** Hidden-textarea + execCommand copy: the path that still works in IG / Threads / LINE iOS in-app browsers. */
function legacyCopy(text) {
  let ok = false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.setAttribute("aria-hidden", "true");
  area.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px;pointer-events:none;";
  document.body.appendChild(area);
  const sel = document.getSelection ? document.getSelection() : null;
  const prev = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length); // iOS needs an explicit range
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  if (prev && sel) {
    try { sel.removeAllRanges(); sel.addRange(prev); } catch { /* ignore */ }
  }
  return ok;
}

export async function copyText(text) {
  // execCommand first while we are still inside the tap (in-app browsers drop the gesture after an await).
  if (legacyCopy(text)) return true;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through */
  }
  return false;
}

const COPY_LABEL = "一鍵複製戰績";
async function onCopy() {
  const text = buildShare();
  const ok = await copyText(text);
  const btn = document.getElementById("copy-taunt");
  const manual = document.getElementById("share-manual");
  if (ok) {
    manual.hidden = true;
    btn.textContent = "已複製！";
    toast("已複製！貼去 Threads / IG / LINE 炫耀");
  } else {
    // Last resort: show the text so the player can long-press → 全選 → 拷貝.
    manual.value = text;
    manual.hidden = false;
    try { manual.focus({ preventScroll: true }); manual.select(); } catch { /* ignore */ }
    btn.textContent = "請長按下方文字複製";
    toast("這個瀏覽器不讓自動複製：請長按下方文字 → 全選 → 拷貝");
  }
  window.setTimeout(() => {
    btn.textContent = COPY_LABEL;
  }, 2200);
}

function wire() {
  board.addEventListener("pointerdown", (event) => {
    if (R.active || S.busy || S.status !== "playing") return;
    const hit = event.target.closest ? event.target.closest("[data-sq]") : null;
    if (!hit) return;
    event.preventDefault();
    unlockAudio();
    const sq = hit.dataset.sq;
    const piece = S.pos.pieceAtSq(sq);
    ptr = {
      id: event.pointerId,
      sq,
      x: event.clientX,
      y: event.clientY,
      mine: !!(piece && pieceColor(piece) === "w" && S.pos.side === "w"),
      dragging: false,
    };
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener("pointermove", (event) => {
    if (!ptr || event.pointerId !== ptr.id || !ptr.mine) return;
    const dist = Math.hypot(event.clientX - ptr.x, event.clientY - ptr.y);
    if (!ptr.dragging && dist > 8) {
      ptr.dragging = true;
      if (S.selected !== ptr.sq) {
        S.selected = ptr.sq;
        S.legal = S.pos.legalMoves().filter((m) => m.from === ptr.sq);
        renderBoard();
      }
      showGhost(ptr.sq, event.clientX, event.clientY);
    } else if (ptr.dragging) {
      const p = clientPoint(event.clientX, event.clientY);
      if (ghost && p) ghost.style.transform = "translate(" + p.x + "px, " + p.y + "px)";
    }
  });
  board.addEventListener("pointerup", (event) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    const start = ptr.sq;
    const dragging = ptr.dragging;
    ptr = null;
    clearGhost();
    if (dragging) {
      const dest = clientToSquare(event.clientX, event.clientY);
      if (dest) tryMove(start, dest);
      else paint();
      return;
    }
    handleTap(start);
  });
  board.addEventListener("pointercancel", () => {
    ptr = null;
    clearGhost();
    paint();
  });

  document.getElementById("undo").addEventListener("click", onUndo);
  document.getElementById("reset").addEventListener("click", onReset);
  document.getElementById("hint").addEventListener("click", onHint);
  document.getElementById("sfx").addEventListener("click", () => {
    S.muted = !S.muted;
    setMuted(S.muted);
    writeProfile({ muted: S.muted });
    paint();
  });
  document.getElementById("codex-open").addEventListener("click", openCodex);
  document.getElementById("codex-close").addEventListener("click", () => {
    document.getElementById("codex-modal").hidden = true;
  });
  document.getElementById("codex-modal").addEventListener("click", (event) => {
    if (event.target.id === "codex-modal") document.getElementById("codex-modal").hidden = true;
  });
  document.getElementById("nickname-chip").addEventListener("click", openNick);
  document.getElementById("nick-form").addEventListener("submit", (event) => {
    event.preventDefault();
    confirmNick(document.getElementById("nick-input").value, currentRegionInput());
  });
  document.getElementById("region-input").addEventListener("input", syncRegionUi);
  document.getElementById("nick-input").addEventListener("input", syncRegionUi);
  document.getElementById("nick-skip").addEventListener("click", () => confirmNick("", currentRegionInput()));
  document.getElementById("copy-taunt").addEventListener("click", onCopy);
  document.getElementById("rematch").addEventListener("click", onReset);
  document.getElementById("result-codex").addEventListener("click", openCodex);
  const dismissResult = () => {
    S.resultDismissed = true;
    document.getElementById("result").hidden = true;
  };
  document.getElementById("result-close").addEventListener("click", dismissResult);
  document.getElementById("result-review").addEventListener("click", dismissResult);
  document.getElementById("result").addEventListener("click", (event) => {
    if (event.target.id === "result") dismissResult();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (R.active && document.getElementById("codex-modal").hidden) {
      closeReview();
    } else if (!document.getElementById("codex-modal").hidden) {
      document.getElementById("codex-modal").hidden = true;
    } else if (!document.getElementById("result").hidden) {
      dismissResult();
    } else if (!document.getElementById("nick-modal").hidden) {
      confirmNick("");
    }
  });
  document.addEventListener("pointerdown", () => unlockAudio());
  wireAudioUnlock();
}

/** V5.4: one gentle, one-time hint on older iOS where the silent switch mutes the 喀嚓 / 將軍 sounds. */
function maybeMuteHint() {
  if (S.muted || !needsMuteHint() || readFlag("mute-hint")) return;
  writeFlag("mute-hint");
  window.setTimeout(() => toast("沒聽到「喀嚓」落子聲？把手機側邊的靜音鍵撥開就有音效囉。"), 900);
}

const treeCache = new Map();

async function loadTree(meta) {
  if (treeCache.has(meta.slug)) return treeCache.get(meta.slug);
  const res = await fetch(new URL(meta.tree + "?v=v5.3", document.baseURI));
  if (!res.ok) throw new Error(String(res.status));
  const tree = await res.json();
  treeCache.set(meta.slug, tree);
  return tree;
}

/** Keep the address bar on the active puzzle so copying it shares that exact puzzle. */
function syncUrl(slug, { initial = false } = {}) {
  try {
    const url = new URL(location.href);
    // A bare URL means 《七星聚會》: keep it bare on first load, but be explicit after a switch.
    if (initial && !url.searchParams.has("puzzle")) return;
    if (url.searchParams.get("puzzle") === slug) return;
    url.searchParams.set("puzzle", slug);
    history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  } catch {
    /* file:// or sandboxed: the game still works, only the URL stays */
  }
}

function syncLibrary() {
  for (const card of document.querySelectorAll("[data-puzzle]")) {
    const on = card.dataset.puzzle === S.slug;
    card.classList.toggle("active", on);
    card.setAttribute("aria-pressed", on ? "true" : "false");
    const tag = card.querySelector("span");
    if (tag) tag.textContent = on ? "挑戰中" : "點我挑戰";
  }
  document.title = "古譜一殺｜" + S.meta.title;
  board.setAttribute("aria-label", S.meta.title + "棋盤");
  const desc = document.querySelector('meta[name="description"]');
  if (desc && S.puzzle) desc.setAttribute("content", "古譜一殺：" + S.meta.title + "互動殘局。" + S.puzzle.goal);
}

let switching = false;
async function selectPuzzle(slug, { initial = false } = {}) {
  const meta = PUZZLES[slug];
  if (!meta || switching) return false;
  if (R.active && !(slug === S.slug && S.puzzle)) closeReview();
  if (!initial && slug === S.slug && S.puzzle) {
    syncUrl(slug);
    return true;
  }
  if (S.busy) {
    toast("黑方還在想，等這手走完再換棋局。");
    return false;
  }
  switching = true;
  let tree;
  try {
    tree = await loadTree(meta);
  } catch {
    switching = false;
    if (initial) document.getElementById("boot-error").hidden = false;
    else toast("《" + meta.title + "》棋譜載入失敗，請檢查網路再試一次。");
    return false;
  }
  const clockWasOn = S.clockOn || !initial;
  S.slug = slug;
  S.meta = meta;
  S.puzzle = tree.puzzle;
  S.nodes = tree.nodes;
  S.codex = new Set(readCodex(meta.id));
  resetPosition();
  // 地區・暱稱 is shared by every puzzle (one profile in localStorage): never ask again on a switch.
  if (!clockWasOn) {
    S.clockOn = false;
    S.startedAt = 0;
  }
  document.getElementById("codex-modal").hidden = true;
  syncUrl(slug, { initial });
  syncLibrary();
  renderCodex();
  paint();
  switching = false;
  // Clear the old puzzle's numbers right away so nobody reads 七星聚會 stats under 蚯蚓降龍.
  const top = document.getElementById("global-top");
  if (top && !initial) {
    top.textContent = "全球累計人次挑戰・載入中…";
    top.dataset.state = "loading";
  }
  refreshLeaderboard();
  return true;
}


/* ===================== V5.5 覆盤／看解說（?review=1 才看得到） ===================== */
const REVIEW_FLAG = (() => {
  try {
    return new URLSearchParams(location.search).get("review") === "1";
  } catch {
    return false;
  }
})();
const reviewCache = new Map();
const TONE_COLOR = { good: "#3f8f52", bad: "#c4372c", warn: "#b5821f", plain: "#b98a45" };

async function loadReview(meta) {
  if (!meta.review) return null;
  if (reviewCache.has(meta.slug)) return reviewCache.get(meta.slug);
  const res = await fetch(new URL(meta.review + "?v=v5.5", document.baseURI));
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  reviewCache.set(meta.slug, data);
  return data;
}

function gameEndText() {
  if (S.status === "playing") return "";
  if (S.treeEnd === "draw") return "破局成功：守和《" + S.meta.title + "》！";
  if (S.status === "draw") return "長局作和。";
  if (S.status === "red_win") return "紅方勝！";
  return "踩進陷阱，被黑方" + (S.reason === "stalemate" ? "困斃" : "絕殺") + "。";
}

/** Where a line leaves the main line (so 「黑改車一進五」 opens right at its branch point). */
function divergence(L) {
  const main = R.lines.find((x) => x.kind === "main");
  if (!main || L === main || L.kind === "mine") return 0;
  let i = 0;
  while (i < L.moves.length && main.moves[i] === L.moves[i]) i++;
  return i;
}

function drawReviewArrows(root) {
  for (const a of R.arrows) {
    const pa = parseSq(a.from);
    const pb = parseSq(a.to);
    const x1 = X(pa.x);
    const y1 = Y(pa.y);
    const x2 = X(pb.x);
    const y2 = Y(pb.y);
    const col = TONE_COLOR[a.tone] || TONE_COLOR.plain;
    const g = el("g", { class: "rv-arrow", "data-testid": "rv-arrow-" + a.n, "data-uci": a.uci });
    g.append(el("circle", { cx: x2, cy: y2, r: RAD + 1.5, fill: "none", stroke: col, "stroke-width": 2.6, "stroke-dasharray": "5 4", class: "rv-dest" }));
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const lead = Math.min(RAD - 5, len * 0.3); // start at the piece's rim so the glyph stays readable
    const sx = x1 + ux * lead;
    const sy = y1 + uy * lead;
    const ex = x2 - ux * (RAD + 3);
    const ey = y2 - uy * (RAD + 3);
    g.append(el("line", { x1: sx, y1: sy, x2: ex, y2: ey, stroke: "#fff8ee", "stroke-width": 8.5, "stroke-linecap": "round", opacity: 0.85 }));
    g.append(el("line", { x1: sx, y1: sy, x2: ex, y2: ey, stroke: col, "stroke-width": 5, "stroke-linecap": "round" }));
    const px = -uy;
    const py = ux;
    const hl = 13;
    const hw = 8;
    g.append(el("path", {
      d: "M" + ex + "," + ey + " L" + (ex - ux * hl + px * hw) + "," + (ey - uy * hl + py * hw) + " L" + (ex - ux * hl - px * hw) + "," + (ey - uy * hl - py * hw) + " Z",
      fill: col,
      stroke: "#fff8ee",
      "stroke-width": 1.2,
    }));
    // Short arrows (e.g. 炮二退一) would hide their number on the moving piece: park it on the target ring.
    const short = len < 80;
    const mx = short ? x2 + (RAD - 2) * 0.72 : (sx + ex) / 2;
    const my = short ? y2 - (RAD - 2) * 0.72 : (sy + ey) / 2;
    g.append(el("circle", { cx: mx, cy: my, r: 10.5, fill: col, stroke: "#fff8ee", "stroke-width": 2 }));
    g.append(el("text", { x: mx, y: my + 0.5, "text-anchor": "middle", "dominant-baseline": "central", class: "rv-num", text: String(a.n) }));
    root.append(g);
  }
}

function renderReviewChips() {
  const box = document.getElementById("rv-lines");
  box.replaceChildren();
  for (const L of R.lines) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rv-chip";
    b.dataset.line = L.id;
    b.dataset.testid = "rv-line-" + L.id;
    b.setAttribute("data-testid", "rv-line-" + L.id);
    b.textContent = L.short;
    b.addEventListener("click", () => {
      stopReviewPlay();
      selectReviewLine(L.id, divergence(L));
    });
    box.append(b);
  }
}

function selectReviewLine(id, idx = 0) {
  const L = R.lines.find((x) => x.id === id) || R.lines[0];
  R.line = L;
  R.idx = idx;
  paintReview();
}

function paintReview() {
  const L = R.line;
  if (!L) return;
  const $ = (id) => document.getElementById(id);
  R.idx = Math.max(0, Math.min(R.idx, L.plies.length));
  R.pos = new Position(L.fens[R.idx]);
  const p = R.idx > 0 ? L.plies[R.idx - 1] : null;
  R.last = p ? { from: p.uci.slice(0, 2), to: p.uci.slice(2, 4) } : null;
  const br = R.branches.get(L.keys[R.idx]);
  R.arrows = br ? br.options.map((o) => ({ n: o.n, uci: o.uci, from: o.uci.slice(0, 2), to: o.uci.slice(2, 4), tone: o.tone })) : [];
  FLIP = R.flipped;
  renderBoard();
  const game = $("game");
  game.dataset.review = "1";
  game.dataset.rvLine = L.id;
  game.dataset.rvIdx = String(R.idx);
  const tag = $("rv-tag");
  const comment = $("rv-comment");
  if (p) {
    $("rv-ply").textContent = plyLabel(R.idx - 1, p.side);
    $("rv-cn").textContent = p.cn;
    tag.hidden = !p.tag;
    tag.textContent = TAG[p.tag] || "";
    tag.dataset.tone = p.tag === "mate" ? (p.side === "w" ? "good" : "bad") : TONE[p.tag] || "plain";
    let ev = evalLabel(p.s, p.d);
    if (p.nl != null && p.nLegal && (p.tag === "only" || p.tag === "onlyReply" || p.tag === "blunder")) {
      ev += (ev ? "・" : "") + p.nLegal + " 個合法著法中 " + p.nl + " 個不輸";
    }
    $("rv-eval").textContent = ev;
    comment.textContent = p.note || autoComment(p);
    comment.dataset.layer = p.note ? "1" : "2";
  } else {
    $("rv-ply").textContent = "開局";
    $("rv-cn").textContent = L.title;
    tag.hidden = true;
    tag.textContent = "";
    $("rv-eval").textContent = "";
    comment.textContent = L.intro || (L.kind === "mine" ? "你剛剛下的這一局，從第一手開始逐步覆盤。" : S.puzzle.goal);
    comment.dataset.layer = L.intro ? "1" : "2";
  }
  const atEnd = R.idx === L.plies.length;
  const end = $("rv-end");
  end.hidden = !(atEnd && L.endText);
  end.textContent = atEnd ? L.endText : "";
  $("rv-progress").textContent = L.title + "・" + R.idx + " / " + L.plies.length + " 手";
  $("rv-first").disabled = R.idx === 0;
  $("rv-prev").disabled = R.idx === 0;
  $("rv-next").disabled = atEnd;
  for (const b of document.querySelectorAll("#rv-lines .rv-chip")) b.setAttribute("aria-pressed", b.dataset.line === L.id ? "true" : "false");
  const box = $("rv-branch");
  const btns = $("rv-branch-btns");
  btns.replaceChildren();
  box.hidden = !br;
  if (br) {
    $("rv-branch-title").textContent = br.title || "這裡有 " + br.options.length + " 條路";
    for (const o of br.options) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "rv-opt";
      b.dataset.tone = o.tone;
      b.setAttribute("data-testid", "rv-opt-" + o.n);
      b.dataset.line = o.line;
      if (L.moves[R.idx] === o.uci) b.setAttribute("aria-current", "true");
      const n = document.createElement("b");
      n.textContent = String(o.n);
      const t = document.createElement("span");
      t.textContent = o.cn;
      const s = document.createElement("small");
      s.textContent = o.outcome;
      t.append(s);
      b.append(n, t);
      b.addEventListener("click", () => {
        stopReviewPlay();
        const at = R.idx;
        R.line = R.lines.find((x) => x.id === o.line) || R.line;
        R.idx = at;
        reviewStep(1);
      });
      btns.append(b);
    }
  }
  syncReviewPlay();
}

function reviewSound(p) {
  if (!p) return;
  if (p.capture) playCapture();
  else playClick();
  if (p.check) playCheck();
}

/** Move the review cursor; returns true while more plies remain. */
function reviewStep(delta) {
  const L = R.line;
  const n = R.idx + delta;
  if (n < 0 || n > L.plies.length) return false;
  R.idx = n;
  if (delta > 0) reviewSound(L.plies[n - 1]);
  paintReview();
  return n < L.plies.length;
}

function syncReviewPlay() {
  const b = document.getElementById("rv-play");
  if (!b) return;
  const on = !!R.timer;
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.querySelector(".rv-label").textContent = on ? "暫停" : "播放";
  b.querySelector(".rv-ico-play").style.display = on ? "none" : "";
  b.querySelector(".rv-ico-pause").style.display = on ? "" : "none";
}

function stopReviewPlay() {
  if (R.timer) window.clearInterval(R.timer);
  R.timer = 0;
  syncReviewPlay();
}

function toggleReviewPlay() {
  unlockAudio();
  if (R.timer) {
    stopReviewPlay();
    return;
  }
  if (R.idx >= R.line.plies.length) R.idx = 0;
  R.timer = window.setInterval(() => {
    if (!reviewStep(1)) stopReviewPlay();
  }, MOTION ? 900 : 1400);
  syncReviewPlay();
  if (!reviewStep(1)) stopReviewPlay();
}

async function openReview(lineId) {
  if (!REVIEW_FLAG || !S.puzzle) return;
  if (S.busy) {
    toast("黑方還在想，等這手走完再覆盤。");
    return;
  }
  unlockAudio();
  let data = null;
  try {
    data = await loadReview(S.meta);
  } catch {
    data = null;
  }
  const tree = { puzzle: S.puzzle, nodes: S.nodes };
  let lines = [];
  try {
    lines = buildLines(data, tree);
  } catch {
    lines = [];
  }
  const idx = shareNotes(lines);
  const mine = S.log.length ? playerLine(tree, S.log, idx, gameEndText()) : null;
  R.lines = mine ? [mine, ...lines] : lines;
  R.branches = buildBranches(data, lines);
  if (!R.lines.length) {
    toast("這盤的覆盤資料載入失敗，請稍後再試。");
    return;
  }
  if (S.status === "playing" && S.log.length && !S.assisted) {
    S.assisted = true;
    toast("對局中看解說，這局會記為「已用輔助」。");
  }
  S.selected = null;
  S.legal = [];
  S.hint = null;
  R.active = true;
  R.flipped = false;
  S.resultDismissed = true;
  document.getElementById("result").hidden = true;
  document.getElementById("review").hidden = false;
  renderReviewChips();
  const want = R.lines.find((x) => x.id === lineId) || R.lines[0];
  selectReviewLine(want.id, 0);
  syncChrome();
  board.scrollIntoView({ behavior: MOTION ? "auto" : "smooth", block: "start" });
}

function closeReview() {
  if (!R.active) return;
  stopReviewPlay();
  R.active = false;
  R.pos = null;
  R.last = null;
  R.arrows = [];
  FLIP = false;
  document.getElementById("review").hidden = true;
  document.getElementById("game").dataset.review = "0";
  paint();
}

function wireReview() {
  if (!REVIEW_FLAG) return;
  document.getElementById("review-open").hidden = false;
  document.getElementById("result-review-open").hidden = false;
  document.getElementById("review-open").addEventListener("click", () => openReview());
  document.getElementById("result-review-open").addEventListener("click", () => openReview("mine"));
  document.getElementById("rv-exit").addEventListener("click", closeReview);
  document.getElementById("rv-first").addEventListener("click", () => {
    stopReviewPlay();
    R.idx = 0;
    paintReview();
  });
  document.getElementById("rv-prev").addEventListener("click", () => {
    stopReviewPlay();
    reviewStep(-1);
  });
  document.getElementById("rv-next").addEventListener("click", () => {
    stopReviewPlay();
    unlockAudio();
    reviewStep(1);
  });
  document.getElementById("rv-play").addEventListener("click", toggleReviewPlay);
  document.getElementById("rv-flip").addEventListener("click", () => {
    R.flipped = !R.flipped;
    document.getElementById("rv-flip").setAttribute("aria-pressed", R.flipped ? "true" : "false");
    paintReview();
  });
  document.addEventListener("keydown", (event) => {
    if (!R.active) return;
    if (event.key === "ArrowRight") {
      stopReviewPlay();
      reviewStep(1);
    } else if (event.key === "ArrowLeft") {
      stopReviewPlay();
      reviewStep(-1);
    }
  });
}

async function main() {
  wire();
  wireReview();
  for (const card of document.querySelectorAll("[data-puzzle]")) {
    card.addEventListener("click", async () => {
      unlockAudio();
      const ok = await selectPuzzle(card.dataset.puzzle);
      if (ok) document.querySelector(".board-wrap").scrollIntoView({ behavior: MOTION ? "auto" : "smooth", block: "center" });
    });
  }
  for (const card of document.querySelectorAll(".card.locked")) {
    card.addEventListener("click", () => toast("《" + card.querySelector("h3").textContent + "》還在打譜中，即將開放！"));
  }
  const profile = readProfile();
  S.nickname = profile.nickname || "";
  S.region = profile.region || DEFAULT_REGION;
  S.muted = profile.muted;
  setMuted(S.muted);
  S.clockOn = true;
  const ok = await selectPuzzle(slugFromSearch(location.search), { initial: true });
  if (!ok) return;
  if (!profile.nickname) {
    S.clockOn = false;
    S.startedAt = 0;
    document.getElementById("timer").textContent = "00:00";
    openNick();
  }
  paint();
  window.setInterval(() => {
    if (!S.clockOn) return;
    document.getElementById("timer").textContent = formatMs(Date.now() - S.startedAt);
  }, 250);
}

main();
