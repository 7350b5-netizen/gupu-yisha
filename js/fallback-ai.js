/**
 * Client-side alpha-beta fallback. Depth 3 always, depth 4 when the budget allows.
 * Move ordering is MVV-LVA. Mate and 困斃 are terminal losses for the side to move.
 */
import { Position } from "./xiangqi.js";

const MAT = { K: 20000, R: 900, C: 450, N: 400, B: 180, A: 180, P: 100 };
const MATE = 30000;
const STALE = 25000;

function material(piece) {
  return MAT[piece.toUpperCase()] || 0;
}

function pst(piece, x, y) {
  const red = piece === piece.toUpperCase();
  const py = red ? y : 9 - y;
  const kind = piece.toUpperCase();
  let s = 0;
  if (kind === "P") {
    s += py * 6;
    if (py >= 5) s += 28;
    if (x >= 3 && x <= 5) s += 8;
  } else if (kind === "R") {
    s += 6 + (py >= 4 ? 8 : 0);
    if (x >= 2 && x <= 6) s += 4;
  } else if (kind === "C") {
    if (x > 0 && x < 8) s += 4;
    if (py >= 3 && py <= 7) s += 6;
  } else if (kind === "N") {
    if (x >= 2 && x <= 6) s += 10;
    if (py >= 2 && py <= 7) s += 8;
  } else if (kind === "K") {
    if (x === 4) s += 8;
    if (py <= 2) s += 4;
  } else if (kind === "A" || kind === "B") {
    if (py <= 4) s += 4;
  }
  return s;
}

function evaluate(pos) {
  let score = 0;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const p = pos.board[y][x];
      if (!p) continue;
      const v = material(p) + pst(p, x, y);
      score += p === p.toUpperCase() ? v : -v;
    }
  }
  return pos.side === "w" ? score : -score;
}

function mvvLva(m) {
  if (!m.captured) return 0;
  return material(m.captured) * 10 - material(m.piece);
}

function order(moves) {
  return moves.slice().sort((a, b) => mvvLva(b) - mvvLva(a));
}

function negamax(pos, depth, alpha, beta, ply, ctrl) {
  ctrl.nodes += 1;
  if (ctrl.nodes > ctrl.limit) {
    ctrl.abort = true;
    return 0;
  }
  const moves = pos.legalMoves();
  if (!moves.length) {
    if (pos.inCheck()) return -MATE + ply;
    return -STALE + ply;
  }
  const extend = depth === 0 && pos.inCheck();
  if (depth <= 0 && !extend) return evaluate(pos);
  let best = -Infinity;
  for (const m of order(moves)) {
    pos.make(m.uci);
    const score = -negamax(pos, depth - 1, -beta, -alpha, ply + 1, ctrl);
    pos.unmake();
    if (ctrl.abort) return 0;
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }
  return best;
}

/**
 * @param {Position|string} position
 * @param {{maxDepth?:number, minDepth?:number, budgetMs?:number, nodeLimit?:number}} [opts]
 * @returns {{uci:string, cn:string, score:number, depth:number}|null}
 */
export function chooseMove(position, opts = {}) {
  const pos = typeof position === "string" ? new Position(position) : position;
  const maxDepth = opts.maxDepth ?? 4;
  const minDepth = Math.min(opts.minDepth ?? 3, maxDepth);
  const budgetMs = opts.budgetMs ?? 160;
  const rootMoves = pos.legalMoves();
  if (!rootMoves.length) return null;

  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  let committed = null;

  for (let d = 1; d <= maxDepth; d++) {
    const ctrl = { nodes: 0, limit: opts.nodeLimit ?? 50000, abort: false };
    let best = null;
    let bestScore = -Infinity;
    const ordered = order(rootMoves);
    if (committed) {
      const i = ordered.findIndex((m) => m.uci === committed.uci);
      if (i > 0) ordered.unshift(ordered.splice(i, 1)[0]);
    }
    let alpha = -Infinity;
    const beta = Infinity;
    for (const m of ordered) {
      pos.make(m.uci);
      const score = -negamax(pos, d - 1, -beta, -alpha, 1, ctrl);
      pos.unmake();
      if (ctrl.abort) break;
      if (score > bestScore) {
        bestScore = score;
        best = m;
      }
      if (score > alpha) alpha = score;
    }
    if (ctrl.abort || !best) break;
    committed = { uci: best.uci, cn: pos.notation(best.uci), score: bestScore, depth: d };
    const elapsed = now() - t0;
    if (d >= minDepth && elapsed > budgetMs * 0.5) break;
    if (elapsed > budgetMs) break;
  }

  if (!committed) {
    const m = order(rootMoves)[0];
    return { uci: m.uci, cn: pos.notation(m.uci), score: 0, depth: 0 };
  }
  return committed;
}
