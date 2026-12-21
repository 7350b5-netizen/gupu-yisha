/**
 * V5.5 覆盤／看解說 — pure logic (no DOM), shared by every puzzle.
 *
 * Two layers of commentary:
 *  - Layer 1: hand-written lines + notes in data/<slug>_review.json (built and verified offline against
 *    the FEN, the move generator and the engine — see 技術文件 第 12 節). Only 《七星聚會》 has one for now.
 *  - Layer 2: when a ply has no Layer-1 note, a short comment is generated from engine data only
 *    (the precomputed engine tree or the per-ply engine fields of a Layer-1 line). Positions with no
 *    engine data say so instead of guessing.
 */
import { Position } from "./xiangqi.js";

export const TAG = {
  only: "唯一活路",
  onlyReply: "唯一應著",
  good: "好棋",
  inacc: "欠精確",
  blunder: "敗著",
  lost: "已無解",
  hold: "守和",
  mate: "殺棋",
  reply: "引擎應著",
  off: "樹外",
};
/** Colour family of each tag (CSS: .rv-tag[data-tone]). */
export const TONE = {
  only: "good", onlyReply: "good", good: "good", hold: "good",
  inacc: "warn",
  blunder: "bad", lost: "bad", mate: "bad",
  reply: "plain", off: "plain",
};

const LOSE_CP = -150;

/** "cp 12" / "mate -7" → { kind, n } (null when missing). */
export function parseScore(s) {
  const m = /^(cp|mate)\s+(-?\d+)/.exec(String(s || ""));
  return m ? { kind: m[1], n: Number(m[2]) } : null;
}

/** Red-view score → does Red lose? */
export function redLoses(s) {
  const p = parseScore(s);
  if (!p) return false;
  return p.kind === "mate" ? p.n < 0 : p.n <= LOSE_CP;
}

/** Red-view engine score in plain words, e.g. 「均勢」「黑方 7 步內殺」. */
export function evalWords(s) {
  const p = parseScore(s);
  if (!p) return "";
  if (p.kind === "mate") {
    if (p.n < 0) return "黑方 " + -p.n + " 步內殺";
    if (p.n > 0) return "紅方 " + p.n + " 步內殺";
    return "";
  }
  if (Math.abs(p.n) <= 20) return "均勢";
  const who = p.n > 0 ? "紅方" : "黑方";
  const big = Math.abs(p.n) >= 150;
  return who + (big ? "優勢 " : "略優 ") + Math.abs(p.n);
}

export function evalLabel(s, depth) {
  const w = evalWords(s);
  if (!w) return "";
  return "引擎評估：" + w + (depth ? "（深度 " + depth + "）" : "");
}

/** Replay a uci list from a FEN; returns per-ply facts from the rules engine (never hand-entered). */
export function replay(startFen, moves) {
  const pos = new Position(startFen);
  const fens = [pos.fen()];
  const keys = [pos.key()];
  const facts = [];
  for (const uci of moves) {
    const legal = pos.legalMoves();
    if (!legal.some((m) => m.uci === uci)) {
      facts.push(null);
      break;
    }
    const cn = pos.notation(uci);
    const side = pos.side;
    const capture = !!pos.pieceAtSq(uci.slice(2, 4));
    pos.make(uci);
    const check = pos.isCheck();
    const replies = pos.legalMoves().length;
    facts.push({ uci, cn, side, capture, check, nLegal: legal.length, mate: replies === 0 && check, stalemate: replies === 0 && !check });
    fens.push(pos.fen());
    keys.push(pos.key());
  }
  return { fens, keys, facts };
}

function mateText(s) {
  const w = evalWords(s);
  return w && /步內殺/.test(w) ? w : "";
}

/** Layer 2: one short sentence from engine data only. */
export function autoComment(p) {
  if (!p) return "";
  if (p.mate) return p.side === "b" ? "黑方" + p.cn + "，絕殺，紅方無子可解。" : "紅方" + p.cn + "，將死黑方！";
  if (p.stalemate) return p.side === "b" ? "黑方" + p.cn + "之後紅方無子可走，困斃。" : "紅方" + p.cn + "之後黑方無子可走，困斃。";
  const flags = (p.check ? "將軍" : "") + (p.capture ? (p.check ? "、" : "") + "吃子" : "");
  const tail = flags ? "（" + flags + "）" : "";
  switch (p.tag) {
    case "off":
      return p.side === "w"
        ? "這一步不在預先算好的古譜樹裡，沒有引擎資料，不做評論。" + tail
        : "本地 AI 的應著，沒有引擎資料，不做評論。" + tail;
    case "only":
      return "這是唯一不輸的一手（" + p.nLegal + " 個合法著法裡只有這一步）。" + tail;
    case "onlyReply":
      return p.nLegal === 1 ? "黑方只有這一個合法著法。" + tail : "黑方唯一不輸的應著（" + p.nLegal + " 個合法著法裡只有這一步）。" + tail;
    case "hold":
      return "局面重複，和棋收場：守和成功！";
    case "blunder": {
      const mt = mateText(p.s);
      const fix = p.bestCn && p.bestCn !== p.cn ? "應走" + p.bestCn + "。" : "";
      if (p.side === "w") return "敗著！" + (mt ? "這手之後" + mt + "。" : "這手之後局面明顯落後。") + fix + tail;
      return "黑方失著！" + (mt ? "這手之後" + mt + "。" : "") + fix + tail;
    }
    case "lost": {
      const mt = mateText(p.s);
      return "大勢已去：" + (mt || "怎麼走都輸") + "。" + tail;
    }
    case "inacc": {
      const fix = p.bestCn ? "引擎認為" + p.bestCn + "更精確" + (p.bestS ? "（" + evalWords(p.bestS) + "）" : "") + "。" : "";
      return "不算錯著，只是不夠精確。" + fix + tail;
    }
    case "reply": {
      const mt = mateText(p.s);
      return "黑方依引擎最佳應著" + p.cn + "。" + (mt ? "照這樣下去" + mt + "。" : "") + tail;
    }
    default: {
      const ps = parseScore(p.s);
      if (ps && ps.kind === "mate" && ((ps.n > 0 && p.side === "w") || (ps.n < 0 && p.side === "b"))) {
        return "步步緊逼：" + evalWords(p.s) + "。" + tail;
      }
      const w = evalWords(p.s);
      return "好棋" + (w ? "，局勢" + (w === "均勢" ? "維持均勢" : "：" + w) : "") + "。" + tail;
    }
  }
}

/** Tag of a Red move from a tree node (Layer 2). */
export function tagFromTree(node, info) {
  const nonLosing = node.moves.filter((m) => m.end !== "black_win" && !redLoses(m.score));
  const loses = info.end === "black_win" || redLoses(info.score);
  if (!loses) {
    if (info.end === "draw") return { tag: "hold", nl: nonLosing.length };
    if (nonLosing.length === 1) return { tag: "only", nl: 1 };
    if (info.cls === "inaccuracy") return { tag: "inacc", nl: nonLosing.length };
    return { tag: "good", nl: nonLosing.length };
  }
  return { tag: nonLosing.length ? "blunder" : "lost", nl: nonLosing.length };
}

/**
 * Turn a review JSON (may be null) + the puzzle tree into runtime lines.
 * Each line: { id, title, short, kind, moves, keys, fens, plies:[{...facts, s, d, tag, note, bestCn}], endText }.
 */
export function buildLines(review, tree) {
  const start = tree.puzzle.startFen;
  const lines = [];
  const src = review && review.lines && review.lines.length ? review.lines : [holdingLineFromTree(tree)];
  for (const L of src) {
    const r = replay(start, L.moves);
    if (r.facts.some((f) => !f)) throw new Error("review line " + L.id + " has an illegal move");
    let prevInfo = null;
    const plies = r.facts.map((f, i) => {
      const d = (L.plies && L.plies[i]) || {};
      const before = new Position(r.fens[i]);
      const p = { ...f, s: d.s || "", d: d.d || 0, tag: d.tag || "", note: d.note || "", noteI18n: d.i18n || null, nl: d.nl, best: d.best || "" };
      if (d.n) p.nLegal = d.n;
      if (!p.tag && L.fromTree) {
        const t = treePly(tree, r.keys[i], f, prevInfo);
        prevInfo = t.info || null;
        delete t.info;
        Object.assign(p, t);
      }
      if (f.mate) p.tag = "mate";
      if (p.best && p.best !== p.uci && before.legalMoves().some((m) => m.uci === p.best)) {
        p.bestCn = before.notation(p.best);
        p.bestS = d.bs || p.bs || "";
      }
      return p;
    });
    lines.push({ id: L.id, title: L.title, short: L.short || L.title, kind: L.kind || "line", intro: L.intro || "", endText: L.end || "", i18n: L.i18n || null, moves: L.moves.slice(), keys: r.keys, fens: r.fens, plies });
  }
  return lines;
}

function treePly(tree, key, f, prevInfo) {
  const node = tree.nodes[key];
  if (f.side === "w") {
    const info = node && node.moves.find((m) => m.uci === f.uci);
    if (!info) return { tag: "off" };
    const t = tagFromTree(node, info);
    const out = { s: info.score, d: node.depth, tag: t.tag, nl: t.nl, info, nLegal: node.moves.length };
    if (node.best && node.best !== f.uci) {
      out.best = node.best;
      const bi = node.moves.find((m) => m.uci === node.best);
      out.bs = bi ? bi.score : "";
    }
    return out;
  }
  if (prevInfo && prevInfo.replyUci === f.uci) return { s: prevInfo.score, tag: "reply" };
  return { tag: "off" };
}

/** Engine holding line straight from the tree (Layer 2 only) for puzzles without a review file. */
export function holdingLineFromTree(tree) {
  const moves = [];
  for (const h of tree.puzzle.holdingLine || []) moves.push(h.uci, h.replyUci);
  if (tree.puzzle.goalType === "win") return { id: "hold", title: "引擎取勝主線", short: "取勝主線", kind: "main", moves, fromTree: true, intro: "引擎預先算好的取勝路線：每一步都附上引擎評估。" };
  return { id: "hold", title: "引擎守和主線", short: "守和主線", kind: "main", moves, fromTree: true, intro: "引擎預先算好的守和路線：每一步都附上引擎評估。" };
}

/** Index of every Layer-1 ply by "positionKey|uci" so the player's own game can reuse the notes. */
export function noteIndex(lines) {
  const idx = new Map();
  for (const L of lines) {
    L.plies.forEach((p, i) => {
      const k = L.keys[i] + "|" + p.uci;
      if (!idx.has(k) || (p.note && !idx.get(k).note)) idx.set(k, p);
    });
  }
  return idx;
}

/** Lines that share a position + move reuse the Layer-1 note written on any of them. */
export function shareNotes(lines) {
  const idx = noteIndex(lines);
  for (const L of lines) {
    L.plies.forEach((p, i) => {
      if (p.note) return;
      const hit = idx.get(L.keys[i] + "|" + p.uci);
      if (hit && hit.note) { p.note = hit.note; if (hit.noteI18n && !p.noteI18n) p.noteI18n = hit.noteI18n; }
    });
  }
  return idx;
}

/** The player's game (S.log) as a review line, annotated from the tree + Layer-1 notes. */
export function playerLine(tree, log, idx, endText) {
  const moves = log.map((e) => e.uci);
  const r = replay(tree.puzzle.startFen, moves);
  let lastInfo = null;
  let lastDepth = 0;
  const plies = [];
  r.facts.forEach((f, i) => {
    if (!f) return;
    const key = r.keys[i];
    const l1 = idx ? idx.get(key + "|" + f.uci) : null;
    const p = { ...f, s: "", d: 0, tag: "", note: l1 && l1.note ? l1.note : "", noteI18n: l1 && l1.noteI18n ? l1.noteI18n : null };
    if (f.side === "w") {
      const node = tree.nodes[key];
      const info = node && node.moves.find((m) => m.uci === f.uci);
      if (info) {
        const t = tagFromTree(node, info);
        Object.assign(p, { s: info.score, d: node.depth, tag: t.tag, nl: t.nl });
        if (node.best && node.best !== f.uci) {
          const before = new Position(r.fens[i]);
          p.bestCn = before.notation(node.best);
          const bi = node.moves.find((m) => m.uci === node.best);
          p.bestS = bi ? bi.score : "";
        }
        lastInfo = info;
        lastDepth = node.depth;
      } else if (l1 && l1.s) {
        Object.assign(p, { s: l1.s, d: l1.d, tag: l1.tag, nl: l1.nl, bestCn: l1.bestCn, bestS: l1.bestS });
        lastInfo = null;
      } else {
        p.tag = "off";
        lastInfo = null;
      }
    } else if (lastInfo && lastInfo.replyUci === f.uci) {
      Object.assign(p, { s: lastInfo.score, d: lastDepth, tag: f.mate ? "mate" : "reply" });
      lastInfo = null;
    } else if (l1 && l1.s) {
      Object.assign(p, { s: l1.s, d: l1.d, tag: l1.tag, nl: l1.nl });
    } else {
      p.tag = f.mate ? "mate" : "off";
    }
    if (f.mate) p.tag = "mate";
    plies.push(p);
  });
  return { id: "mine", title: "我的這局", short: "我的這局", kind: "mine", intro: "", endText: endText || "", moves: moves.slice(0, plies.length), keys: r.keys, fens: r.fens, plies };
}

/** Branch points: { key, title, options:[{ n, line, uci, cn, outcome, tone }] } keyed by position. */
export function buildBranches(review, lines) {
  const map = new Map();
  if (!review || !review.branches) return map;
  const byId = new Map(lines.map((L) => [L.id, L]));
  for (const b of review.branches) {
    const L = byId.get(b.line);
    if (!L) continue;
    const key = L.keys[b.ply];
    const pos = new Position(L.fens[b.ply]);
    const options = [];
    b.options.forEach((o, i) => {
      const OL = byId.get(o.line);
      if (!OL || OL.keys[b.ply] !== key) return;
      const uci = OL.moves[b.ply];
      options.push({ n: i + 1, line: o.line, uci, cn: pos.notation(uci), outcome: o.outcome || "", outcomeI18n: o.i18n || null, tone: o.tone || "plain" });
    });
    map.set(key, { key, ply: b.ply, title: b.title || "", titleI18n: b.i18n || null, options });
  }
  return map;
}

/** 「第 3 回合・紅」 */
export function plyLabel(i, side) {
  return "第 " + (Math.floor(i / 2) + 1) + " 回合・" + (side === "w" ? "紅" : "黑");
}

/** Every 象棋 notation token inside a sentence (used by the QA checks). */
export const NOTATION_RE = /(?:[前中後])?[帥仕相馬車炮兵將士象卒傌俥包](?:[一二三四五六七八九])?[進退平][一二三四五六七八九]/g;
