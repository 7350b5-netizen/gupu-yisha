import { dict as i18nDict, onLangChange as onI18nChange } from "./i18n.js?v=v5.23";
import { getPieceHref, hasPieceSet, initThemeUI, preloadThemeAssets, getTheme } from "./themes.js?v=v5.25";
import { dyd } from "./i18n-dyn.js?v=v5.23";
/**
 * V5.13：終局匿名紀錄＋江湖戰績榜＋我的戰績（js/duiyi-stats.js）。
 * V5.10 江湖對弈：從開局下一整盤（玩家執紅，黑方由瀏覽器內的引擎走）。
 * 三種難度用「搜尋深度＋從多個候選著法中挑」來調強弱；引擎載入失敗時改用內建 AI，遊戲不會卡住。
 * 對局結果只存在本機，不送到排行榜。棋盤畫法沿用 app.js（同一套木紋棋盤、棋子）。
 */
import { GLYPH, Position, parseSq, pieceColor, sqName } from "./xiangqi.js";
import { chooseMove } from "./fallback-ai.js";
import { ENGINE_STATE, engineAnalyse, lowDataConnection, preloadEngine } from "./engine.js?v=v5.13";
import { fxAfterMove, showCheckFx, showMateFx } from "./fx.js?v=v5.13";
import { isDiscoveredCheck, renderCallout } from "./callout.js?v=v5.16"; // V5.15 共用印章組件
import { isMuted, playCapture, playCheck, playClick, playLoss, playWin, setMuted, wireAudioUnlock } from "./sfx.js?v=v5.4";
import { DY, apiStats, copyText, detectSource, initPanels, onLevelChanged, randomId, readStats, recordFinish, submitGame, wireResultCard } from "./duiyi-stats.js?v=v5.23";

const CELL = 48;
const LEFT = 41;
const TOP = 41;
const BOTTOM = 60;
const RAD = 23;
const FRAME = 20; // V5: AI-generated rosewood frame (assets/v5/board-frame.svg) has a 20-unit lip
// V3 photographic cutout pieces: the disc photo is slightly top-down, so its carved face centre
// sits above the image centre (measured from the lacquered groove: 48.9% / 40.7%).
// V4 disc (assets/piece-wood-v4.svg, rendered by work/v4gen/gen.py): 256px canvas = 56 units,
// face radius 105px (23 units) centred at (128, 118), turned side wall 18px (4 units) below.
// V5 disc (assets/v5/piece-blank.svg, AI-generated boxwood blank cut out with its own baked
// top-left light + lower-right contact shadow). Master 784×789 px, disc 715 px wide, centred at
// (381.3, 380.1) px → rendered 47 units across.
// V5.2 matte disc (assets/v52/piece-matte.svg): Concept-3 style raw-sanded boxwood seen straight from
// above (true circle, only a thin matte edge at the bottom); master 772×784 px, disc 616 px wide,
// groove/face centre (360, 362) px. Thickness is conveyed by the soft lower-right shadow, not a tilt.
const PIECE_PX = 47 / 616;
const PIECE_W = 772 * PIECE_PX;
const PIECE_H = 784 * PIECE_PX;
const PIECE_OX = -360 * PIECE_PX;
const PIECE_OY = -362 * PIECE_PX;
const BODY_DY = (370 - 362) * PIECE_PX;
const FACE_SY = 1; // true top-down circle → no squash
const W = LEFT * 2 + 8 * CELL;
const H = TOP + 9 * CELL + BOTTOM;
const MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ANIM_MS = MOTION ? 0 : 180;
const PAUSE_MS = MOTION ? 0 : 400;
const SVGNS = "http://www.w3.org/2000/svg";

const board = document.getElementById("board");

function X(x) {
  return LEFT + (FLIP ? 8 - x : x) * CELL;
}
function Y(y) {
  return TOP + (FLIP ? y : 9 - y) * CELL;
}

function el(name, attrs = {}) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "text") node.textContent = String(v);
    else node.setAttribute(k, String(v));
  }
  return node;
}

let liftedSq = null;

/** One photographic turned-wood disc (blank cutout image) with crisp programmatic engraved glyph. */
function pieceNode(piece, extra) {
  const red = pieceColor(piece) === "w";
  // V5.23 pieceSet themes: the glyph is engraved in the per-piece artwork, so the SVG text overlay is hidden visually (kept in the DOM).
  const pieceArt = hasPieceSet() && (getPieceHref(red, piece) || "").includes("/pieces/");
  const g = el("g", { class: "piece " + (red ? "red" : "black") + (pieceArt ? " piece-art" : "") + (extra ? " " + extra : "") });
  // Top-left key light: wide feathered cast shadow + tight contact shadow, both falling bottom-right.
  // Top-left studio key light: velvety wide cast shadow + soft contact shadow, both falling bottom-right.
  // V5.1: the AI disc carries its own contact shadow; one extra wide, heavily feathered cast shadow
  // (top-left key light → falls lower-right) grounds the thick piece softly on the maple surface.
  g.append(el("ellipse", { cx: 6, cy: BODY_DY + 8.5, rx: RAD, ry: RAD - 2, class: "pshadow pshadow-cast51", filter: "url(#castShadow)" }));
  g.append(el("ellipse", { cx: 2, cy: BODY_DY + 3, rx: RAD - 1.5, ry: RAD - 2, class: "pshadow pshadow-contact52", filter: "url(#contactShadow)" }));
  const lift = el("g", { class: "lift" });
  const customHref = getPieceHref(red, piece);
  lift.append(el("image", customHref ? {
    href: customHref,
    x: -24.5,
    y: -24.5,
    width: 49.0,
    height: 49.0,
    class: "disc-img",
  } : {
    href: "./assets/v52/piece-matte.svg?v=v5.2", // one shared AI-generated matte boxwood blank; only the glyph colour differs
    x: PIECE_OX,
    y: PIECE_OY,
    width: PIECE_W,
    height: PIECE_H,
    class: "disc-img",
  }));
  const glyph = GLYPH[piece] || piece;
  const face = el("g", { class: "face", transform: FACE_SY === 1 ? null : "scale(1," + FACE_SY + ")" });
  face.append(el("text", { x: "-0.55", y: "0.25", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-sh", text: glyph }));
  face.append(el("text", { x: "0.5", y: "1.55", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph-hi", text: glyph }));
  face.append(el("text", { y: "0.9", "text-anchor": "middle", "dominant-baseline": "central", class: "glyph", text: glyph }));
  lift.append(face);
  g.append(lift);
  if (extra && extra.includes("selected")) lift.append(el("ellipse", { cy: BODY_DY, rx: RAD + 2.4, ry: RAD + 2.2, class: "selected-ring", filter: "url(#goldGlow)" }));
  return g;
}

function renderBoard() {
  const pos = R.active && R.pos ? R.pos : S.pos;
  board.setAttribute("viewBox", "0 0 " + W + " " + H);
  const defs = el("defs");
  const grad = (tag, attrs, stops) => {
    const g = el(tag, attrs);
    for (const [off, color, op] of stops) {
      g.append(el("stop", { offset: off, "stop-color": color, "stop-opacity": op == null ? 1 : op }));
    }
    return g;
  };
  defs.append(grad("radialGradient", { id: "lastGlow", cx: "50%", cy: "50%", r: "50%" }, [
    ["0%", "#ffd77a", 0.62], ["62%", "#f2b544", 0.3], ["100%", "#f2b544", 0],
  ]));
  const soft = el("filter", { id: "softShadow", x: "-50%", y: "-50%", width: "200%", height: "200%" });
  soft.append(el("feGaussianBlur", { stdDeviation: "1.9" }));
  const cast = el("filter", { id: "castShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  cast.append(el("feGaussianBlur", { stdDeviation: "4.2" }));
  const contact = el("filter", { id: "contactShadow", x: "-120%", y: "-120%", width: "340%", height: "340%" });
  contact.append(el("feGaussianBlur", { stdDeviation: "1.8" }));
  const glow = el("filter", { id: "goldGlow", x: "-50%", y: "-50%", width: "200%", height: "200%" });
  glow.append(el("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "2.2", result: "b" }));
  const gm = el("feMerge");
  gm.append(el("feMergeNode", { in: "b" }), el("feMergeNode", { in: "SourceGraphic" }));
  glow.append(gm);
  const marker = el("marker", {
    id: "arrowHead",
    markerWidth: "8",
    markerHeight: "8",
    refX: "6.5",
    refY: "3",
    orient: "auto",
  });
  marker.append(el("path", { d: "M0,0 L8,3 L0,6 Z", fill: "#c4372c" }));
  const recess = el("filter", { id: "recessShadow", x: "-10%", y: "-10%", width: "120%", height: "120%" });
  recess.append(el("feGaussianBlur", { stdDeviation: "5" }));
  const ambient = el("filter", { id: "recessAmbient", x: "-10%", y: "-10%", width: "120%", height: "120%" });
  ambient.append(el("feGaussianBlur", { stdDeviation: "2.6" }));
  const clip = el("clipPath", { id: "surfaceClip" });
  clip.append(el("rect", { x: FRAME, y: FRAME, width: W - 2 * FRAME, height: H - 2 * FRAME }));
  // (V3.1 created castShadow/contactShadow but never appended them, so piece shadows rendered unblurred.)
  defs.append(soft, cast, contact, glow, recess, ambient, clip, marker);

  const root = el("g");
  const F = FRAME;
  // V3: the sculpted walnut frame + honey huali surface is a real photo (assets/board-frame.svg,
  // 9-sliced so its inner lip sits exactly at FRAME). Only a faint inner-lip line is drawn here.
  // V4: the honey surface sits physically sunken inside the walnut frame — a deep soft shadow from the
  // top/left lip (light from the top-left) plus gentle ambient darkening along every inner edge.
  const iw = W - 2 * F;
  const ih = H - 2 * F;
  const ring = (ox, oy, inset) => "M" + (F - 40) + "," + (F - 40) + "h" + (iw + 80) + "v" + (ih + 80) + "h" + -(iw + 80) + "z" +
    "M" + (F + ox + inset) + "," + (F + oy + inset) + "v" + (ih - 2 * inset) + "h" + (iw - 2 * inset) + "v" + -(ih - 2 * inset) + "z";
  const sunk = el("g", { "clip-path": "url(#surfaceClip)", class: "recess" });
  // V5: the sunken recess and inner lip are painted into the AI-generated frame art itself.
  void sunk;

  // V5.5: the grid/stars/river are symmetric, so draw them unflipped (keeps 楚河 left, 漢界 right).
  const flipSave = FLIP;
  FLIP = false;
  // Inlaid grid: dark line + faint highlight for a carved-in feel.
  const gx0 = X(0);
  const gy0 = Y(9);
  root.append(el("rect", { x: gx0 - 4, y: gy0 - 4, width: 8 * CELL + 8, height: 9 * CELL + 8, class: "frame" }));
  const lines = [];
  for (let x = 0; x < 9; x++) {
    if (x === 0 || x === 8) lines.push([X(x), Y(0), X(x), Y(9)]);
    else {
      lines.push([X(x), Y(0), X(x), Y(4)]);
      lines.push([X(x), Y(5), X(x), Y(9)]);
    }
  }
  for (let y = 0; y < 10; y++) lines.push([X(0), Y(y), X(8), Y(y)]);
  lines.push([X(3), Y(0), X(5), Y(2)], [X(5), Y(0), X(3), Y(2)], [X(3), Y(9), X(5), Y(7)], [X(5), Y(9), X(3), Y(7)]);
  for (const [x1, y1, x2, y2] of lines) root.append(el("line", { x1: x1 + 0.7, y1: y1 + 0.7, x2: x2 + 0.7, y2: y2 + 0.7, class: "grid-hi" }));
  for (const [x1, y1, x2, y2] of lines) root.append(el("line", { x1, y1, x2, y2, class: "grid" }));

  const stars = [
    [1, 2], [7, 2], [1, 7], [7, 7],
    [0, 3], [2, 3], [4, 3], [6, 3], [8, 3],
    [0, 6], [2, 6], [4, 6], [6, 6], [8, 6],
  ];
  for (const [sx, sy] of stars) {
    for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (sx + dx < 0 || sx + dx > 8 || sy + dy < 0 || sy + dy > 9) continue;
      const cx = X(sx) + dx * 4;
      const cy = Y(sy) - dy * 4;
      root.append(el("path", { d: "M" + (cx + dx * 5) + "," + cy + " H" + cx + " V" + (cy - dy * 5), class: "star" }));
    }
  }

  const midY = (Y(5) + Y(4)) / 2;
  for (const [tx, word] of [[X(2.42), "楚河"], [X(6.58), "漢界"]]) {
    root.append(el("text", { x: tx, y: midY + 0.9, class: "river-hi", "text-anchor": "middle", "dominant-baseline": "central", text: word }));
    root.append(el("text", { x: tx, y: midY, class: "river", "text-anchor": "middle", "dominant-baseline": "central", text: word }));
  }
  root.append(el("text", {
    x: W / 2,
    y: H - F - 9,
    class: "legend",
    "text-anchor": "middle",
    "dominant-baseline": "central",
    text: "紅 帥仕相傌俥炮兵 · 黑 將士象馬車包卒",
  }));

  FLIP = flipSave;
  const lastMv = R.active ? R.last : S.last;
  if (lastMv) {
    for (const sq of [lastMv.from, lastMv.to]) {
      const p = parseSq(sq);
      root.append(el("circle", { cx: X(p.x), cy: Y(p.y), r: CELL * 0.5, class: "last", fill: "url(#lastGlow)" }));
    }
    const pf = parseSq(lastMv.from);
    root.append(el("circle", { cx: X(pf.x), cy: Y(pf.y), r: 7, class: "last-from" }));
  }

  const checkedSide = pos.isCheck() ? pos.side : null;
  let selectedNode = null;
  // Paint far rows first so a nearer (lower) disc overlaps the turned side wall of the one above it.
  for (let y = 9; y >= 0; y--) {
    for (let x = 0; x < 9; x++) {
      const piece = pos.pieceAt(x, y);
      if (!piece) continue;
      const sq = sqName(x, y);
      const sel = !R.active && sq === S.selected;
      const g = pieceNode(piece, sel ? (liftedSq === sq ? "selected settled" : "selected") : "");
      g.setAttribute("data-piece-sq", sq);
      g.style.transform = "translate(" + X(x) + "px, " + Y(y) + "px)";
      const kingHere = (piece === "K" && checkedSide === "w") || (piece === "k" && checkedSide === "b");
      if (kingHere) g.querySelector(".lift").append(el("ellipse", { cy: BODY_DY, rx: RAD + 4.5, ry: RAD + 4.2, class: "check-ring" }));
      if (sel) selectedNode = g;
      else root.append(g);
    }
  }
  liftedSq = S.selected || null;

  for (const m of R.active ? [] : S.legal) {
    const p = parseSq(m.to);
    if (m.captured) {
      root.append(el("ellipse", { cx: X(p.x), cy: Y(p.y) + BODY_DY, rx: RAD + 3, ry: RAD + 2.8, class: "capture-ring" }));
    } else {
      root.append(el("circle", { cx: X(p.x), cy: Y(p.y), r: 9, class: "dot-halo" }));
      root.append(el("circle", { cx: X(p.x), cy: Y(p.y), r: 5.2, class: "dot" }));
    }
  }
  // The lifted piece floats above neighbours and legal marks.
  if (selectedNode) root.append(selectedNode);

  if (S.hint && !R.active) {
    const a = parseSq(S.hint.from);
    const b = parseSq(S.hint.to);
    const x1 = X(a.x);
    const y1 = Y(a.y);
    const x2 = X(b.x);
    const y2 = Y(b.y);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const px = -uy;
    const py = ux;
    const shaft = 5;
    const head = 16;
    const hw = 11;
    const sx = x2 - ux * head;
    const sy = y2 - uy * head;
    const d = [
      "M", x1 + px * shaft, y1 + py * shaft,
      "L", sx + px * shaft, sy + py * shaft,
      "L", sx + px * hw, sy + py * hw,
      "L", x2, y2,
      "L", sx - px * hw, sy - py * hw,
      "L", sx - px * shaft, sy - py * shaft,
      "L", x1 - px * shaft, y1 - py * shaft,
      "Z",
    ].join(" ");
    const halo = [
      "M", x1 + px * (shaft + 2.2), y1 + py * (shaft + 2.2),
      "L", sx + px * (shaft + 2.2), sy + py * (shaft + 2.2),
      "L", sx + px * (hw + 2.2), sy + py * (hw + 2.2),
      "L", x2 + ux * 2, y2 + uy * 2,
      "L", sx - px * (hw + 2.2), sy - py * (hw + 2.2),
      "L", sx - px * (shaft + 2.2), sy - py * (shaft + 2.2),
      "L", x1 - px * (shaft + 2.2), y1 - py * (shaft + 2.2),
      "Z",
    ].join(" ");
    // V5.12: dashed ring on the from-square, solid ring on the to-square, under the arrow.
    root.append(el("circle", { cx: x1, cy: y1, r: RAD + 3, class: "dy-hint-from", "data-testid": "dy-hint-from" }));
    root.append(el("circle", { cx: x2, cy: y2, r: RAD + 3, class: "dy-hint-to", "data-testid": "dy-hint-to" }));
    const g = el("g", { class: "hint-arrow" });
    g.append(el("path", { d: halo, fill: "#fff8ee" }));
    g.append(el("path", { d, fill: "#c4372c", "data-testid": "hint-arrow" }));
    root.append(g);
  }

  if (R.active) drawReviewArrows(root);

  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      const sq = sqName(x, y);
      const piece = pos.pieceAt(x, y);
      const label = piece
        ? (pieceColor(piece) === "w" ? "紅" : "黑") + (GLYPH[piece] || piece)
        : "空位";
      root.append(el("circle", {
        cx: X(x),
        cy: Y(y),
        r: CELL * 0.46,
        class: "hit",
        "data-testid": "sq-" + sq,
        "data-sq": sq,
        "data-piece": piece || "",
        "aria-label": label + " " + sq,
      }));
    }
  }

  board.replaceChildren(defs, root);
  board.removeAttribute("data-boot");
}

function drawReviewArrows() {}

/* ===================== 江湖對弈 game logic ===================== */
const START_FEN = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";
const LS_LEVEL = "gupu-yisha:duiyi-level";
const LS_RECORD = "gupu-yisha:duiyi-record";
const score = (c) => (c.mate != null ? (c.mate > 0 ? 100000 - c.mate : -100000 - c.mate) : c.cp);
const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)];

export const LEVELS = {
  easy: {
    name: "初入江湖",
    blurb: "黑方常看漏、會送子，適合剛學會走棋",
    depth: 1, multipv: 12, fbDepth: 1, fbMs: 60,
    pick(c) {
      const best = score(c[0]);
      if (c[0].mate != null && c[0].mate > 0 && Math.random() < 0.5) return c[0].uci;
      if (Math.random() < 0.35) return rnd(c.filter((x) => score(x) >= best - 700)).uci;
      return rnd(c.filter((x) => score(x) >= best - 200)).uci;
    },
  },
  mid: {
    name: "小有名氣",
    blurb: "會抓明顯的漏洞，偶爾走軟",
    depth: 5, multipv: 4, fbDepth: 3, fbMs: 250,
    pick(c) {
      const best = score(c[0]);
      if (Math.random() < 0.15) { const alt = c.filter((x) => score(x) >= best - 150); return rnd(alt).uci; }
      return rnd(c.filter((x) => score(x) >= best - 40)).uci;
    },
  },
  hard: {
    name: "古譜高手",
    blurb: "引擎全力思考，每手約一秒",
    movetime: 1000, multipv: 1, fbDepth: 4, fbMs: 600,
    pick(c) { return c[0].uci; },
  },
};

const G = {
  startFen: START_FEN,
  pos: new Position(START_FEN),
  moves: [],
  hist: [],
  level: "easy",
  status: "play", // play | thinking | over
  last: null,
  gen: 0,
  t0: 0,
  undos: 0,
  result: null,
  sinceCapture: 0,
  hintBusy: false, // V5.12
  hintText: "", // V5.12 「建議走法：…」 while a hint is shown
  hintSeq: 0, // V5.12: any move / undo / restart / level switch bumps this, so a late hint result is dropped
};
// renderBoard() reads S / R / FLIP from the puzzle page; map them onto this game.
const S = { get pos() { return G.pos; }, get last() { return G.last; }, selected: null, legal: [], hint: null };
const R = { active: false };
let FLIP = false;

const $ = (id) => document.getElementById(id);
function toast(text) {
  const t = $("dy-toast");
  if (!t) return;
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2600);
}

function readRecord() {
  try { return JSON.parse(localStorage.getItem(LS_RECORD) || "{}") || {}; } catch { return {}; }
}
function bumpRecord(level, kind) {
  const rec = readRecord();
  const r = rec[level] || { win: 0, draw: 0, loss: 0 };
  r[kind] = (r[kind] || 0) + 1;
  rec[level] = r;
  try { localStorage.setItem(LS_RECORD, JSON.stringify(rec)); } catch { /* private mode */ }
}
/* V5.13: Red's move count (moves the player actually made on the board right now). */
const redMoves = () => G.hist.filter((h) => h.by === "w").length;
const elapsedSec = () => (G.t0 ? Math.max(0, Math.round((Date.now() - G.t0) / 1000)) : 0);
/** V5.13: only full games from the opening count (test fixtures loaded with loadFen don't, unless asked). */
const recordable = () => G.startFen === START_FEN || G.recordFixture === true;
/** V5.13: a game that reached 3+ Red moves and is being thrown away (restart / level switch) → one anonymous 'abandon'. */
function maybeAbandon() {
  if (G.sent || G.status === "over" || !recordable()) return;
  const n = redMoves();
  if (n < 3) return;
  G.sent = true;
  submitGame({ id: G.gameId, level: G.level, result: "abandon", moves: n, durationSec: elapsedSec(), hints: G.hints || 0, undos: G.undos || 0 }).catch(() => {});
}

function setStatus(text, tone) {
  const s = $("dy-status");
  s.textContent = text;
  s.dataset.tone = tone || "";
}

/** V5.17b: localized level name (falls back to the Traditional name). */
function lvName(level) {
  const d = i18nDict();
  return d.duiyiLevels && d.duiyiLevels[level] ? d.duiyiLevels[level].name : LEVELS[level].name;
}

function syncStatus() {
  if (G.status === "over") { if (G.result) setStatus(resultStatusText(G.result), resultKind(G.result)); return; }
  const d = i18nDict();
  const dd = dyd();
  if (G.status === "thinking") return setStatus(d.duiyiStatusThink, "think");
  if (G.hintBusy) return setStatus(d.btnHintBusy, "hinting"); // V5.12
  if (S.hint && G.hintText) return setStatus(G.hintText, "hint"); // V5.12
  if (G.pos.isCheck()) return setStatus(dd.check, "check");
  setStatus(G.moves.length ? dd.yourTurn : d.duiyiStatusStart, "");
}

function syncButtons() {
  $("dy-undo").disabled = G.status === "thinking" || G.moves.length === 0;
  // V5.12 提示: only on Red's turn, game running, Black not thinking, and not already computing.
  const hb = $("dy-hint");
  hb.disabled = G.status !== "play" || G.pos.side !== "w" || G.hintBusy;
  hb.dataset.busy = G.hintBusy ? "1" : "0";
  hb.dataset.on = S.hint ? "1" : "0";
  const d = i18nDict();
  $("dy-hint-label").textContent = G.hintBusy ? d.btnHintBusy : d.btnHint;
  for (const b of document.querySelectorAll("[data-level]")) {
    const on = b.dataset.level === G.level;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("dy-level-blurb").textContent = (d.duiyiLevels && d.duiyiLevels[G.level] ? d.duiyiLevels[G.level].blurb : LEVELS[G.level].blurb);
  const rec = readStats()[G.level];
  $("dy-record").textContent = rec && rec.games ? dyd().record(lvName(G.level), rec.win, rec.draw, rec.loss) : "";
  document.body.dataset.dyStatus = G.status;
}

function renderLog() {
  const ol = $("dy-log");
  ol.replaceChildren();
  for (let i = 0; i < G.hist.length; i += 2) {
    const li = document.createElement("li");
    li.textContent = G.hist[i].cn + (G.hist[i + 1] ? "　" + G.hist[i + 1].cn : "");
    ol.append(li);
  }
  ol.hidden = !G.hist.length;
  if (G.hist.length) ol.scrollTop = ol.scrollHeight;
}

function paint() {
  renderBoard();
  renderLog();
  syncStatus();
  syncButtons();
}

function newGame(msg) {
  clearDyCallout(); // V5.15
  maybeAbandon(); // V5.13
  G.gen += 1;
  G.gameId = randomId("dy_"); // V5.13: one id per game → the server ignores duplicates
  G.sent = false;
  G.counted = false;
  G.hints = 0;
  G.final = null;
  clearTimeout(G.resTimer); // V5.11
  G.pos = new Position(G.startFen);
  G.moves = [];
  G.hist = [];
  G.last = null;
  G.status = "play";
  G.t0 = 0;
  G.undos = 0;
  G.result = null;
  G.sinceCapture = 0;
  S.selected = null;
  S.legal = [];
  clearHint(); // V5.12
  $("dy-result").hidden = true;
  paint();
  if (msg) toast(msg);
}

function replay(moves) {
  G.pos = new Position(G.startFen);
  G.hist = [];
  G.last = null;
  G.sinceCapture = 0;
  for (const u of moves) applyMove(u, true);
  G.moves = moves.slice();
}

let dyCalloutTimer = 0;
function showDyCallout(text) {
  const el = document.getElementById("callout");
  if (!el) return;
  clearTimeout(dyCalloutTimer);
  renderCallout(el, text);
}
function clearDyCallout() { showDyCallout(""); }

function applyMove(uci, silent) {
  const side = G.pos.side;
  const mv = G.pos.legalMoves().find((m) => m.uci === uci);
  if (!mv) throw new Error("illegal " + uci);
  const cn = G.pos.notation(uci);
  G.pos.make(uci);
  const chk = G.pos.isCheck();
  // V5.15: 吃！／將軍！／閃將！（與殘局頁同一套印章組件）
  const dyParts = [];
  if (mv.captured) dyParts.push("吃！");
  if (chk) dyParts.push(isDiscoveredCheck(G.pos, mv.to) ? "閃將！" : "將軍！");
  G.sinceCapture = mv.captured ? 0 : G.sinceCapture + 1;
  G.hist.push({ uci, cn, by: side, chk, key: G.pos.key(), cap: !!mv.captured });
  G.last = { from: mv.from, to: mv.to };
  if (!silent) {
    // 將死時由 V5.11 的「絕殺」金章負責，不再疊印章。
    const mated = chk && G.pos.legalMoves().length === 0;
    showDyCallout(mated ? "" : dyParts.join("\n"));
    G.moves.push(uci);
    if (chk) playCheck();
    else if (mv.captured) playCapture();
    else playClick();
  }
  return mv;
}

/** Repetition (亞洲規則, simplified): 3rd time the same position appears -> 長將 side loses, otherwise draw. */
function repetition() {
  const key = G.pos.key();
  const idx = [];
  if (new Position(G.startFen).key() === key) idx.push(-1);
  G.hist.forEach((h, i) => { if (h.key === key) idx.push(i); });
  if (idx.length < 2) return null;
  const prev = idx[idx.length - 2];
  const cyc = G.hist.slice(prev + 1);
  const reds = cyc.filter((h) => h.by === "w");
  const blacks = cyc.filter((h) => h.by === "b");
  const redAll = reds.length > 0 && reds.every((h) => h.chk);
  const blackAll = blacks.length > 0 && blacks.every((h) => h.chk);
  const kind = redAll && !blackAll ? "red" : blackAll && !redAll ? "black" : "";
  return { count: idx.length, kind };
}

function noAttackers() {
  return !/[RNCPrncp]/.test(G.pos.placement());
}

function checkEnd() {
  const out = G.pos.outcome();
  if (out) return { winner: out.end === "red_win" ? "red" : "black", reason: out.reason };
  const rep = repetition();
  if (rep && rep.count >= 3) {
    if (rep.kind === "red") return { winner: "black", reason: "perpetual" };
    if (rep.kind === "black") return { winner: "red", reason: "perpetual" };
    return { winner: "draw", reason: "repetition" };
  }
  if (rep && rep.count === 2 && rep.kind === "red") toast(dyd().perpWarn);
  if (G.sinceCapture >= 120) return { winner: "draw", reason: "nocapture" };
  if (noAttackers()) return { winner: "draw", reason: "material" };
  return null;
}

function resultKind(res) { return res.winner === "red" ? "win" : res.winner === "draw" ? "draw" : "loss"; }
function reasonText(res) {
  const dd = dyd();
  const table = (dd.reasons && dd.reasons[res.reason]) || REASON_TEXT[res.reason] || {};
  return table[res.winner] || "";
}
function resultStatusText(res) {
  const dd = dyd();
  const kind = resultKind(res);
  const title = kind === "win" ? dd.titleWin : kind === "draw" ? dd.titleDraw : dd.titleLoss;
  return title + "　" + reasonText(res);
}
function refreshResultTexts() {
  const res = G.result;
  if (!res) return;
  const dd = dyd();
  const kind = resultKind(res);
  $("dy-r-badge").textContent = lvName(G.level);
  $("dy-r-title").textContent = kind === "win" ? dd.titleWin : kind === "draw" ? dd.titleDraw : dd.titleLoss;
  $("dy-r-reason").textContent = reasonText(res);
}

const REASON_TEXT = {
  checkmate: { red: "你將死了黑方！", black: "被黑方將死了" },
  stalemate: { red: "黑方困斃，無子可走！", black: "紅方困斃，無子可走" },
  perpetual: { red: "黑方一將再將，長將作負！", black: "一將再將不變著，長將作負" },
  repetition: { draw: "雙方重複局面，判和" },
  nocapture: { draw: "六十回合沒有吃子，判和" },
  material: { draw: "雙方都沒有能過河攻擊的子，判和" },
};

function finish(res) {
  G.status = "over";
  G.result = res;
  S.selected = null;
  S.legal = [];
  const kind = res.winner === "red" ? "win" : res.winner === "draw" ? "draw" : "loss";
  // V5.13: once per game (an undo after the end and a second ending does not count again)
  const first = !G.counted;
  let mine = null;
  if (first && recordable()) { G.counted = true; mine = recordFinish(G.level, kind, redMoves()); bumpRecord(G.level, kind); }
  if (kind === "win") playWin();
  else if (kind === "loss") playLoss();
  const dd = dyd();
  const title = kind === "win" ? dd.titleWin : kind === "draw" ? dd.titleDraw : dd.titleLoss;
  const rounds = Math.ceil(G.hist.length / 2);
  const secs = G.t0 ? Math.round((Date.now() - G.t0) / 1000) : 0;
  const mmss = String(Math.floor(secs / 60)).padStart(2, "0") + ":" + String(secs % 60).padStart(2, "0");
  $("dy-r-badge").textContent = lvName(G.level);
  $("dy-r-title").textContent = title;
  $("dy-r-reason").textContent = reasonText(res);
  // V5.13 結算卡：手數／用時／提示／悔棋 + 全服勝率 + 留名 + 複製戰績
  const fin = { id: G.gameId, level: G.level, result: kind, moves: redMoves(), durationSec: secs, hints: G.hints || 0, undos: G.undos || 0, rounds, mmss, gen: G.gen };
  G.final = fin;
  wireResultCard(fin, { name: lvName(G.level), recordable: recordable() && first, mine });
  if (first && recordable() && !G.sent) { G.sent = true; fin.claimToken = kind === "win" ? randomId("ct_", 32) : null; fin.pending = submitGame(fin); }
  void mmss;
  $("dy-r-next").hidden = !(kind === "win" && G.level !== "hard");
  const card = $("dy-result");
  card.dataset.kind = kind;
  // V5.11: on 絕殺 let the seal play on the board (~1 s) before the result card covers it.
  clearTimeout(G.resTimer);
  if (res.reason === "checkmate") {
    card.hidden = true;
    const gen = G.gen;
    G.resTimer = setTimeout(() => { if (G.status === "over" && G.gen === gen) { card.hidden = false; $("dy-r-again").focus({ preventScroll: true }); } }, 1000);
  } else card.hidden = false;
  setStatus(title + "　" + reasonText(res), kind);
  paint();
  if (res.reason !== "checkmate") setTimeout(() => $("dy-r-again").focus({ preventScroll: true }), 50);
}

/** V5.11: 絕殺 when a move checkmates; otherwise the small 將 seal when it gives check. */
function fxDuiyi(end, uci) {
  const wrap = document.querySelector(".board-wrap");
  if (end && end.reason === "checkmate") return showMateFx({ wrap });
  if (!end && G.pos.isCheck()) showCheckFx(G.pos, { wrap, movedTo: uci.slice(2, 4) });
}

async function aiMove() {
  const gen = G.gen;
  G.status = "thinking";
  paint();
  const L = LEVELS[G.level];
  const legal = G.pos.legalMoves().map((m) => m.uci);
  const t0 = performance.now();
  let uci = null;
  const forced = G.forceBlack && G.forceBlack.length ? G.forceBlack.shift() : null;
  const cands = forced ? [{ uci: forced, cp: 0, mate: null, rank: 1 }] : await engineAnalyse({ fen: G.startFen, moves: G.moves, legalUcis: legal, depth: L.depth || 0, movetime: L.movetime || 0, multipv: L.multipv });
  if (gen !== G.gen) return;
  if (cands && cands.length) {
    try { uci = forced || L.pick(cands); } catch { uci = cands[0].uci; }
  }
  if (!uci || !legal.includes(uci)) {
    ENGINE_STATE.fallbacks += 1;
    const fb = chooseMove(new Position(G.pos.fen()), { maxDepth: L.fbDepth, minDepth: 1, budgetMs: L.fbMs });
    uci = fb ? fb.uci : legal[Math.floor(Math.random() * legal.length)];
  }
  const wait = 420 - (performance.now() - t0);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  if (gen !== G.gen) return;
  applyMove(uci);
  G.status = "play";
  const end = checkEnd();
  fxDuiyi(end, uci); // V5.11
  if (end) return finish(end);
  paint();
}

function playerMove(uci) {
  if (!G.t0) G.t0 = Date.now();
  clearHint(); // V5.12
  applyMove(uci);
  S.selected = null;
  S.legal = [];
  const end = checkEnd();
  fxDuiyi(end, uci); // V5.11
  if (end) return finish(end);
  aiMove();
}

function handleTap(sq) {
  if (G.status !== "play" || G.pos.side !== "w") return;
  const piece = G.pos.pieceAtSq(sq);
  if (S.selected) {
    const mv = S.legal.find((m) => m.to === sq);
    if (mv) return playerMove(mv.uci);
  }
  if (piece && pieceColor(piece) === "w") {
    if (S.selected === sq) { S.selected = null; S.legal = []; }
    else {
      S.selected = sq;
      S.legal = G.pos.legalMoves().filter((m) => m.from === sq);
      if (!S.legal.length) toast(G.pos.isCheck() ? dyd().noLegalCheck : dyd().noLegal);
    }
  } else {
    if (S.selected) toast(dyd().illegal);
    S.selected = null;
    S.legal = [];
  }
  paint();
}

function undo() {
  if (G.status === "thinking" || !G.moves.length) return;
  G.gen += 1;
  clearHint(); // V5.12
  clearDyCallout(); // V5.15
  // Take back the player's last move and the reply to it (one full round).
  const keep = G.moves.slice(0, G.moves.length - (G.pos.side === "w" ? 2 : 1));
  replay(keep);
  G.undos += 1;
  G.status = "play";
  G.result = null;
  S.selected = null;
  S.legal = [];
  $("dy-result").hidden = true;
  paint();
}

function setLevel(level) {
  if (!LEVELS[level] || level === G.level) return;
  maybeAbandon(); // V5.13 (before the level changes, so the abandon is filed under the old level)
  G.sent = true;
  G.level = level;
  try { localStorage.setItem(LS_LEVEL, level); } catch { /* ignore */ }
  onLevelChanged(level); // V5.13: the 江湖戰績榜 tab follows the chosen level
  newGame(G.moves.length ? dyd().switched(lvName(level)) : "");
}

/* ===================== V5.12 提示 =====================
 * Asks the same in-browser engine used for Black, at full strength (independent of the chosen Black level),
 * for the best Red move. movetime keeps it short; the engine runs in its worker so the page never freezes.
 * If the engine is unavailable, the built-in AI gives the suggestion instead. */
const HINT_MS = 600;
function clearHint() {
  G.hintSeq += 1;
  G.hintBusy = false;
  G.hintText = "";
  S.hint = null;
}

async function onHint() {
  if (G.status !== "play" || G.pos.side !== "w" || G.hintBusy) return;
  if (S.hint) { paint(); return; } // already showing: keep it
  const seq = ++G.hintSeq;
  const gen = G.gen;
  const n = G.moves.length;
  G.hintBusy = true;
  paint();
  const legal = G.pos.legalMoves().map((m) => m.uci);
  const t0 = performance.now();
  let uci = null, src = "engine";
  try {
    const cands = await engineAnalyse({ fen: G.startFen, moves: G.moves, legalUcis: legal, movetime: HINT_MS, multipv: 1, waitLoadMs: 2500 });
    if (cands && cands.length && legal.includes(cands[0].uci)) uci = cands[0].uci;
  } catch { uci = null; }
  // stale? (player moved, undid, restarted, switched level, or game ended meanwhile)
  if (seq !== G.hintSeq || gen !== G.gen || n !== G.moves.length || G.status !== "play" || G.pos.side !== "w") {
    if (seq === G.hintSeq) { G.hintBusy = false; paint(); }
    return;
  }
  if (!uci) {
    src = "builtin";
    try {
      const fb = chooseMove(new Position(G.pos.fen()), { maxDepth: 4, minDepth: 2, budgetMs: 300 });
      if (fb && legal.includes(fb.uci)) uci = fb.uci;
    } catch { uci = null; }
  }
  G.hintBusy = false;
  G.hintMs = Math.round(performance.now() - t0);
  G.hintSrc = src;
  if (!uci) { paint(); toast(dyd().hintFail); return; }
  const cn = G.pos.notation(uci);
  S.hint = { from: uci.slice(0, 2), to: uci.slice(2, 4), uci, cn };
  G.hintCn = cn;
  G.hintText = dyd().hintPrefix + cn;
  G.hints = (G.hints || 0) + 1;
  paint();
}

function wire() {
  // V5.22: 手機在棋盤上上下滑動頁面時，放開手指不可觸發選棋／走棋
  let dyTouch = null;
  let dySuppressClick = false;
  board.addEventListener("pointerdown", (e) => {
    dySuppressClick = false;
    dyTouch = e.pointerType === "touch" || e.pointerType === "pen"
      ? { id: e.pointerId, x: e.clientX, y: e.clientY, scrollY: window.scrollY, moved: false }
      : null;
  });
  window.addEventListener("pointermove", (e) => {
    if (!dyTouch || e.pointerId !== dyTouch.id) return;
    if (Math.abs(e.clientX - dyTouch.x) > 10 || Math.abs(e.clientY - dyTouch.y) > 10 || Math.abs(window.scrollY - dyTouch.scrollY) > 4) dyTouch.moved = true;
  }, { passive: true });
  window.addEventListener("scroll", () => {
    if (dyTouch && Math.abs(window.scrollY - dyTouch.scrollY) > 4) dyTouch.moved = true;
  }, { passive: true });
  window.addEventListener("pointerup", (e) => {
    if (!dyTouch || e.pointerId !== dyTouch.id) return;
    if (dyTouch.moved || Math.abs(window.scrollY - dyTouch.scrollY) > 4) dySuppressClick = true;
    dyTouch = null;
  });
  window.addEventListener("pointercancel", () => {
    if (dyTouch) dySuppressClick = true;
    dyTouch = null;
  });
  board.addEventListener("click", (e) => {
    if (dySuppressClick) {
      dySuppressClick = false;
      return;
    }
    const hit = e.target.closest("[data-sq]");
    if (hit) handleTap(hit.getAttribute("data-sq"));
  });
  for (const b of document.querySelectorAll("[data-level]")) b.addEventListener("click", () => setLevel(b.dataset.level));
  $("dy-undo").addEventListener("click", undo);
  $("dy-restart").addEventListener("click", () => newGame(G.moves.length ? dyd().restarted : ""));
  $("dy-hint").addEventListener("click", onHint); // V5.12
  $("dy-r-again").addEventListener("click", () => newGame());
  $("dy-r-review").addEventListener("click", () => { $("dy-result").hidden = true; });
  $("dy-r-next").addEventListener("click", () => {
    const order = ["easy", "mid", "hard"];
    setLevel(order[Math.min(2, order.indexOf(G.level) + 1)]);
  });
  const mute = $("dy-mute");
  // V5.12: icon tile like the puzzle page; the icon itself shows on/off.
  const syncMute = () => { mute.setAttribute("aria-pressed", isMuted() ? "true" : "false"); const t = isMuted() ? dyd().muteOff : dyd().muteOn; mute.setAttribute("aria-label", t); mute.title = t; };
  window.addEventListener("gupu:langchange", () => { try { syncMute(); } catch { /* ignore */ } });
  mute.addEventListener("click", () => { setMuted(!isMuted()); syncMute(); });
  syncMute();
  wireAudioUnlock();
}

function boot() {
  try {
    const saved = localStorage.getItem(LS_LEVEL);
    if (saved && LEVELS[saved]) G.level = saved;
  } catch { /* ignore */ }
  const q = new URLSearchParams(location.search).get("level");
  if (q && LEVELS[q]) G.level = q;
  wire();
  initPanels({ levels: LEVELS, getLevel: () => G.level, getFinal: () => G.final }); // V5.13
  onI18nChange(() => { if (G.hintCn && S.hint) G.hintText = dyd().hintPrefix + G.hintCn; syncButtons(); syncStatus(); if (G.status === "over" && G.result) refreshResultTexts(); });
  newGame();
  try { preloadThemeAssets(getTheme()).catch(() => {}); } catch { /* ignore */ }
  if (!lowDataConnection()) {
    const warm = () => preloadEngine().catch(() => {});
    if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 2500 });
    else setTimeout(warm, 1200);
  }
  // test hooks (read-only state + a move helper); harmless for players.
  window.__duiyi = {
    G, LEVELS, engine: ENGINE_STATE,
    move: (uci) => { if (G.status === "play" && G.pos.side === "w") playerMove(uci); },
    loadFen: (fen, blackQueue, opts) => { G.startFen = fen; G.forceBlack = (blackQueue || []).slice(); G.recordFixture = !!(opts && opts.record); newGame(); },
    dy: DY, source: detectSource, apiStats, copyText, redMoves, // V5.13 test hooks
    hint: () => (S.hint ? { ...S.hint, ms: G.hintMs, src: G.hintSrc } : null), // V5.12
  };
}

boot();

// V5.23: 9-theme board & full-page switcher
initThemeUI();
window.addEventListener("gupu:themechange", () => { renderBoard(); });
