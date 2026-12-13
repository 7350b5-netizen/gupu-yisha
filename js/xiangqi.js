/**
 * Xiangqi rules engine (亞洲規則).
 * FEN uses w = 紅方、b = 黑方. Lookup keys are `<placement> w|b`.
 * 困斃 (stalemate) is a loss for the side that cannot move.
 * 將帥照面、蹩馬腿、塞象眼、炮架 are all enforced.
 */

const NUM = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** Carved-piece glyphs. Notation uses the classical written forms (車/馬/炮). */
export const GLYPH = {
  K: "帥",
  A: "仕",
  B: "相",
  N: "傌",
  R: "俥",
  C: "炮",
  P: "兵",
  k: "將",
  a: "士",
  b: "象",
  n: "馬",
  r: "車",
  c: "包",
  p: "卒",
};

const NOTE = {
  K: "帥",
  A: "仕",
  B: "相",
  N: "馬",
  R: "車",
  C: "炮",
  P: "兵",
  k: "將",
  a: "士",
  b: "象",
  n: "馬",
  r: "車",
  c: "包",
  p: "卒",
};

const ORTH = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAG = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const HORSE = [
  [1, 2],
  [-1, 2],
  [1, -2],
  [-1, -2],
  [2, 1],
  [-2, 1],
  [2, -1],
  [-2, -1],
];
const ELEPH = [
  [2, 2],
  [2, -2],
  [-2, 2],
  [-2, -2],
];

const FILES = "abcdefghi";

export function parseSq(sq) {
  return { x: sq.charCodeAt(0) - 97, y: sq.charCodeAt(1) - 48 };
}

export function sqName(x, y) {
  return FILES[x] + y;
}

export function parseUci(uci) {
  const fx = uci.charCodeAt(0) - 97;
  const fy = uci.charCodeAt(1) - 48;
  const tx = uci.charCodeAt(2) - 97;
  const ty = uci.charCodeAt(3) - 48;
  return { fx, fy, tx, ty, from: uci.slice(0, 2), to: uci.slice(2, 4), uci };
}

export function pieceColor(piece) {
  if (!piece) return null;
  return piece === piece.toUpperCase() ? "w" : "b";
}

function onBoard(x, y) {
  return x >= 0 && x < 9 && y >= 0 && y < 10;
}

function inPalace(x, y, side) {
  if (x < 3 || x > 5) return false;
  return side === "w" ? y >= 0 && y <= 2 : y >= 7 && y <= 9;
}

function parseBoard(placement) {
  const rows = placement.split("/");
  if (rows.length !== 10) throw new Error("FEN 必須有 10 橫列");
  const board = Array.from({ length: 10 }, () => Array(9).fill(null));
  for (let r = 0; r < 10; r++) {
    const y = 9 - r;
    let x = 0;
    for (const ch of rows[r]) {
      if (ch >= "1" && ch <= "9") {
        x += ch.charCodeAt(0) - 48;
      } else if ((ch >= "A" && ch <= "Z") || (ch >= "a" && ch <= "z")) {
        if (x > 8) throw new Error("FEN 超出棋盤：" + rows[r]);
        board[y][x++] = ch;
      } else {
        throw new Error("FEN 無法辨識的字元：" + ch);
      }
    }
    if (x !== 9) throw new Error("FEN 橫列寬度不對：" + rows[r]);
  }
  return board;
}

export class Position {
  constructor(fen) {
    const parts = String(fen).trim().split(/\s+/);
    this.board = parseBoard(parts[0]);
    if (parts[1] !== "w" && parts[1] !== "b") {
      throw new Error("FEN 缺少行棋方 w/b");
    }
    this.side = parts[1];
    this._hist = [];
    this._legal = null;
    this._check = null;
  }

  clone() {
    return new Position(this.fen());
  }

  placement() {
    const rows = [];
    for (let y = 9; y >= 0; y--) {
      let s = "";
      let empty = 0;
      for (let x = 0; x < 9; x++) {
        const p = this.board[y][x];
        if (!p) empty++;
        else {
          if (empty) {
            s += empty;
            empty = 0;
          }
          s += p;
        }
      }
      if (empty) s += empty;
      rows.push(s);
    }
    return rows.join("/");
  }

  /** History-free key: `<piece-placement> w|b`. */
  key() {
    return this.placement() + " " + this.side;
  }

  fen() {
    return this.placement() + " " + this.side + " - - 0 1";
  }

  pieceAt(x, y) {
    if (!onBoard(x, y)) return null;
    return this.board[y][x];
  }

  pieceAtSq(sq) {
    const { x, y } = parseSq(sq);
    return this.pieceAt(x, y);
  }

  findKing(side) {
    const want = side === "w" ? "K" : "k";
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        if (this.board[y][x] === want) return { x, y };
      }
    }
    return null;
  }

  /** 將帥照面 */
  kingsFace() {
    const red = this.findKing("w");
    const black = this.findKing("b");
    if (!red || !black || red.x !== black.x) return false;
    const y1 = Math.min(red.y, black.y) + 1;
    const y2 = Math.max(red.y, black.y);
    for (let y = y1; y < y2; y++) {
      if (this.board[y][red.x]) return false;
    }
    return true;
  }

  isSquareAttacked(x, y, bySide) {
    const rook = bySide === "w" ? "R" : "r";
    const cannon = bySide === "w" ? "C" : "c";
    const horse = bySide === "w" ? "N" : "n";
    const elephant = bySide === "w" ? "B" : "b";
    const advisor = bySide === "w" ? "A" : "a";
    const king = bySide === "w" ? "K" : "k";
    const pawn = bySide === "w" ? "P" : "p";

    for (const [dx, dy] of ORTH) {
      let cx = x + dx;
      let cy = y + dy;
      let screened = false;
      while (onBoard(cx, cy)) {
        const p = this.board[cy][cx];
        if (!screened) {
          if (!p) {
            cx += dx;
            cy += dy;
            continue;
          }
          if (p === rook) return true;
          screened = true;
        } else if (p) {
          if (p === cannon) return true;
          break;
        }
        cx += dx;
        cy += dy;
      }
    }

    for (const [ox, oy] of HORSE) {
      const hx = x + ox;
      const hy = y + oy;
      if (!onBoard(hx, hy) || this.board[hy][hx] !== horse) continue;
      const lx = hx + (Math.abs(ox) === 2 ? -Math.sign(ox) : 0);
      const ly = hy + (Math.abs(oy) === 2 ? -Math.sign(oy) : 0);
      if (!this.board[ly][lx]) return true;
    }

    for (const [dx, dy] of ELEPH) {
      const ex = x + dx;
      const ey = y + dy;
      if (!onBoard(ex, ey) || this.board[ey][ex] !== elephant) continue;
      if (bySide === "w" && (ey > 4 || y > 4)) continue;
      if (bySide === "b" && (ey < 5 || y < 5)) continue;
      const mx = x + Math.sign(dx);
      const my = y + Math.sign(dy);
      if (!this.board[my][mx]) return true;
    }

    for (const [dx, dy] of DIAG) {
      const ax = x + dx;
      const ay = y + dy;
      if (!onBoard(ax, ay) || this.board[ay][ax] !== advisor) continue;
      if (inPalace(ax, ay, bySide) && inPalace(x, y, bySide)) return true;
    }

    for (const [dx, dy] of ORTH) {
      const kx = x + dx;
      const ky = y + dy;
      if (!onBoard(kx, ky) || this.board[ky][kx] !== king) continue;
      if (inPalace(kx, ky, bySide) && inPalace(x, y, bySide)) return true;
    }

    if (bySide === "w") {
      if (onBoard(x, y - 1) && this.board[y - 1][x] === pawn) return true;
      if (y >= 5 && onBoard(x - 1, y) && this.board[y][x - 1] === pawn) return true;
      if (y >= 5 && onBoard(x + 1, y) && this.board[y][x + 1] === pawn) return true;
    } else {
      if (onBoard(x, y + 1) && this.board[y + 1][x] === pawn) return true;
      if (y <= 4 && onBoard(x - 1, y) && this.board[y][x - 1] === pawn) return true;
      if (y <= 4 && onBoard(x + 1, y) && this.board[y][x + 1] === pawn) return true;
    }
    return false;
  }

  inCheck(side = this.side) {
    if (!this._check) this._check = {};
    if (this._check[side] != null) return this._check[side];
    const king = this.findKing(side);
    if (!king) {
      this._check[side] = false;
      return false;
    }
    const attacked =
      this.kingsFace() || this.isSquareAttacked(king.x, king.y, side === "w" ? "b" : "w");
    this._check[side] = attacked;
    return attacked;
  }

  isCheck() {
    return this.inCheck(this.side);
  }

  _pseudo() {
    const moves = [];
    const side = this.side;
    const push = (fx, fy, tx, ty) => {
      if (!onBoard(tx, ty)) return;
      const target = this.board[ty][tx];
      if (target && pieceColor(target) === side) return;
      const piece = this.board[fy][fx];
      moves.push({
        uci: sqName(fx, fy) + sqName(tx, ty),
        from: sqName(fx, fy),
        to: sqName(tx, ty),
        fx,
        fy,
        tx,
        ty,
        piece,
        captured: target || null,
      });
    };

    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 9; x++) {
        const piece = this.board[y][x];
        if (!piece || pieceColor(piece) !== side) continue;
        const kind = piece.toUpperCase();

        if (kind === "K") {
          for (const [dx, dy] of ORTH) {
            const tx = x + dx;
            const ty = y + dy;
            if (inPalace(tx, ty, side)) push(x, y, tx, ty);
          }
        } else if (kind === "A") {
          for (const [dx, dy] of DIAG) {
            const tx = x + dx;
            const ty = y + dy;
            if (inPalace(x, y, side) && inPalace(tx, ty, side)) push(x, y, tx, ty);
          }
        } else if (kind === "B") {
          for (const [dx, dy] of ELEPH) {
            const tx = x + dx;
            const ty = y + dy;
            if (!onBoard(tx, ty)) continue;
            if (side === "w" && (y > 4 || ty > 4)) continue;
            if (side === "b" && (y < 5 || ty < 5)) continue;
            const mx = x + Math.sign(dx);
            const my = y + Math.sign(dy);
            if (this.board[my][mx]) continue;
            push(x, y, tx, ty);
          }
        } else if (kind === "N") {
          for (const [dx, dy] of HORSE) {
            const tx = x + dx;
            const ty = y + dy;
            if (!onBoard(tx, ty)) continue;
            const lx = x + (Math.abs(dx) === 2 ? Math.sign(dx) : 0);
            const ly = y + (Math.abs(dy) === 2 ? Math.sign(dy) : 0);
            if (this.board[ly][lx]) continue;
            push(x, y, tx, ty);
          }
        } else if (kind === "R") {
          for (const [dx, dy] of ORTH) {
            let cx = x + dx;
            let cy = y + dy;
            while (onBoard(cx, cy)) {
              const occ = this.board[cy][cx];
              if (!occ) push(x, y, cx, cy);
              else {
                if (pieceColor(occ) !== side) push(x, y, cx, cy);
                break;
              }
              cx += dx;
              cy += dy;
            }
          }
        } else if (kind === "C") {
          for (const [dx, dy] of ORTH) {
            let cx = x + dx;
            let cy = y + dy;
            while (onBoard(cx, cy) && !this.board[cy][cx]) {
              push(x, y, cx, cy);
              cx += dx;
              cy += dy;
            }
            if (!onBoard(cx, cy)) continue;
            cx += dx;
            cy += dy;
            while (onBoard(cx, cy) && !this.board[cy][cx]) {
              cx += dx;
              cy += dy;
            }
            if (!onBoard(cx, cy)) continue;
            if (pieceColor(this.board[cy][cx]) !== side) push(x, y, cx, cy);
          }
        } else if (kind === "P") {
          if (side === "w") {
            push(x, y, x, y + 1);
            if (y >= 5) {
              push(x, y, x - 1, y);
              push(x, y, x + 1, y);
            }
          } else {
            push(x, y, x, y - 1);
            if (y <= 4) {
              push(x, y, x - 1, y);
              push(x, y, x + 1, y);
            }
          }
        }
      }
    }
    return moves;
  }

  _apply(m) {
    this._legal = null;
    this._check = null;
    const cap = this.board[m.ty][m.tx];
    this._hist.push({ fx: m.fx, fy: m.fy, tx: m.tx, ty: m.ty, cap, side: this.side });
    this.board[m.ty][m.tx] = this.board[m.fy][m.fx];
    this.board[m.fy][m.fx] = null;
    this.side = this.side === "w" ? "b" : "w";
  }

  _undo() {
    this._legal = null;
    this._check = null;
    const h = this._hist.pop();
    this.board[h.fy][h.fx] = this.board[h.ty][h.tx];
    this.board[h.ty][h.tx] = h.cap;
    this.side = h.side;
  }

  make(uci) {
    const parsed = typeof uci === "string" ? parseUci(uci) : uci;
    const piece = this.board[parsed.fy][parsed.fx];
    if (!piece) throw new Error("起點沒有棋子：" + (parsed.uci || uci));
    this._apply(parsed);
  }

  unmake() {
    if (!this._hist.length) throw new Error("沒有可還原的著法");
    this._undo();
  }

  legalMoves() {
    if (!this._legal) {
      const me = this.side;
      const out = [];
      for (const m of this._pseudo()) {
        this._apply(m);
        const illegal = this.inCheck(me);
        this._undo();
        if (!illegal) out.push(m);
      }
      this._legal = out;
    }
    return this._legal.slice();
  }

  isCheckmate() {
    return this.legalMoves().length === 0 && this.isCheck();
  }

  /** 困斃：無子可走且未被將軍，行棋方負。 */
  isStalemate() {
    return this.legalMoves().length === 0 && !this.isCheck();
  }

  /**
   * @returns {{end:'red_win'|'black_win', reason:'checkmate'|'stalemate'}|null}
   */
  outcome() {
    if (this.legalMoves().length) return null;
    const end = this.side === "w" ? "black_win" : "red_win";
    return { end, reason: this.isCheck() ? "checkmate" : "stalemate" };
  }

  /** Traditional written notation (車馬炮), matching classical 古譜 style. */
  notation(uci) {
    const { fx, fy, tx, ty } = parseUci(uci);
    const piece = this.board[fy][fx];
    if (!piece) return uci;
    const red = piece === piece.toUpperCase();
    const name = NOTE[piece];
    const fileOf = (x) => (red ? 9 - x : x + 1);
    const ys = [];
    for (let y = 0; y < 10; y++) {
      if (this.board[y][fx] === piece) ys.push(y);
    }
    let prefix = "";
    if (ys.length >= 2) {
      ys.sort((a, b) => (red ? b - a : a - b));
      const idx = ys.indexOf(fy);
      const labels = ys.length === 2 ? ["前", "後"] : ["前", "中", "後", "四", "五"];
      prefix = labels[idx] || "前";
    }
    const dy = ty - fy;
    let action;
    if (dy === 0) action = "平" + NUM[fileOf(tx)];
    else {
      const forward = red ? dy > 0 : dy < 0;
      const verb = forward ? "進" : "退";
      const kind = piece.toUpperCase();
      const n = kind === "N" || kind === "B" || kind === "A" ? fileOf(tx) : Math.abs(dy);
      action = verb + NUM[n];
    }
    if (prefix) return prefix + name + action;
    return name + NUM[fileOf(fx)] + action;
  }

  dump() {
    const lines = [];
    for (let y = 9; y >= 0; y--) {
      let s = y + " ";
      for (let x = 0; x < 9; x++) s += this.board[y][x] || "·";
      lines.push(s);
    }
    lines.push("  abcdefghi " + this.side);
    return lines.join("\n");
  }
}

/** True when `toSq` is on the orthogonal ray and on/past the first blocking piece. */
export function isBeyondBlocker(pos, fromSq, toSq) {
  const A = parseSq(fromSq);
  const C = parseSq(toSq);
  const dx = Math.sign(C.x - A.x);
  const dy = Math.sign(C.y - A.y);
  if (dx !== 0 && dy !== 0) return false;
  if (dx === 0 && dy === 0) return false;
  const steps = Math.max(Math.abs(C.x - A.x), Math.abs(C.y - A.y));
  let x = A.x + dx;
  let y = A.y + dy;
  let dist = 1;
  while (onBoard(x, y)) {
    if (pos.pieceAt(x, y)) return steps >= dist;
    x += dx;
    y += dy;
    dist += 1;
  }
  return false;
}

export function sameDirection(fromSq, destA, destB) {
  const A = parseSq(fromSq);
  const B = parseSq(destA);
  const C = parseSq(destB);
  return Math.sign(B.x - A.x) === Math.sign(C.x - A.x) && Math.sign(B.y - A.y) === Math.sign(C.y - A.y);
}

export function positionKey(fen) {
  return new Position(fen).key();
}
