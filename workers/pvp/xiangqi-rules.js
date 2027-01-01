// Auto-synced from js/xiangqi.js for authoritative server-side PvP validation.
export const START_FEN = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";

export const PUZZLE_FENS = {
  "qixing": "4rk3/3P5/4bP3/9/9/8P/9/1p2p2C1/3p1p3/4K1RR1 w - - 0 1",
  "qiuyin": "3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R w - - 0 1",
  "qianli": "4k4/9/3aP3b/p8/9/6n2/2P3p2/4R4/3p1p3/4K4 w - - 0 1",
  "yema": "2bak4/4a4/4b4/9/6NRR/2B6/1rP1P4/3pB4/4p4/3K5 w - - 0 1",
  "kaichuang": "1n1k1a3/R8/b2ab4/2R6/9/6C2/9/4C4/3pArn1c/4K4 w - - 0 1",
  "cema": "2bak1C2/3caP3/4b4/3N1Cn2/9/9/9/8n/4p4/5K3 w - - 0 1",
  "beishui": "3R4C/3P1P3/4kan2/9/C4PbN1/1n3N3/9/5p3/r3p4/3K5 w - - 0 1",
  "luohua": "3a1k3/R3a4/4b1P2/3R4C/9/4C1N2/r8/9/2r1p4/3K5 w - - 0 1",
  "mingxiu": "3r1k3/C5P2/b4a3/CR2R4/9/9/9/2n6/5pr2/4K4 w - - 0 1",
  "jianggong": "4ka3/4aN3/9/RC7/2b2Pb2/9/9/4pp3/3nr3r/5K3 w - - 0 1",
  "liqing": "4ka3/2R1aR3/3cb4/9/3N5/9/9/C3C4/3p1pnr1/4K4 w - - 0 1",
  "xiliu": "2Pak4/CR2a1P2/4b2R1/9/9/1C7/4c4/9/2nr1p3/1r1cK1B2 w - - 0 1",
  "zhanru": "2b1ka3/4a3c/4b4/6n2/7RN/9/9/3CCR3/2rp1p3/4KAr1c w - - 0 1",
  "jingzhong": "C4kbN1/R2Pa4/4ca3/4rNR2/6b2/6c2/9/4C4/4p3r/5K3 w - - 0 1",
  "qianhou": "3ak4/4a4/4b4/6N2/9/3rC4/4c4/4BR2C/1n1rA4/4KA3 w - - 0 1",
  "qunshu": "3k2b2/4P4/crR1b2Rc/9/9/9/9/1C3N1C1/4p1r2/2p2K3 w - - 0 1",
  "sanxian": "3k5/1PR1a4/2Nab3b/6C2/9/4n4/9/9/2cp5/1rc1K2R1 w - - 0 1",
  "sanqing": "3ak1P1P/4a4/9/9/4p3C/c3C1R2/9/5p3/2rp5/4K1R2 w - - 0 1",
  "sanqi": "2b1ka3/3Pa4/4b1c2/6RC1/3R2c2/8C/9/2n6/3p3r1/4K4 w - - 0 1",
  "pingma": "2b2a3/C3a4/3kb4/9/9/5RN2/9/1C7/r2r1p3/4K4 w - - 0 1",
  "qunhu": "2bk1a3/1R2a2N1/rCc1b4/9/9/9/9/4C2R1/3r1p3/4K4 w - - 0 1",
  "jingxing": "6b2/1N3k2C/5a3/3R5/9/R8/9/4c1n2/3p5/3AKAr1c w - - 0 1",
  "jinmen": "3ak4/R3a1P1R/b3b4/1C7/4c4/9/9/9/2r3r2/4K4 w - - 0 1",
  "weizhen": "2b2k3/1R2a1P2/3a5/4p1N2/6b2/9/3nP4/4C1C2/3rAp3/c1nAK4 w - - 0 1",
  "menghu": "2bakcb2/4a4/9/2N6/1C7/3R5/4R4/4K4/5r3/2n2r3 w - - 0 1",
  "fengshan": "1Nba1k1n1/7P1/9/1P2R1n2/5rb2/9/9/C3R4/3p1r3/c3K4 w - - 0 1",
  "fangmi": "3ack3/1NR1a1P2/3n2R2/9/2C6/9/9/9/1r2p2r1/3K5 w - - 0 1",
  "xueye": "1c2kar2/3Pa4/N3b4/4C2R1/2b1CR3/9/9/9/5p3/2rnK4 w - - 0 1",
  "zhizao": "3k5/4R4/4b3R/2r1p4/9/7C1/9/9/5pr2/4K4 w - - 0 1",
  "tuixian": "C3ka3/4aP1r1/nR2c4/p8/6b2/9/9/2C6/3p1p3/c1rAK4 w - - 0 1",
  "yuanfei": "4k3C/5N1rC/5c3/4p4/4N4/9/9/6n2/2r2p3/3RK4 w - - 0 1",
  "diyang": "1rbckaP2/3PaP1r1/1P2b4/1R7/Nn7/CRBp1n3/4C4/9/4p1p2/1c3K3 w - - 0 1",
  "chumu": "C3ka1r1/3Ra4/9/5NR2/9/9/9/9/r2p1pc2/4K4 w - - 0 1",
  "xingrong": "2b1ka3/3Ra4/1c2b3c/N8/R8/6B2/4C1r2/C8/4Ap1n1/3AK4 w - - 0 1",
  "zaobi": "3a1k3/2R1a4/3cb1n2/1C2N4/2b1C3R/9/9/9/r1r2p3/4K4 w - - 0 1",
  "minmian": "4ka3/3RaP1n1/6R2/9/4P4/6C2/9/9/2rrp4/c4K3 w - - 0 1",
  "pima": "3k1a1R1/9/2cab4/2n1R4/2b6/4P4/3N5/3CB4/1r1p4r/4K4 w - - 0 1",
  "yanche": "2bk1a3/9/3a5/7N1/9/9/C7C/1p7/1np2p1r1/4K4 w - - 0 1",
  "lushuai": "3aka2R/1R7/c1P2P3/2P1rr3/2N5C/7C1/9/3p5/4p4/1p1K5 w - - 0 1",
  "paoda": "1r1k1CR2/1P3P3/6P2/c8/9/9/4P4/6p2/3p1r3/4K4 w - - 0 1",
  "xiaozhengdong": "4ck3/3PP4/b4r3/8C/8C/7R1/6P1R/3p5/4p4/3K5 w - - 0 1",
  "dazhengxi": "4ck3/2P1P4/5r3/6C2/6C2/6R1R/9/p2p5/4p4/3K2B2 w - - 0 1",
  "hongmen": "9/4R4/3k5/3r2P2/9/7C1/7C1/c1p1p4/3Npp1R1/3K5 w - - 0 1",
  "huoshao": "3k5/4R4/4b3C/9/1P4RCc/6B2/9/4p4/3pp2p1/5K3 w - - 0 1"
};

export const VALID_THEMES = [
  "classic", "starwars", "ink", "park", "macaron", "kyoto", "parchment", "garden", "tile"
];

export const VALID_TURN_SECONDS = [30, 60, 120];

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

