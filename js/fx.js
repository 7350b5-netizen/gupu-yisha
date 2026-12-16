/**
 * V5.11 將軍／絕殺 visual effects (light, GPU-friendly: transform + opacity only).
 *  - showCheckFx: small semi-transparent 朱砂印章「將」 stamping in near the checked king, a red ripple on the king's square,
 *    a brief glow on the checking piece(s). ≤0.6 s, auto-removed, pointer-events:none.
 *  - showMateFx: bigger centred gold-edged 「絕殺」 seal with a soft golden burst, ~1.2 s, then fades.
 *  - prefers-reduced-motion: a simple fade highlight instead of motion.
 * Detection uses the existing rules engine (Position.isCheck / findKing); checker pieces are found by the same attack test.
 */
const CHECK_MS = 600;
const MATE_MS = 1200;
const VB_W = 424;
const VB_H = 492;
const CELL = 48;
const LEFT = 41;
const TOP = 41;
const timers = new WeakMap();
const reduce = () => { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

function parseSq(sq) { return { x: sq.charCodeAt(0) - 97, y: Number(sq[1]) }; }
function pt(sq, flip) {
  const p = parseSq(sq);
  const x = LEFT + (flip ? 8 - p.x : p.x) * CELL;
  const y = TOP + (flip ? p.y : 9 - p.y) * CELL;
  return { x, y, px: (x / VB_W) * 100, py: (y / VB_H) * 100 };
}
const isRed = (p) => p >= "A" && p <= "Z";

/** Exact: temporarily lift each opposing piece; if the king is no longer in check, that piece was checking. */
export function findCheckers(pos) {
  if (!pos || !pos.isCheck()) return [];
  const side = pos.side;
  const bySide = side === "w" ? "b" : "w";
  const king = pos.findKing(side);
  if (!king) return [];
  const out = [];
  const board = pos.board;
  for (let y = 0; y < 10; y++) for (let x = 0; x < 9; x++) {
    const p = board[y][x];
    if (!p || (isRed(p) ? "w" : "b") !== bySide) continue;
    if (p === "b" || p === "B" || p === "a" || p === "A") continue; // elephants/advisors never attack the enemy king
    board[y][x] = null;
    pos._check = null; pos._legal = null;
    const still = pos.inCheck(side);
    board[y][x] = p;
    pos._check = null; pos._legal = null;
    if (!still) out.push(String.fromCharCode(97 + x) + y);
  }
  if (!out.length) {
    const fk = pos.findKing(bySide);
    if (fk) out.push(String.fromCharCode(97 + fk.x) + fk.y);
  }
  return out;
}

function layer(wrap) {
  let l = wrap.querySelector(":scope > .fx-layer");
  if (!l) {
    l = document.createElement("div");
    l.className = "fx-layer";
    l.setAttribute("aria-hidden", "true");
    wrap.append(l);
  }
  return l;
}
function clearFx(wrap, kinds) {
  const l = wrap && wrap.querySelector(":scope > .fx-layer");
  if (!l) return;
  for (const n of [...l.children]) if (!kinds || kinds.includes(n.dataset.fx)) n.remove();
}
export function clearAllFx(wrap) { clearFx(wrap); }

function place(node, p) { node.style.left = p.px + "%"; node.style.top = p.py + "%"; }
function mk(cls, fx) { const d = document.createElement("div"); d.className = cls; d.dataset.fx = fx; return d; }

/** pos: position AFTER the checking move. flip: review flip. movedTo: destination square of the move (preferred glow when it checks). */
export function showCheckFx(pos, { wrap = document.querySelector(".board-wrap"), flip = false, movedTo = "" } = {}) {
  try {
    if (!wrap || !pos || !pos.isCheck()) return false;
    const king = pos.findKing(pos.side);
    if (!king) return false;
    const kingSq = String.fromCharCode(97 + king.x) + king.y;
    const checkers = findCheckers(pos);
    clearFx(wrap, ["check"]);
    const l = layer(wrap);
    const rm = reduce();
    const kp = pt(kingSq, flip);
    const ripple = mk("fx-ripple" + (rm ? " fx-rm" : ""), "check");
    place(ripple, kp);
    l.append(ripple);
    // V5.11b: brief thin cinnabar streak from the checking piece to the checked king (shows WHAT is checking). Skipped for reduced motion.
    if (!rm) {
      for (const c of checkers.slice(0, 2)) {
        const cp = pt(c, flip);
        const dx = kp.x - cp.x, dy = kp.y - cp.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const ux = dx / len, uy = dy / len;
        const trim = CELL * 0.42; // stop short of both piece centres
        const L = Math.max(0, len - 2 * trim);
        const streak = mk("fx-streak", "check");
        streak.style.left = ((cp.x + ux * trim) / VB_W) * 100 + "%";
        streak.style.top = ((cp.y + uy * trim) / VB_H) * 100 + "%";
        streak.style.width = (L / VB_W) * 100 + "%";
        streak.style.setProperty("--ang", (Math.atan2(dy, dx) * 180 / Math.PI).toFixed(2) + "deg");
        l.append(streak);
      }
    }
    const glowSq = checkers.includes(movedTo) ? movedTo : checkers[0];
    if (glowSq) {
      const g = mk("fx-glow" + (rm ? " fx-rm" : ""), "check");
      place(g, pt(glowSq, flip));
      l.append(g);
    }
    // Seal near the king, toward the board centre, offset diagonally by ~1.15 squares so the king stays readable.
    const kx = parseSq(kingSq).x, ky = parseSq(kingSq).y;
    const dx = kx <= 4 ? 1 : -1, dy = ky <= 4 ? 1 : -1;
    const sx = Math.max(0, Math.min(8, kx + dx * 1.15));
    const sy = Math.max(0, Math.min(9, ky + dy * 1.1));
    const seal = mk("fx-seal" + (rm ? " fx-rm" : ""), "check");
    seal.setAttribute("data-testid", "fx-check");
    const ch = document.createElement("span");
    ch.textContent = "將";
    seal.append(ch);
    const sp = { px: ((LEFT + (flip ? 8 - sx : sx) * CELL) / VB_W) * 100, py: ((TOP + (flip ? sy : 9 - sy) * CELL) / VB_H) * 100 };
    place(seal, sp);
    l.append(seal);
    const prev = timers.get(wrap);
    if (prev && prev.check) clearTimeout(prev.check);
    const t = prev || {};
    t.check = setTimeout(() => clearFx(wrap, ["check"]), CHECK_MS + 190); // 0.1 s delay + 0.58 s
    timers.set(wrap, t);
    return true;
  } catch {
    return false;
  }
}

/** 絕殺 / a checkmate win. Centred on the board; pointer-events:none so nothing under it is blocked. */
export function showMateFx({ wrap = document.querySelector(".board-wrap") } = {}) {
  try {
    if (!wrap) return false;
    clearFx(wrap, ["mate", "check"]);
    const l = layer(wrap);
    const rm = reduce();
    const burst = mk("fx-burst" + (rm ? " fx-rm" : ""), "mate");
    const seal = mk("fx-mate" + (rm ? " fx-rm" : ""), "mate");
    seal.setAttribute("data-testid", "fx-mate");
    const ch = document.createElement("span");
    ch.textContent = "絕殺";
    seal.append(ch);
    l.append(burst, seal);
    const prev = timers.get(wrap) || {};
    if (prev.mate) clearTimeout(prev.mate);
    prev.mate = setTimeout(() => clearFx(wrap, ["mate"]), MATE_MS + 80);
    timers.set(wrap, prev);
    return true;
  } catch {
    return false;
  }
}

/** After a move that has been applied: show 絕殺 if the side to move is checkmated, else the check effect if in check. */
export function fxAfterMove(pos, opts = {}) {
  if (!pos) return;
  if (pos.isCheck() && pos.legalMoves().length === 0) { if (opts.mate !== false) showMateFx(opts); return; }
  if (pos.isCheck()) showCheckFx(pos, opts);
}
