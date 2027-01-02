import { getPieceHref, hasPieceSet, initThemeUI, preloadThemeAssets, getTheme } from "./themes.js?v=v5.25";
import { applyPageI18n, getLang as i18nLang, puzzleText as i18nPuzzleText } from "./i18n.js?v=v5.38";
import { dyn, playerLabel, localizeBanner, engineHighlightText, engineDetailTexts } from "./i18n-dyn.js?v=v5.17";
import { res, localizeExplain } from "./i18n-result.js?v=v5.17";
import { chooseMove } from "./fallback-ai.js";
import { ENGINE_STATE, engineMove, lowDataConnection, preloadEngine } from "./engine.js?v=v5.11";
import { repetitionKind } from "./repeat.js?v=v5.9.3";
import { CHANNEL, DEFAULT_SLUG, PUZZLES, puzzleUrl, slugFromSearch, videoLinkOf, walkthroughOf, igPostOf } from "./puzzles.js?v=v5.38";
import { DIANGU } from "./diangu.js?v=v5.38";
import {
  DEFAULT_REGION,
  cleanRegion,
  fetchRecent,
  fetchStats,
  formatPlayerLabel,
  readCodex,
  readFlag,
  readProfile,
  readRuns, // V5.15 挑戰下一局
  retractResult,
  submitResult,
  unlockCodex,
  writeFlag,
  writeProfile,
} from "./api.js?v=v5.19";
import {
  GLYPH,
  Position,
  isBeyondBlocker,
  parseSq,
  pieceColor,
  sameDirection,
  sqName,
} from "./xiangqi.js";
import {
  isMuted,
  playCapture,
  playCheck,
  playClick,
  playLoss,
  playWin,
  needsMuteHint,
  setMuted,
  unlockAudio,
  wireAudioUnlock,
} from "./sfx.js?v=v5.4";
import { clearAllFx, fxAfterMove, showCheckFx, showMateFx } from "./fx.js?v=v5.11";
import { isDiscoveredCheck, renderCallout } from "./callout.js?v=v5.16"; // V5.15
import { TAG, TONE, autoComment, buildBranches, buildLines, evalLabel, playerLine, plyLabel, shareNotes } from "./review.js?v=v5.19";

// V4 (Concept 3 craft): thinner sculpted frame lip so the grid and pieces grow ~4% and the
// turned-wood discs can be ~9% chunkier without touching each other.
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

const S = {
  slug: DEFAULT_SLUG,
  meta: PUZZLES[DEFAULT_SLUG],
  puzzle: null,
  nodes: null,
  pos: null,
  startKey: "",
  nickname: "",
  region: "",
  muted: false,
  selected: null,
  legal: [],
  last: null,
  hint: null,
  log: [],
  redUcis: [],
  replies: [],
  firstCheck: false,
  assisted: false,
  usedUndo: false,
  fallback: false,
  status: "playing",
  reason: "",
  treeEnd: null,
  busy: false,
  clockOn: false,
  startedAt: 0,
  frozenMs: 0,
  history: [],
  comment: "",
  scoreText: "",
  callout: "",
  decisiveCn: "",
  explain: "",
  taunt: "",
  runId: null,
  seen: new Map(),
  codex: new Set(),
  freshCodex: [],
  resultDismissed: false,
  // V5.4 telemetry: sticky for the whole game (an undo does not erase that the tree was left once).
  offTree: false,
  offTreeFen: "",
  offTreeMove: "",
  rank: null,
};

// V5.5 覆盤 state (open to everyone since 2026-12-14).
const R = { active: false, lines: [], line: null, idx: 0, flipped: false, timer: 0, branches: new Map(), pos: null, last: null, arrows: [] };
let FLIP = false;

const board = document.getElementById("board");
let ptr = null;
let ghost = null;
let toastTimer = 0;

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

/** V5.18: leaderboard time with one decimal so same-second tie-breaks are visible: 42.8s / 1:02.3. */
function formatBoardMs(ms) {
  const tenths = Math.max(0, Math.floor((Number(ms) || 0) / 100));
  const total = Math.floor(tenths / 10);
  const d = tenths % 10;
  if (total < 60) return total + "." + d + "s";
  const m = Math.floor(total / 60);
  return m + ":" + String(total % 60).padStart(2, "0") + "." + d;
}

function formatMs(ms) {
  const s = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(s / 60);
  return String(m).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function scoreLabel(score) {
  if (!score) return "";
  if (score.startsWith("cp")) {
    const n = Number(score.slice(2).trim());
    if (n === 0) return "引擎：均勢";
    return "引擎：紅方 " + (n > 0 ? "+" : "") + n;
  }
  const mate = /^mate\s+(-?\d+)/.exec(score);
  if (!mate) return "";
  const n = Number(mate[1]);
  if (n < 0) return "黑方 " + -n + " 步殺";
  if (n > 0) return "紅方 " + n + " 步殺";
  return "";
}

function synthesize(info) {
  const mate = /^mate\s+(-?\d+)/.exec(info.score || "");
  if (info.end === "black_win") return info.cn + "，黑方" + info.replyCn + "，這一步就輸了。";
  if (info.end === "draw") return info.cn + "，局面重複，和棋收場。";
  if (info.end === "red_win") return info.cn + "，紅方勝。";
  if (mate && Number(mate[1]) < 0) {
    return info.cn + "，黑方應" + info.replyCn + "。之後紅方最多再撐 " + -Number(mate[1]) + " 回合。";
  }
  if (info.replyCn) return info.cn + "，黑方應" + info.replyCn + "。";
  return info.cn + "。";
}

/** V5.17c: localized version of synthesize() for en / vi / zh-CN result cards. */
function synthesizeLocalized(info) {
  const R = res();
  const mate = /^mate\s+(-?\d+)/.exec(info.score || "");
  if (info.end === "black_win") return R.synLoss(info.cn, info.replyCn);
  if (info.end === "draw") return R.synDraw(info.cn);
  if (info.end === "red_win") return R.synRedWin(info.cn);
  if (mate && Number(mate[1]) < 0) return R.synHold(info.cn, info.replyCn, -Number(mate[1]));
  if (info.replyCn) return R.synReply(info.cn, info.replyCn);
  return R.synPlain(info.cn);
}
function localizedExplain(text, spec) {
  if (i18nLang() === "zh-TW" || !spec) return localizeExplain(text || "");
  const R = res();
  if (spec.kind === "syn") return synthesizeLocalized(spec.info);
  if (spec.kind === "stalemate") return R.stalemateExplain;
  if (spec.kind === "mate") return R.mateExplain;
  if (spec.kind === "perpRed") return R.perpRedExplain;
  if (spec.kind === "perpBlack") return R.perpBlackExplain;
  if (spec.kind === "stalematePrefix") return R.stalemateExplain + localizedExplain(String(text || "").replace(/^困斃，無子可走。/, ""), spec.prev);
  return localizeExplain(text || "");
}

function toast(text) {
  const node = document.getElementById("toast");
  node.textContent = text;
  node.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    node.hidden = true;
  }, 4200);
}

function snapshot() {
  return {
    fen: S.pos.fen(),
    redUcis: S.redUcis.slice(),
    replies: S.replies.slice(),
    log: S.log.map((x) => ({ ...x })),
    assisted: S.assisted,
    fallback: S.fallback,
    comment: S.comment,
    scoreText: S.scoreText,
    callout: S.callout,
    startedAt: S.startedAt,
    clockOn: S.clockOn,
    frozenMs: S.frozenMs,
    last: S.last ? { ...S.last } : null,
    firstCheck: S.firstCheck,
    seen: new Map(S.seen),
    treeEnd: S.treeEnd,
    decisiveCn: S.decisiveCn,
    explain: S.explain,
    explainSpec: S.explainSpec || null,
  };
}

function restore(snap) {
  S.pos = new Position(snap.fen);
  S.redUcis = snap.redUcis.slice();
  S.replies = snap.replies.slice();
  S.log = snap.log.map((x) => ({ ...x }));
  S.assisted = snap.assisted;
  S.fallback = snap.fallback;
  S.comment = snap.comment;
  S.scoreText = snap.scoreText;
  S.callout = snap.callout;
  S.startedAt = snap.startedAt;
  S.clockOn = snap.clockOn;
  S.frozenMs = snap.frozenMs;
  S.last = snap.last ? { ...snap.last } : null;
  S.firstCheck = snap.firstCheck;
  S.seen = new Map(snap.seen);
  S.treeEnd = snap.treeEnd;
  S.decisiveCn = snap.decisiveCn;
  S.explain = snap.explain;
  S.explainSpec = snap.explainSpec || null;
  S.hint = null;
  S.selected = null;
  S.legal = [];
  S.status = "playing";
  S.reason = "";
}

function bump() {
  const key = S.pos.key();
  const n = (S.seen.get(key) || 0) + 1;
  S.seen.set(key, n);
  return n;
}

function repetitionKindNow() {
  return repetitionKind(S.log, S.pos.key(), S.startKey);
}

function moveGivesCheck(uci) {
  S.pos.make(uci);
  const yes = S.pos.isCheck();
  S.pos.unmake();
  return yes;
}

function resetPosition() {
  S.pos = new Position(S.puzzle.startFen);
  S.startKey = S.pos.key();
  S.seen = new Map([[S.pos.key(), 1]]);
  S.redUcis = [];
  S.replies = [];
  S.log = [];
  S.firstCheck = false;
  S.assisted = false;
  S.usedUndo = false;
  S.fallback = false;
  S.status = "playing";
  S.reason = "";
  S.treeEnd = null;
  S.history = [];
  S.last = null;
  S.hint = null;
  S.selected = null;
  S.legal = [];
  S.callout = "";
  S.scoreText = "";
  S.decisiveCn = "";
  S.explain = "";
  S.taunt = "";
  S.runId = null;
  S.freshCodex = [];
  S.resultDismissed = false;
  S.offTree = false;
  S.offTreeFen = "";
  S.offTreeMove = "";
  S.rank = null;
  gyRunReported = false;
  S.comment = S.puzzle.goal;
  S.startedAt = Date.now();
  S.clockOn = true;
  S.frozenMs = 0;
  S.busy = false;
}

// Anonymous gameplay analytics. Tracking must never affect the game.
let gyQueue = [];
let gyUnavailable = false;
let gyRunReported = false;

function gySend(event, props) {
  try {
    const result = window.GYTrack.track(event, props);
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (_) {}
}

function gyReady() {
  return !!(window.GYTrack && typeof window.GYTrack.track === "function");
}

function gyFlush() {
  try {
    if (!gyReady()) return;
    const pending = gyQueue;
    gyQueue = [];
    for (const [event, props] of pending) gySend(event, props);
  } catch (_) {}
}

function gyTrack(event, buildProps) {
  try {
    const props = buildProps();
    if (gyReady()) {
      gyFlush();
      gySend(event, props);
    } else if (!gyUnavailable && document.getElementById("gy-track") && gyQueue.length < 100) {
      gyQueue.push([event, props]);
    }
  } catch (_) {}
}

function gyLimit(value, max) {
  return Math.max(0, Math.min(max, Math.round(Number(value) || 0)));
}

function gyTrackFinish() {
  try {
    if (gyRunReported) return;
    gyRunReported = true;
    const won = S.status === "red_win" || S.treeEnd === "draw";
    gyTrack(won ? "puzzle_solved" : "puzzle_failed", () => ({
      level: String(S.meta.id),
      moves: gyLimit(S.redUcis.length, 100000),
      step: gyLimit(S.redUcis.length, 1000),
      duration_sec: gyLimit(S.frozenMs / 1000, 7200),
    }));
  } catch (_) {}
}

try {
  const gyScript = document.getElementById("gy-track");
  if (gyScript) {
    gyScript.addEventListener("load", gyFlush, { once: true });
    gyScript.addEventListener("error", () => {
      try { gyUnavailable = true; gyQueue = []; } catch (_) {}
    }, { once: true });
  }
  const gyClick = (event) => {
    try {
      const target = event.target;
      if (!target || typeof target.closest !== "function") return;
      const hit = target.closest("#main-yt, #result-yt, #codex-yt, a.card-video[data-video-puzzle], #share-friend, #copy-link, #copy-taunt");
      if (!hit || hit.disabled) return;
      const isShare = hit.id === "share-friend" || hit.id === "copy-link" || hit.id === "copy-taunt";
      if (event.type === "auxclick" && (event.button !== 1 || isShare)) return;
      const meta = hit.matches("a.card-video") ? PUZZLES[hit.dataset.videoPuzzle] : S.meta;
      if (!meta) return;
      gyTrack(isShare ? "share" : "video_play", () => ({ level: String(meta.id) }));
    } catch (_) {}
  };
  document.addEventListener("click", gyClick, true);
  document.addEventListener("auxclick", gyClick, true);
} catch (_) {}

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
      // V5.22: 可拖曳的紅棋標記 own-piece（touch-action: none），其餘格子允許頁面上下滑動
      const ownDraggable = !R.active && S.status === "playing" && pos === S.pos && pos.side === "w"
        && !!piece && pieceColor(piece) === "w";
      root.append(el("circle", {
        cx: X(x),
        cy: Y(y),
        r: CELL * 0.46,
        class: ownDraggable ? "hit own-piece" : "hit",
        "data-testid": "sq-" + sq,
        "data-sq": sq,
        "data-piece": piece || "",
        "aria-label": label + " " + sq,
      }));
    }
  }

  board.replaceChildren(defs, root);
  board.removeAttribute("data-boot");
  syncOwnDragPads();
}

/**
 * V5.22: Chrome 會忽略 SVG 內部元素的 touch-action，只看 <svg> 本身與其 HTML 祖先，
 * 所以在每顆可拖曳的紅棋上方疊一片透明 HTML 圓墊（touch-action: none），讓按住紅棋可以上下左右拖曳；
 * 空格與黑棋仍由 #board 的 pan-y 允許頁面上下滑動。圓墊事件會冒泡到 .board-wrap 的指標處理。
 */
function syncOwnDragPads() {
  const host = board.closest(".board-wrap");
  if (!host) return;
  const own = new Map();
  for (const h of board.querySelectorAll(".hit.own-piece")) own.set(h.dataset.sq, h);
  const pads = new Map();
  for (const p of host.querySelectorAll(":scope > .own-drag")) {
    if (own.has(p.dataset.sq)) pads.set(p.dataset.sq, p);
    else p.remove();
  }
  if (!own.size) return;
  const hr = host.getBoundingClientRect();
  for (const [sq, h] of own) {
    let p = pads.get(sq);
    if (!p) {
      p = document.createElement("div");
      p.className = "own-drag";
      p.dataset.sq = sq;
      p.setAttribute("aria-hidden", "true");
      host.append(p);
    }
    const b = h.getBoundingClientRect();
    p.style.left = (b.left - hr.left) + "px";
    p.style.top = (b.top - hr.top) + "px";
    p.style.width = b.width + "px";
    p.style.height = b.height + "px";
  }
}
if (typeof ResizeObserver !== "undefined") {
  const host = board.closest(".board-wrap");
  if (host) new ResizeObserver(() => syncOwnDragPads()).observe(host);
}
window.addEventListener("resize", () => syncOwnDragPads());

function syncChrome() {
  const game = document.getElementById("game");
  game.dataset.busy = S.busy ? "1" : "0";
  game.dataset.status = S.status;
  game.dataset.turn = String(S.redUcis.length);
  game.dataset.fallback = S.fallback ? "1" : "0";
  game.dataset.offTree = S.offTree ? "1" : "0";
  game.dataset.review = R.active ? "1" : "0";
  document.getElementById("comment").textContent = S.comment;
  const score = document.getElementById("score-chip");
  score.textContent = S.scoreText;
  // V4: the goal line now sits under the buttons; hide the plaque while it would only repeat it.
  const plaque = document.querySelector(".plaque");
  if (plaque) plaque.hidden = !S.scoreText && !!S.puzzle && S.comment === S.puzzle.goal;
  const call = document.getElementById("callout");
  renderCallout(call, S.callout); // V5.15 共用印章組件
  document.getElementById("fallback-badge").hidden = !S.fallback;
  const chipEl = document.getElementById("nickname-chip");
  chipEl.textContent = myLabel();
  chipEl.title = myLabel();
  const purity = document.getElementById("purity");
  const assisted = S.assisted || S.usedUndo;
  purity.textContent = assisted ? dyn().purityAssisted : dyn().purityPure;
  purity.classList.toggle("assisted", assisted);
  const sfx = document.getElementById("sfx");
  const sfxLabel = sfx.querySelector(".btn-label");
  (sfxLabel || sfx).textContent = S.muted ? dyn().sfxOff : dyn().sfxOn;
  sfx.setAttribute("aria-pressed", S.muted ? "true" : "false");
  document.getElementById("goal").textContent = S.puzzle ? localizedGoal() : "";
  document.getElementById("title").textContent = S.puzzle ? localizedTitle() : S.meta.title;
  document.getElementById("subtitle").textContent = S.puzzle ? localizedSubtitle() : "";
  localizeGoalComment();
  paintEnginePlaque();

  const log = document.getElementById("log");
  log.replaceChildren();
  for (let i = 0; i < S.log.length; i += 2) {
    const red = S.log[i];
    const black = S.log[i + 1];
    const li = document.createElement("li");
    let text = i / 2 + 1 + ". " + red.cn;
    if (black) text += "　" + black.cn + (black.callout ? " " + black.callout.replace(/\n/g, "") : "");
    li.textContent = text;
    log.append(li);
  }

  const result = document.getElementById("result");
  result.hidden = S.status === "playing" || S.resultDismissed || (fxHoldUntil > 0 && performance.now() < fxHoldUntil); // V5.11
  revealResultCard();
  if (S.status !== "playing") fillResult();
  if (S.status !== "playing") syncNextPuzzleButton(); // V5.15
  const ms = S.clockOn ? Date.now() - S.startedAt : S.frozenMs;
  document.getElementById("timer").textContent = formatMs(ms);
}

/** V5.17b: localized puzzle title/subtitle/goal. zh-TW shows the original text unchanged. */
function localizedTitle() {
  const pt = i18nPuzzleText(S.slug);
  return i18nLang() !== "zh-TW" && pt ? pt.title : (S.puzzle ? S.puzzle.title : S.meta.title);
}
function localizedSubtitle() {
  const pt = i18nPuzzleText(S.slug);
  return i18nLang() !== "zh-TW" && pt ? pt.sub : (S.puzzle ? S.puzzle.subtitle : "");
}
function localizedGoal() {
  const pt = i18nPuzzleText(S.slug);
  return i18nLang() !== "zh-TW" && pt ? pt.goal : (S.puzzle ? S.puzzle.goal : "");
}
/** The opening comment is the puzzle goal; swap it for the localized goal while it is still untouched. */
function localizeGoalComment() {
  if (S.puzzle && S.comment === S.puzzle.goal && i18nLang() !== "zh-TW") {
    const el = document.getElementById("comment");
    if (el) el.textContent = localizedGoal();
  }
}

function paint() {
  if (R.active) {
    syncChrome();
    paintReview();
    return;
  }
  if (S.pos) renderBoard();
  syncChrome();
}

function renderCodex() {
  const list = document.getElementById("codex-list");
  list.replaceChildren();
  for (const entry of S.meta.codex) {
    const li = document.createElement("li");
    const on = S.codex.has(entry.id);
    li.dataset.codex = entry.id;
    li.dataset.unlocked = on ? "1" : "0";
    const tag = document.createElement("span");
    tag.textContent = on ? dyn().codexOn : dyn().codexOff;
    const title = document.createElement("strong");
    title.textContent = entry.title;
    const detail = document.createElement("p");
    detail.textContent = entry.detail;
    li.append(tag, title, detail);
    list.append(li);
  }
  const total = S.meta.codex.length;
  const have = S.meta.codex.filter((e) => S.codex.has(e.id)).length;
  const text = dyn().unlocked(have, total);
  const codexTitle = document.getElementById("codex-title");
  if (codexTitle) codexTitle.textContent = dyn().codexTitle(i18nLang() !== "zh-TW" && i18nPuzzleText(S.slug) ? i18nPuzzleText(S.slug).title : S.meta.title);
  document.getElementById("codex-progress").textContent = text;
  const yt = walkthroughOf(S.meta);
  const codexYt = document.getElementById("codex-yt");
  if (codexYt) {
    codexYt.href = yt.url;
    codexYt.textContent = yt.label;
    codexYt.dataset.exact = yt.exact ? "1" : "0";
  }
  document.getElementById("codex-count").textContent = text;
}

const REGION_CHIPS = ["台北", "新北", "桃園", "台中", "台南", "高雄", "花蓮", "新竹", "基隆", "宜蘭", "苗栗", "彰化", "南投", "雲林", "嘉義", "屏東", "台東", "澎湖", "香港", "澳門", "新加坡", "馬來西亞", "江湖"];

function myLabel() {
  return playerLabel(S.region || DEFAULT_REGION, S.nickname || "匿名棋客");
}

let statsSeq = 0;
async function refreshLeaderboard() {
  const seq = ++statsSeq;
  const puzzleId = S.meta.id;
  const stats = await fetchStats(puzzleId);
  // The player may have switched puzzles while this request was in flight: drop stale answers.
  if (seq !== statsSeq || puzzleId !== S.meta.id) return;
  document.getElementById("local-count").textContent = dyn().localCount(stats.totalChallenges);
  // Ray wants 「全球」 wording everywhere; the API banner still says 「全服」, so rewrite it here.
  // Global counter uses 「人次」 (Ray, 2026-12-13); 「本機已挑戰 X 局」 stays 局.
  const bannerText = String(stats.banner || "").replace(/全服/g, "全球").replace(/公開積分榜/g, "全球排行榜")
    .replace(/(全球累計挑戰\s*[\d,]+\s*)局/g, "$1人次");
  document.getElementById("remote-banner").textContent = localizeBanner(bannerText, stats.globalChallenges);
  const top = document.getElementById("global-top");
  if (top) {
    if (stats.remote && Number.isFinite(stats.globalChallenges)) {
      // The API's clearRate is a fraction (0.1 = 10%); show it as a percentage with at most one decimal.
      const rate = Number.isFinite(stats.clearRate) ? Math.round(stats.clearRate * 1000) / 10 : null;
      // Same textContent as before, but the two numbers get their own big gold spans (Concept 3).
      const num = (t) => { const b = document.createElement("b"); b.className = "gnum"; b.textContent = t; return b; };
      top.replaceChildren(dyn().topLiveA, num(String(stats.globalChallenges)), dyn().topLiveB);
      if (rate != null) top.append(dyn().topRate, num(rate + "%"));
      top.dataset.state = "live";
    } else {
      top.textContent = dyn().topOffline;
      top.dataset.state = "offline";
    }
  }
  const scope = document.getElementById("global-board-scope");
  if (scope) scope.textContent = stats.remote ? dyn().scopeRemote : dyn().scopeLocal;
  // V5.4: the player's global rank for the share text (only when the remote board lists this run).
  if (S.runId && stats.remote) {
    const i = stats.leaderboard.findIndex((r) => r.id === S.runId);
    const next = i >= 0 ? i + 1 : null;
    if (next !== S.rank) {
      S.rank = next;
      if (S.status !== "playing") fillResult();
      if (S.status !== "playing") syncNextPuzzleButton(); // V5.15
    }
  }
  const ol = document.getElementById("leaderboard");
  ol.replaceChildren();
  if (!stats.leaderboard.length) {
    const li = document.createElement("li");
    li.textContent = dyn().lbEmpty(i18nLang() !== "zh-TW" && i18nPuzzleText(S.slug) ? i18nPuzzleText(S.slug).title : S.meta.title);
    ol.append(li);
    return;
  }
  for (const [rank, run] of stats.leaderboard.entries()) {
    const li = document.createElement("li");
    if (rank === 0) li.className = "rank1";
    const badge = run.pure ? dyn().badgePure : run.outcome === "black_win" ? dyn().badgeLost : dyn().badgeAssist;
    li.textContent = badge + " " + formatBoardMs(run.elapsedMs) + " · " + playerLabel(run.region, run.nickname) + " · " + dyn().rounds(run.moves);
    ol.append(li);
  }
}

/** Clean canonical share link that always opens this exact puzzle (no test/debug params). */
function shareUrl(slug = S.slug) {
  return puzzleUrl(slug);
}

/** V5.4 Wordle-style 戰績 text: title, 純血/輔助, outcome + moves + time, global rank, direct link. */
function buildShare() {
  const R = res();
  const title = localizedTitle() || S.meta.title;
  const T = R.titleWrap(title);
  const pureRun = !S.assisted && !S.usedUndo;
  const n = S.redUcis.length;
  let outcome = S.perp ? R.outPerp : R.outTrap;
  // V5.9.2: 紅先黑勝 puzzles (meta.goal === "survive") are about how long Red holds out.
  if (S.meta.goal === "survive" && S.status === "black_win" && !S.perp) outcome = R.outSurvive(n);
  if (S.treeEnd === "draw") outcome = R.outHold;
  else if (S.status === "red_win") outcome = R.outRedWin;
  else if (S.status === "draw") outcome = R.outDraw;
  const win = S.treeEnd === "draw" || S.status === "red_win";
  const lines = [
    R.shareHead + T,
    (pureRun ? R.sharePure : R.shareAssist) + "｜" + outcome,
    "⏱ " + formatMs(S.frozenMs) + "・" + R.rounds(n) + (S.decisiveCn ? "・" + (S.status === "black_win" ? R.losingMove : R.keyMove) + "「" + S.decisiveCn + "」" : ""),
  ];
  const est = engineStat();
  if (est) lines.push(R.shareEngine(fmtNum(est.redMoves), est.errors));
  if (S.rank) lines.push(R.shareRank(S.rank));
  lines.push(myLabel() + (win ? R.askHold : S.meta.goal === "survive" ? R.askSurvive : R.askTry));
  lines.push(shareUrl());
  return lines.join("\n");
}

function buildTaunt() {
  const url = shareUrl();
  const T = "《" + S.meta.title + "》";
  const key = S.meta.keyMoveCn;
  const nick = myLabel();
  const time = formatMs(S.frozenMs);
  const n = S.redUcis.length;
  const move = S.decisiveCn || "那一步";
  if (S.treeEnd === "draw" && !S.assisted && !S.usedUndo) {
    return "【古譜一殺】" + nick + " 無悔棋、沒偷看提示，" + time + "／" + n + " 回合，純血守和" + T + "！關鍵著「" + move + "」。棋盤還熱著，你敢來破局嗎？\n" + url;
  }
  if (S.treeEnd === "draw" || S.status === "red_win") {
    const how = S.status === "red_win" ? "取勝" : "守和";
    return "【古譜一殺】" + nick + " 用了 " + time + "、" + n + " 回合" + how + T + "。關鍵著「" + move + "」。不靠提示，你也走得出來嗎？\n" + url;
  }
  if (S.status === "draw") {
    return "【古譜一殺】" + nick + " 在" + T + "跟黑方纏成三次重複，" + time + "／" + n + " 回合作和。你來走那步" + key + "？\n" + url;
  }
  if (S.meta.goal === "survive" && S.status === "black_win" && !S.perp) return "【古譜一殺】" + nick + " 在紅方必輸的" + T + "撐了 " + n + " 回合（" + time + "）才被黑方絕殺。從「" + key + "」開始，你能撐得更久嗎？\n" + url;
  if (S.perp) return "【古譜一殺】" + nick + " 挑戰" + T + "一將再將不肯變著，" + time + "／" + n + " 回合長將作負。你能走出那步" + key + "嗎？\n" + url;
  return "【古譜一殺】" + nick + " 挑戰" + T + "踩進陷阱，" + time + "／" + n + " 回合被黑方絕殺。敗著「" + move + "」。你能走出那步" + key + "嗎？\n" + url;
}

function fillResult() {
  const R = res();
  const lTitle = localizedTitle();
  const victory = S.status === "red_win" || S.treeEnd === "draw";
  const pure = victory && !S.assisted && !S.usedUndo;
  let title = S.perp ? R.perpLossTitle : R.trapTitle;
  if (S.treeEnd === "draw") title = R.holdTitleA + R.holdTitleB(lTitle);
  else if (S.status === "draw") {
    title = S.reason === "limit" ? R.drawLimitTitle : R.drawRepeatTitle;
  } else if (S.status === "red_win") {
    title = S.reason === "perpetual_black" ? R.winPerpBlackTitle : S.reason === "stalemate" ? R.winStalemateTitle : R.winMateTitle;
  }
  if (S.meta.goal === "survive" && S.status === "black_win" && !S.perp) title = R.surviveTitle(S.redUcis.length);
  let badge = S.meta.goal === "survive" && S.status === "black_win" && !S.perp ? R.surviveBadge(S.redUcis.length) : R.trapBadge;
  if (pure) badge = R.pureBadge;
  else if (victory) badge = R.assistBadge;
  else if (S.status === "draw") badge = R.drawBadge;
  const titleEl = document.getElementById("result-title");
  titleEl.replaceChildren();
  if (S.treeEnd === "draw") {
    titleEl.append(R.holdTitleA, document.createElement("br"), R.holdTitleB(lTitle));
  } else {
    titleEl.textContent = title;
  }
  document.getElementById("result-nick").textContent = myLabel();
  document.getElementById("result-badge").textContent = badge;
  const seal = document.getElementById("pure-badge");
  seal.hidden = !pure;
  seal.textContent = R.pureSeal;
  document.getElementById("result-time").textContent = formatMs(S.frozenMs);
  document.getElementById("result-moves").textContent = R.rounds(S.redUcis.length);
  const label = S.status === "black_win" ? R.losingMove : R.keyMove;
  document.getElementById("result-move").textContent = S.decisiveCn ? label + (i18nLang() === "en" || i18nLang() === "vi" ? ": " : "：") + S.decisiveCn : "";
  document.getElementById("result-explain").textContent = localizedExplain(S.explain || "", S.explainSpec);
  fillResultEngine();
  const names = S.meta.codex.filter((e) => S.freshCodex.includes(e.id)).map((e) => e.title);
  document.getElementById("result-codex-note").textContent = names.length ? R.codexNew(names) : "";
  const rankEl = document.getElementById("result-rank");
  rankEl.hidden = !S.rank;
  rankEl.textContent = S.rank ? R.rank(S.rank) : "";
  const yt = walkthroughOf(S.meta);
  const ytBtn = document.getElementById("result-yt");
  ytBtn.href = yt.url;
  ytBtn.textContent = i18nLang() === "zh-TW" ? yt.label : yt.exact ? R.ytExact : R.ytChannel;
  ytBtn.dataset.exact = yt.exact ? "1" : "0";
  syncIgPost(S.meta); // V5.20.2
  localizeResultChrome();
  const card = document.getElementById("result");
  card.dataset.taunt = S.taunt || "";
  card.dataset.share = buildShare();
  card.dataset.outcome = S.status;
}

/** V5.17c: static Result Modal chrome that JS may have overwritten (copy button, review button, aria labels). */
function localizeResultChrome() {
  const R = res();
  const review = document.getElementById("result-review-open");
  if (review) review.textContent = R.reviewBtn;
  const copy = document.getElementById("copy-taunt");
  if (copy && !copy.dataset.flash) copy.textContent = R.copyLabel;
  const close = document.getElementById("result-close");
  if (close) close.setAttribute("aria-label", R.closeAria);
  const manual = document.getElementById("share-manual");
  if (manual) {
    manual.setAttribute("aria-label", R.shareManualAria);
    if (!manual.hidden) manual.value = buildShare();
  }
}

async function finish(end, info, extra = {}) {
  // V5.9.2: 紅先勝 puzzles (meta.goal === "win") are only cleared by mating Black; a repetition draw is a plain draw there.
  if (S.meta.goal === "win" && info && info.end === "draw") {
    info = Object.assign({}, info, { end: undefined });
    end = "draw";
    if (!extra.reason) extra = Object.assign({}, extra, { reason: "repeat" });
  }
  S.treeEnd = info && info.end ? info.end : S.treeEnd;
  S.perp = !!(info && info.loop && info.end === "black_win") || extra.reason === "perpetual";
  S.status = end;
  S.resultDismissed = false;
  S.reason = extra.reason || (info ? "tree" : "rules");
  if (info) {
    // A held draw is won by the puzzle's one key move (七星聚會 炮二平四 / 蚯蚓降龍 兵一進一), not by
    // whatever quiet move happened to close the repetition; losses still name the losing move.
    const firstCn = S.log.length ? S.log[0].cn : "";
    // V5.6: 野馬操田 has two holding first moves (keyMovesCn); either one is the key move of a held draw.
    const keys = S.meta.keyMovesCn || [S.meta.keyMoveCn];
    S.decisiveCn = info.end === "draw" && keys.includes(firstCn) ? firstCn : info.cn;
    S.explain = info.comment || synthesize(info);
    S.explainSpec = info.comment ? null : { kind: "syn", info };
  } else if (!S.decisiveCn) {
    const lastRed = [...S.log].reverse().find((x) => x.side === "w");
    S.decisiveCn = lastRed ? lastRed.cn : "";
    S.explain = extra.reason === "stalemate" ? "困斃，無子可走。" : "將軍，無子可解。";
    S.explainSpec = { kind: extra.reason === "stalemate" ? "stalemate" : "mate" };
  }
  if (S.reason === "perpetual") { S.explain = "紅方長將判負（依亞洲象棋規則：一方連續將軍造成重複局面且不變著，判負）。"; S.explainSpec = { kind: "perpRed" }; }
  if (S.reason === "perpetual_black") { S.explain = "黑方長將判負（依亞洲象棋規則：一方連續將軍造成重複局面且不變著，判負）。"; S.explainSpec = { kind: "perpBlack" }; }
  if (S.reason === "stalemate" && S.status === "black_win" && !String(S.explain).includes("困斃")) {
    S.explain = "困斃，無子可走。" + S.explain;
    S.explainSpec = { kind: "stalematePrefix", prev: S.explainSpec };
  }
  // V5.11: 絕殺 seal when the game ends by checkmate (either side); shown on the board, never blocks the result card.
  if (S.status === "black_win" && (extra.reason === "checkmate" || (S.pos && S.pos.isCheck() && !S.pos.legalMoves().length && extra.reason !== "stalemate"))) {
    showMateFx({ wrap: document.querySelector(".board-wrap") });
    fxHoldResult();
  }
  S.clockOn = false;
  S.frozenMs = S.startedAt ? Date.now() - S.startedAt : S.frozenMs;
  S.busy = false;
  const ids = S.meta.unlock({
    redUcis: S.redUcis,
    replies: S.replies,
    end: S.status,
    firstCheck: S.firstCheck,
    perp: !!(info && info.loop && info.end === "black_win"),
  });
  S.freshCodex = ids.filter((id) => !S.codex.has(id));
  if (ids.length) S.codex = new Set(unlockCodex(ids, S.meta.id));
  renderCodex();
  const victory = S.status === "red_win" || S.treeEnd === "draw";
  const pure = victory && !S.assisted && !S.usedUndo;
  gyTrackFinish();
  S.taunt = buildTaunt();
  const rec = await submitResult({
    puzzleId: S.meta.id,
    nickname: S.nickname || "匿名棋客",
    region: S.region || DEFAULT_REGION,
    outcome: S.status,
    pure,
    assisted: S.assisted,
    usedUndo: S.usedUndo,
    elapsedMs: S.frozenMs,
    moves: S.redUcis.length,
    decisive: S.decisiveCn,
    explanation: S.explain,
    codexIds: ids,
    fallback: S.fallback,
    firstMove: S.log.length ? S.log[0].cn + " (" + S.log[0].uci + ")" : "",
    offTree: S.offTree,
    offTreeFen: S.offTreeFen,
    offTreeMove: S.offTreeMove,
  });
  S.runId = rec.id;
  await refreshLeaderboard();
  try { renderClearProgress(); } catch { /* ignore */ }
  if (recentLoadedAt) setTimeout(() => loadRecent(true), 1500); // V5.10: show the new run in 最近挑戰
  if (S.status === "black_win") playLoss();
  else playWin();
  paint();
}

// Test build: off-tree replies come from the in-browser engine (lazy-loaded), falling back to the built-in AI.
// ?engine=0 switches the engine off entirely (identical to the live game); ?engms=N sets the per-move time.
const ENGINE_ON = !/[?&]engine=0(&|$)/.test(location.search);
const ENGINE_MS = Math.min(5000, Math.max(300, Number((location.search.match(/[?&]engms=(\d+)/) || [])[1]) || 1500));
// V5.9.1: warm the engine up once the page has loaded and gone idle, so it is usually ready before a player leaves the book line
// (its network file is ~4.7 MB: a few seconds on fast 4G, ~10 s on regular 4G). Skipped on data-saver / 2G, where the
// player's first move starts it instead; until it is ready the built-in AI answers, so play is never blocked.
if (ENGINE_ON && !lowDataConnection()) {
  const warmEngine = () => {
    const go = () => preloadEngine().catch(() => {});
    if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 3000 });
    else setTimeout(go, 1200);
  };
  if (document.readyState === "complete") warmEngine();
  else window.addEventListener("load", warmEngine, { once: true });
}

async function aiMove() {
  if (ENGINE_ON) {
    try {
      const legal = S.pos.legalMoves();
      if (legal.length) {
        // Watchdog: whatever happens inside the engine, the game waits at most ENGINE_MS + 9 s before the built-in AI answers.
        const e = await Promise.race([
          engineMove(S.pos.fen(), legal.map((x) => x.uci), { movetime: ENGINE_MS, waitLoadMs: 6000, history: { fen: S.puzzle && S.puzzle.startFen, moves: S.log.map((x) => x.uci) } }),
          new Promise((r) => setTimeout(() => r(null), ENGINE_MS + 9000)),
        ]);
        if (e) return { uci: e.uci, cn: S.pos.notation(e.uci), score: 0, depth: e.depth, engine: true };
        ENGINE_STATE.fallbacks += 1;
      }
    } catch {
      ENGINE_STATE.fallbacks += 1;
    }
  }
  try {
    const m = chooseMove(S.pos, { maxDepth: 4, minDepth: 3, budgetMs: 180, nodeLimit: 40000 });
    if (m && S.pos.legalMoves().some((x) => x.uci === m.uci)) return m;
  } catch {
    /* use the first legal move */
  }
  const moves = S.pos.legalMoves();
  if (!moves.length) return null;
  return { uci: moves[0].uci, cn: S.pos.notation(moves[0].uci), score: 0, depth: 0 };
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function animateMove(uci) {
  renderBoard();
  if (!ANIM_MS) return;
  const from = uci.slice(0, 2);
  const to = uci.slice(2, 4);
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
    // Never let a stalled animation clock (throttled / hidden tab, heavy load) hold the turn: move on after ANIM_MS + 400 ms.
    await Promise.race([anim.finished, new Promise((r) => setTimeout(r, ANIM_MS + 400))]);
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
  // V5.9.2: a red move that mates in the tree (紅先勝 puzzles) has no reply.
  if (info && info.replyUci) {
    preview.make(info.replyUci);
    nextKey = preview.key();
  }
  // V5.6: a tree end marked loop only counts when this game really repeated the position: a repetition draw on its
  // 2nd occurrence, 長將作負 (perpetual check) on its 3rd. Reaching the node by another move order just continues in the tree.
  const loopNeed = info && info.loop ? (info.end === "draw" ? 1 : 2) : 0;
  const loopReal = !(info && info.loop) || (S.seen.get(nextKey) || 0) >= loopNeed;
  const terminal = info && loopReal && (info.end === "draw" || info.end === "black_win" || info.end === "red_win");
  const leaving = !terminal && (!info || info.end === "ongoing" || !S.nodes[nextKey]);
  let text = info ? info.comment || synthesize(info) : "你走出" + cn + "。這步不在古譜應著裡，本地 AI 接手續弈。";
  if (info && !loopReal) {
    const warn = info.end !== "draw" && (S.seen.get(nextKey) || 0) >= 1;
    text = info.cn + "，黑方" + info.replyCn + "。" + (warn ? "局面又重複了！再這樣一將再將，就是長將，按棋規長將作負。" : "");
  }
  if (leaving && info) text += " 古譜樹到此為止，接下來由本地 AI 續弈。";
  S.comment = text;
  S.scoreText = info ? scoreLabel(info.score) : "";
  if (leaving) S.fallback = true;
  if (leaving && ENGINE_ON) preloadEngine().catch(() => {});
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
  // Test build: start fetching the engine once the player is actually playing, so it is ready when the tree ends.
  if (ENGINE_ON && !S.fallback && !lowDataConnection()) preloadEngine().catch(() => {});
  S.redUcis.push(uci);
  S.log.push({ side: "w", uci, cn, callout: "", chk: !!gives });
  S.last = { from: uci.slice(0, 2), to: uci.slice(2, 4) };
  syncChrome();
  if (caps) playCapture();
  else playClick();
  if (gives) playCheck();
  await animateMove(uci);
  S.pos.make(uci);
  bump();
  fxRedMoved(); // V5.11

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
  const replyDisc = info ? !!info.replyDiscovered : isDiscoveredCheck(S.pos, reply.slice(2, 4)); // V5.15: off-tree replies too
  const replyCheck = info ? !!info.replyIsCheck : moveGivesCheck(reply);
  if (replyCaps) parts.push("吃！");
  if (replyDisc) parts.push("閃將！");
  else if (replyCheck) parts.push("將軍！");
  S.callout = parts.join("\n");
  S.replies.push(reply);
  S.log.push({ side: "b", uci: reply, cn: replyCn, callout: S.callout, chk: !!(replyCheck || replyDisc) });
  S.last = { from: reply.slice(0, 2), to: reply.slice(2, 4) };
  syncChrome();
  if (replyCaps) playCapture();
  else playClick();
  if (replyDisc || replyCheck) playCheck();
  await animateMove(reply);
  S.pos.make(reply);
  const fxReplyTo = reply.slice(2, 4);
  const repeats = bump();
  S.log[S.log.length - 1].k = S.pos.key();

  if (terminal) {
    await finish(info.end === "red_win" ? "red_win" : info.end, info);
    return;
  }
  if (leaving) S.fallback = true;
  // Test build: off the tree, 長將 (perpetual check) is judged like the tree does. Repetition 2 = warning, 3 = the checker loses.
  const perpKind = S.fallback && repeats >= 2 ? repetitionKindNow() : "";
  if (repeats >= 3 && perpKind === "red") {
    await finish("black_win", null, { reason: "perpetual" });
    return;
  }
  if (repeats >= 3 && perpKind === "black") {
    await finish("red_win", null, { reason: "perpetual_black" });
    return;
  }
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
  if (repeats === 2 && perpKind) {
    S.comment = perpKind === "red" ? "注意：依亞洲象棋規則，禁止長將，請變著。" : "黑方連續將軍造成重複，依亞洲象棋規則，長將的一方判負。";
    toast(S.comment);
  }
  S.busy = false;
  paint();
  fxAfterMove(S.pos, { movedTo: fxReplyTo }); // V5.11: black's reply checks red (mate is handled in finish)
}

/** V5.11: red's move — 絕殺 when it mates, otherwise the small 將 seal when it checks. */
/** V5.11: let the 絕殺 seal play on the board (~1 s) before the 戰報 card covers it. Submission is not delayed. */
let fxHoldUntil = 0, fxHoldTimer = 0;
function fxHoldResult() {
  fxHoldUntil = performance.now() + 1000;
  clearTimeout(fxHoldTimer);
  fxHoldTimer = setTimeout(() => { fxHoldUntil = 0; if (S.status !== "playing") syncChrome(); }, 1010);
}
function fxRedMoved() {
  const wrap = document.querySelector(".board-wrap");
  const to = S.last ? S.last.to : "";
  if (!S.pos.legalMoves().length) {
    if (S.pos.isCheck()) { showMateFx({ wrap }); fxHoldResult(); }
    return;
  }
  if (S.pos.isCheck()) showCheckFx(S.pos, { wrap, movedTo: to });
}

async function playerMove(uci) {
  if (S.busy || S.status !== "playing" || !S.pos || !S.nodes || S.pos.side !== "w") return;
  window.__gupuMoved = true;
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
  if (R.active || S.busy || !S.nodes || !S.pos || S.status !== "playing" || S.pos.side !== "w") return;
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
  if (S.busy || !S.nodes || !S.pos || S.status !== "playing") return;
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
  gyTrack("hint_used", () => ({ level: String(S.meta.id), step: gyLimit(S.redUcis.length, 1000) }));
  S.callout = "";
  paint();
}

function onUndo() {
  if (S.busy || !S.nodes || !S.pos) return;
  if (!S.history.length) {
    toast("沒有可悔的棋。");
    return;
  }
  const snap = S.history.pop();
  const assisted = S.assisted;
  restore(snap);
  gyRunReported = false;
  S.assisted = assisted || S.assisted;
  S.usedUndo = true;
  if (S.runId) {
    retractResult(S.runId);
    S.runId = null;
    refreshLeaderboard();
    try { renderClearProgress(); } catch { /* ignore */ }
  }
  paint();
}

function onReset() {
  if (S.busy || !S.nodes || !S.puzzle) return;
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
  document.getElementById("nick-preview").textContent = dyn().nickPreview(playerLabel(region, nick));
}

function regionChipLabel(name) {
  const d = dyn();
  if (name === "江湖") return d.jianghu;
  return d.regions && d.regions[name] ? d.regions[name] : name;
}

function buildRegionChips() {
  const box = document.getElementById("region-chips");
  if (box.children.length) return;
  for (const name of REGION_CHIPS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = regionChipLabel(name);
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
  const R = res();
  if (ok) {
    manual.hidden = true;
    btn.textContent = R.copied;
    toast(R.copiedToast);
  } else {
    // Last resort: show the text so the player can long-press → 全選 → 拷貝.
    manual.value = text;
    manual.hidden = false;
    try { manual.focus({ preventScroll: true }); manual.select(); } catch { /* ignore */ }
    btn.textContent = R.copyManual;
    toast(R.copyManualToast);
  }
  btn.dataset.flash = "1";
  window.setTimeout(() => {
    delete btn.dataset.flash;
    btn.textContent = res().copyLabel;
  }, 2200);
}

// V5.10 最近挑戰 feed: read-only, loaded when the panel nears the screen (or after a run is submitted).
const RECENT_LIMIT = 6;
let recentLoading = false;
let recentLoadedAt = 0;
function recentResult(row, meta) {
  const goal = meta && meta.goal;
  const clear = row.outcome === "draw" || row.outcome === "red_win";
  const d = dyn();
  if (goal === "survive") return row.outcome === "black_win" ? { text: d.resSurvive(row.moves || 0), tone: "survive" } : { text: d.resClear, tone: "clear" };
  if (goal === "win") {
    if (row.outcome === "red_win") return { text: row.pure ? d.resMatePure : d.resMate, tone: "clear" };
    if (row.outcome === "draw") return { text: d.resDrew, tone: "draw" };
    return { text: d.resMated, tone: "loss" };
  }
  if (clear) return { text: row.pure ? d.resHoldPure : d.resHold, tone: "clear" };
  return { text: d.resTrap, tone: "loss" };
}
function timeAgo(ms) {
  const dd = Math.max(0, Date.now() - ms);
  const m = Math.floor(dd / 60000);
  const d = dyn();
  if (m < 1) return d.agoNow;
  if (m < 60) return d.agoMin(m);
  const h = Math.floor(m / 60);
  if (h < 24) return d.agoHour(h);
  const days = Math.floor(h / 24);
  if (days < 30) return d.agoDay(days);
  const dt = new Date(ms);
  return dt.getMonth() + 1 + "/" + dt.getDate();
}
async function loadRecent(force) {
  const list = document.getElementById("recent-feed");
  if (!list || recentLoading) return;
  if (!force && recentLoadedAt && Date.now() - recentLoadedAt < 60000) return;
  recentLoading = true;
  const metas = Object.values(PUZZLES);
  const byId = new Map(metas.map((m) => [m.id, m]));
  let rows = null;
  try {
    rows = await fetchRecent(metas.map((m) => m.id), 40);
  } catch {
    rows = null;
  }
  recentLoading = false;
  recentLoadedAt = Date.now();
  const items = [];
  if (!rows || !rows.length) {
    const li = document.createElement("li");
    li.className = "recent-empty";
    li.textContent = rows ? dyn().recentEmpty : dyn().recentOffline;
    items.push(li);
  } else {
    // Same player, same puzzle, same result in a row -> one line with 「×N」 (keeps the feed varied and short).
    const groups = [];
    for (const row of rows) {
      const meta = byId.get(row.puzzleId);
      const res = recentResult(row, meta);
      const key = formatPlayerLabel(row.region, row.nickname) + "|" + row.puzzleId + "|" + res.text;
      const g = groups[groups.length - 1];
      if (g && g.key === key) g.n += 1;
      else groups.push({ key, row, meta, res, n: 1 });
    }
    for (const { row, meta, res, n } of groups.slice(0, RECENT_LIMIT)) {
      const li = document.createElement("li");
      li.className = "recent-item";
      li.dataset.tone = res.tone;
      li.setAttribute("data-testid", "recent-item");
      const who = document.createElement("span");
      who.className = "rf-who";
      who.textContent = playerLabel(row.region, row.nickname) || dyn().anon;
      const what = document.createElement("span");
      what.className = "rf-what";
      const title = document.createElement("b");
      title.textContent = dyn().recentPuzzle(meta ? (i18nLang() !== "zh-TW" && i18nPuzzleText(meta.slug) ? i18nPuzzleText(meta.slug).title : meta.title) : dyn().genericPuzzle);
      const tag = document.createElement("span");
      tag.className = "rf-res";
      tag.textContent = res.text;
      what.append(title, tag);
      if (n > 1) {
        const times = document.createElement("span");
        times.className = "rf-times";
        times.textContent = "×" + n;
        what.append(times);
      }
      const when = document.createElement("time");
      when.className = "rf-when";
      when.dateTime = new Date(row.atMs).toISOString();
      when.textContent = timeAgo(row.atMs);
      li.append(who, what, when);
      items.push(li);
    }
  }
  list.replaceChildren(...items);
  list.dataset.loaded = rows ? "1" : "0";
}
function wireRecent() {
  const list = document.getElementById("recent-feed");
  if (!list) return;
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        loadRecent();
      }
    }, { rootMargin: "600px 0px" });
    io.observe(list);
  } else {
    setTimeout(() => loadRecent(), 2500);
  }
}

const wrap = board.closest(".board-wrap") || board;

function wire() {
  const TAP_SLOP = 10; // px
  const SCROLL_SLOP = 4; // px
  const isScrollGesture = (event) => {
    if (!ptr) return false;
    if (Math.abs(event.clientX - ptr.x) > TAP_SLOP || Math.abs(event.clientY - ptr.y) > TAP_SLOP) return true;
    if (Math.abs(window.scrollY - ptr.scrollY) > SCROLL_SLOP) return true;
    return false;
  };
  wrap.addEventListener("pointerdown", (event) => {
    if (R.active || S.busy || !S.nodes || !S.pos || S.status !== "playing") return;
    const hit = event.target.closest ? event.target.closest("[data-sq]") : null;
    if (!hit) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    unlockAudio();
    const sq = hit.dataset.sq;
    const piece = S.pos.pieceAtSq(sq);
    const mine = !!(piece && pieceColor(piece) === "w" && S.pos.side === "w");
    const touch = event.pointerType === "touch" || event.pointerType === "pen";
    ptr = {
      id: event.pointerId,
      sq,
      x: event.clientX,
      y: event.clientY,
      scrollY: window.scrollY,
      mine,
      touch,
      scrolled: false,
      dragging: false,
    };
    // 觸控且不是自己的棋子：不 preventDefault、不捕捉指標，讓瀏覽器自由捲動頁面
    if (!touch || mine) {
      event.preventDefault();
      try { wrap.setPointerCapture(event.pointerId); } catch { /* ignore */ }
    }
  });
  wrap.addEventListener("pointermove", (event) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    if (!ptr.mine) {
      if (!ptr.scrolled && isScrollGesture(event)) ptr.scrolled = true;
      return;
    }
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
  const onScrollDuringTouch = () => {
    if (ptr && ptr.touch && Math.abs(window.scrollY - ptr.scrollY) > SCROLL_SLOP) ptr.scrolled = true;
  };
  window.addEventListener("scroll", onScrollDuringTouch, { passive: true });
  window.addEventListener("pointerup", (event) => {
    if (!ptr || event.pointerId !== ptr.id) return;
    const start = ptr.sq;
    const dragging = ptr.dragging;
    const mine = ptr.mine;
    const scrolled = ptr.scrolled || (!mine && isScrollGesture(event)) || (ptr.touch && Math.abs(window.scrollY - ptr.scrollY) > SCROLL_SLOP);
    ptr = null;
    clearGhost();
    if (dragging) {
      const dest = clientToSquare(event.clientX, event.clientY);
      if (dest) tryMove(start, dest);
      else paint();
      return;
    }
    if (scrolled) {
      paint();
      return;
    }
    handleTap(start);
  });
  window.addEventListener("pointercancel", (event) => {
    if (!ptr || (event && event.pointerId !== ptr.id)) return;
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
  document.getElementById("rules-open").addEventListener("click", () => {
    document.getElementById("rules-modal").hidden = false;
  });
  document.getElementById("rules-close").addEventListener("click", () => {
    document.getElementById("rules-modal").hidden = true;
  });
  document.getElementById("rules-modal").addEventListener("click", (event) => {
    if (event.target.id === "rules-modal") document.getElementById("rules-modal").hidden = true;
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
  document.getElementById("result-next").addEventListener("click", goNextPuzzle); // V5.15
  document.getElementById("result-codex").addEventListener("click", openCodex);
  const dismissResult = () => {
    S.resultDismissed = true;
    document.getElementById("result").hidden = true;
  };
  document.getElementById("result-close").addEventListener("click", dismissResult);
  document.getElementById("result").addEventListener("click", (event) => {
    if (event.target.id === "result") dismissResult();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!document.getElementById("rules-modal").hidden) {
      document.getElementById("rules-modal").hidden = true;
      return;
    }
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
  const res = await fetch(new URL(meta.tree + "?v=v5.9.3", document.baseURI));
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

// V5.9.3: per-puzzle video links. Main-screen button follows the current puzzle; every 古譜書庫 row links its own puzzle.
// V5.9.3: metaArg lets the links be set before the puzzle tree has loaded (slow networks saw the placeholder links).
function syncVideoLinks(metaArg) {
  const meta = metaArg || S.meta;
  const main = document.getElementById("main-yt");
  if (main && meta) {
    const v = videoLinkOf(meta);
    main.href = v.url;
    main.textContent = v.mainLabel;
    main.dataset.exact = v.exact ? "1" : "0";
    main.setAttribute("aria-label", v.mainLabel + "（YouTube，另開新分頁）");
  }
  const ig = document.getElementById("main-ig");
  if (ig) ig.href = CHANNEL.instagram;
  for (const a of document.querySelectorAll("a.card-video[data-video-puzzle]")) {
    const meta = PUZZLES[a.dataset.videoPuzzle];
    if (!meta) continue;
    const v = videoLinkOf(meta);
    a.href = v.url;
    a.textContent = v.listLabel;
    a.dataset.exact = v.exact ? "1" : "0";
    a.setAttribute("aria-label", "《" + meta.title + "》" + v.listLabel + "（YouTube，另開新分頁）");
  }
}

// V5.20.2: 「回 IG 貼文留言討論」 (main screen under the video bar + result modal), only for puzzles with igUrl.
function syncIgPost(metaArg) {
  const meta = metaArg || S.meta;
  const url = igPostOf(meta);
  for (const id of ["ig-post", "result-ig-post"]) {
    const a = document.getElementById(id);
    if (!a) continue;
    a.hidden = !url;
    if (url) {
      a.href = url;
      a.setAttribute("aria-label", "回 IG 貼文留言討論" + (meta && meta.title ? "：《" + meta.title + "》" : "") + "（Instagram，另開新分頁）");
    } else {
      a.removeAttribute("href");
    }
  }
}

// V5.9.4: per-puzzle 典故 card. Collapsed by default; the toggle sits on the subtitle line (no layout cost).
function syncDiangu(slug) {
  const d = DIANGU[slug];
  const card = document.getElementById("diangu-card");
  const btn = document.getElementById("diangu-toggle");
  if (!card || !btn) return;
  if (!d) { card.hidden = true; btn.hidden = true; return; }
  btn.hidden = false;
  document.getElementById("diangu-source").textContent = d.source;
  document.getElementById("diangu-story").textContent = d.story;
  card.dataset.puzzle = slug;
}
function setDianguOpen(open) {
  const card = document.getElementById("diangu-card");
  const btn = document.getElementById("diangu-toggle");
  if (!card || !btn) return;
  card.hidden = !open;
  btn.setAttribute("aria-expanded", open ? "true" : "false");
  btn.classList.toggle("open", open);
}
function wireDiangu() {
  const btn = document.getElementById("diangu-toggle");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const card = document.getElementById("diangu-card");
    setDianguOpen(card.hidden);
  });
}

function syncLibrary() {
  for (const card of document.querySelectorAll("[data-puzzle]")) {
    const on = card.dataset.puzzle === S.slug;
    card.classList.toggle("active", on);
    card.setAttribute("aria-pressed", on ? "true" : "false");
    const tag = card.querySelector("span");
    if (tag) tag.textContent = on ? "挑戰中" : "點我挑戰";
  }
  // SEO: the bare site URL (no ?puzzle=) keeps the page's own <title> / description from index.html;
  // a specific puzzle (?puzzle=…, or after switching puzzles) still shows 「古譜一殺｜<局名>」 and its own description.
  let bareSite = false;
  try {
    bareSite = !new URLSearchParams(location.search).has("puzzle");
  } catch {
    bareSite = false;
  }
  if (!bareSite) document.title = "古譜一殺｜" + S.meta.title;
  board.setAttribute("aria-label", S.meta.title + "棋盤");
  const desc = document.querySelector('meta[name="description"]');
  if (!bareSite && desc && S.puzzle) desc.setAttribute("content", "古譜一殺：" + S.meta.title + "互動殘局。" + S.puzzle.goal);
}

let switching = false;

/** V5.25: show the opening pieces immediately from the embedded startFen, without waiting for the tree JSON. */
function paintOpening(meta) {
  if (!meta || !meta.startFen) return;
  const samePuzzle = S.slug === meta.slug && S.puzzle && S.puzzle.startFen;
  S.slug = meta.slug;
  S.meta = meta;
  if (!samePuzzle) S.puzzle = { startFen: meta.startFen, goal: "", blocked: [] };
  S.pos = new Position(meta.startFen);
  S.startKey = S.pos.key();
  S.selected = null;
  S.legal = [];
  S.last = null;
  S.hint = null;
  renderBoard();
}

async function selectPuzzle(slug, { initial = false } = {}) {
  const meta = PUZZLES[slug];
  if (!meta || switching) return false;
  if (initial) syncVideoLinks(meta); // V5.9.3: right link/label before the tree fetch finishes
  if (initial) syncIgPost(meta);
  if (R.active && !(slug === S.slug && S.puzzle)) closeReview();
  if (!initial && slug === S.slug && S.puzzle && S.nodes) {
    syncUrl(slug);
    return true;
  }
  if (S.busy) {
    toast("黑方還在想，等這手走完再換棋局。");
    return false;
  }
  const prev = !initial && S.nodes ? { slug: S.slug, meta: S.meta, puzzle: S.puzzle, nodes: S.nodes, pos: S.pos } : null;
  switching = true;
  S.nodes = null; // block moves while the opening preview is showing and the tree is still loading
  // Paint the new opening at once so a puzzle switch never leaves an empty or stale board.
  if (meta.startFen) paintOpening(meta);
  let tree;
  try {
    tree = await loadTree(meta);
  } catch {
    switching = false;
    if (prev) {
      S.slug = prev.slug;
      S.meta = prev.meta;
      S.puzzle = prev.puzzle;
      S.nodes = prev.nodes;
      S.pos = prev.pos;
      paint();
    }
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
  syncVideoLinks();
  syncIgPost();
  syncDiangu(slug);
  applyPageI18n({ slug });
  if (!initial) setDianguOpen(false); // V5.9.4: each puzzle starts with its 典故 collapsed
  renderCodex();
  paint();
  switching = false;
  gyTrack("puzzle_open", () => ({ level: String(S.meta.id) }));
  // Clear the old puzzle's numbers right away so nobody reads 七星聚會 stats under 蚯蚓降龍.
  const top = document.getElementById("global-top");
  if (top && !initial) {
    top.textContent = dyn().topLoading;
    top.dataset.state = "loading";
  }
  refreshLeaderboard();
  return true;
}


/* ===================== V5.5 覆盤／看解說（2026-12-14 起對所有人開放；?review=1 仍可用） ===================== */
// 2026-12-14: gate removed (Ray「開放」) — review is open to everyone; ?review=1 stays harmless.
const REVIEW_FLAG = true;
const reviewCache = new Map();
const TONE_COLOR = { good: "#3f8f52", bad: "#c4372c", warn: "#b5821f", plain: "#b98a45" };

async function loadReview(meta) {
  if (!meta.review) return null;
  if (reviewCache.has(meta.slug)) return reviewCache.get(meta.slug);
  const res = await fetch(new URL(meta.review + "?v=v5.9.3", document.baseURI));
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
  if (S.perp) return "長將作負：一將再將，局面重複三次。";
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
    const _lang = i18nLang();
    b.textContent = (_lang !== "zh-TW" && L.i18n && L.i18n[_lang] && L.i18n[_lang].short) || L.short;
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
    const _rl = i18nLang();
    const _locNote = (_rl !== "zh-TW" && p.noteI18n && p.noteI18n[_rl]) || p.note;
    comment.textContent = _locNote || autoComment(p);
    comment.dataset.layer = _locNote ? "1" : "2";
  } else {
    const _rl = i18nLang();
    const _li = _rl !== "zh-TW" && L.i18n ? L.i18n[_rl] : null;
    $("rv-ply").textContent = _rl === "en" ? "Start" : _rl === "vi" ? "Khai cuộc" : _rl === "zh-CN" ? "开局" : "開局";
    $("rv-cn").textContent = (_li && _li.title) || L.title;
    tag.hidden = true;
    tag.textContent = "";
    $("rv-eval").textContent = "";
    comment.textContent = (_li && _li.intro) || L.intro || (L.kind === "mine" ? "你剛剛下的這一局，從第一手開始逐步覆盤。" : S.puzzle.goal);
    comment.dataset.layer = ((_li && _li.intro) || L.intro) ? "1" : "2";
  }
  const _rl2 = i18nLang();
  const _li2 = _rl2 !== "zh-TW" && L.i18n ? L.i18n[_rl2] : null;
  const _endTxt = (_li2 && _li2.end) || L.endText;
  const _titleTxt = (_li2 && _li2.title) || L.title;
  const atEnd = R.idx === L.plies.length;
  const end = $("rv-end");
  end.hidden = !(atEnd && _endTxt);
  end.textContent = atEnd ? _endTxt : "";
  $("rv-progress").textContent = _titleTxt + "・" + R.idx + " / " + L.plies.length + (_rl2 === "en" ? " ply" : _rl2 === "vi" ? " nước" : " 手");
  $("rv-first").disabled = R.idx === 0;
  $("rv-prev").disabled = R.idx === 0;
  $("rv-next").disabled = atEnd;
  for (const b of document.querySelectorAll("#rv-lines .rv-chip")) b.setAttribute("aria-pressed", b.dataset.line === L.id ? "true" : "false");
  const box = $("rv-branch");
  const btns = $("rv-branch-btns");
  btns.replaceChildren();
  box.hidden = !br;
  if (br) {
    const _brLang = i18nLang();
    $("rv-branch-title").textContent = (_brLang !== "zh-TW" && br.titleI18n && br.titleI18n[_brLang]) || br.title || "這裡有 " + br.options.length + " 條路";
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
      s.textContent = (_brLang !== "zh-TW" && o.outcomeI18n && o.outcomeI18n[_brLang]) || o.outcome;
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
/** V5.11: review stepped forward onto a checking / mating ply. */
function fxReviewPly(p) {
  if (!p || !R.pos) return;
  const wrap = document.querySelector(".board-wrap");
  if (p.mate) showMateFx({ wrap });
  else if (p.check || R.pos.isCheck()) showCheckFx(R.pos, { wrap, flip: !!R.flipped, movedTo: p.uci ? p.uci.slice(2, 4) : "" });
}

function reviewStep(delta) {
  const L = R.line;
  const n = R.idx + delta;
  if (n < 0 || n > L.plies.length) return false;
  R.idx = n;
  if (delta > 0) reviewSound(L.plies[n - 1]);
  paintReview();
  if (delta > 0) fxReviewPly(L.plies[n - 1]); // V5.11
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
  markReviewOpened();
  R.flipped = false;
  S.resultDismissed = true;
  document.getElementById("result").hidden = true;
  document.getElementById("review").hidden = false;
  renderReviewChips();
  const want = R.lines.find((x) => x.id === lineId) || R.lines[0];
  selectReviewLine(want.id, 0);
  syncChrome();
  scrollReviewTop();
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
  const bootMeta = PUZZLES[slugFromSearch(location.search)] || PUZZLES[DEFAULT_SLUG];
  paintOpening(bootMeta);
  loadTree(bootMeta).catch(() => {});
  try { preloadThemeAssets(getTheme()).catch(() => {}); } catch { /* theme assets are a paint hint */ }
  wire();
  wireReview();
  wireScrollHint();
  wireDiangu();
  wireRecent();
  wireEnginePlaque();
  for (const card of document.querySelectorAll("[data-puzzle]")) {
    card.addEventListener("click", async () => {
      unlockAudio();
      const ok = await selectPuzzle(card.dataset.puzzle);
      if (ok) {
        beginProgrammaticScroll();
        // V5.9.3: on phones land at the top like a fresh load (centering the board left short / IG in-app screens
        // ~100-150px down, which hid the hint); desktop keeps the old centring.
        if (scrollHintMobile()) landTopAfterSwitch();
        else document.querySelector(".board-wrap").scrollIntoView({ behavior: MOTION ? "auto" : "smooth", block: "center" });
        // V5.9.3: the switch scrolls the page (often past 24px and back), which used to hide the hint for good.
        settleProgrammaticScroll(() => resetScrollHintForPuzzle());
      }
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
  syncVideoLinks(PUZZLES[slugFromSearch(location.search)]);
  syncIgPost(PUZZLES[slugFromSearch(location.search)]);
  syncDiangu(slugFromSearch(location.search)); // V5.9.3: library links correct even if the tree fails to load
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

/* ===================== V5.8 引擎全盤演算 plaque ===================== */
let ENGINE_STATS = null;
const fmtNum = (n) => Number(n).toLocaleString("en-US");
function engineStat() { return ENGINE_STATS && S.slug ? ENGINE_STATS[S.slug] || null : null; }
async function loadEngineStats() {
  try {
    const res = await fetch(new URL("./data/engine_stats.json?v=v5.38", document.baseURI));
    if (!res.ok) return;
    ENGINE_STATS = (await res.json()).puzzles || null;
    paintEnginePlaque();
  } catch { /* the plaque is a bonus: stay hidden if the stats can't load */ }
}
function paintEnginePlaque() {
  const wrap = document.getElementById("engine-wrap");
  if (!wrap) return;
  const st = engineStat();
  if (!st) { wrap.hidden = true; return; }
  const langKey = S.slug + "|" + i18nLang();
  if (wrap.dataset.slug === langKey && !wrap.hidden) return;
  wrap.dataset.slug = langKey;
  const dd = dyn();
  const label = document.querySelector("#engine-plaque .ep-label");
  if (label) label.textContent = dd.epLabel;
  const nums = document.querySelector("#engine-plaque .ep-nums");
  if (nums) {
    const bPos = document.getElementById("ep-pos");
    const bMv = document.getElementById("ep-mv");
    const bErr = document.getElementById("ep-err");
    bPos.textContent = fmtNum(st.positions);
    bMv.textContent = fmtNum(st.redMoves);
    bErr.textContent = st.errors === 0 ? dd.epErr0 : dd.epErrN(fmtNum(st.errors));
    nums.replaceChildren(bPos, dd.epPos, bMv, dd.epMv, bErr);
  }
  document.getElementById("ep-hl").textContent = engineHighlightText(st);
  const ul = document.getElementById("ep-detail");
  ul.replaceChildren(...engineDetailTexts(st).map((t) => { const li = document.createElement("li"); li.textContent = t; return li; }));
  const btn = document.getElementById("engine-plaque");
  btn.setAttribute("aria-expanded", "false");
  document.getElementById("engine-detail").hidden = true;
  wrap.hidden = false;
}
function wireEnginePlaque() {
  const btn = document.getElementById("engine-plaque");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const d = document.getElementById("engine-detail");
    const open = d.hidden;
    d.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    setTimeout(() => { try { updateScrollHint(); } catch { /* hint not wired yet */ } }, 50);
  });
  loadEngineStats();
}
function fillResultEngine() {
  const el = document.getElementById("result-engine");
  const st = engineStat();
  if (!el) return;
  el.hidden = !st;
  if (!st) { el.textContent = ""; return; }
  el.textContent = S.offTree
    ? res().engineOffTree(fmtNum(st.redMoves))
    : res().engineInTree(fmtNum(st.redMoves));
}

/* ===================== V5.5.1 手機往下滑提示 → V5.7 每次載入都提示 =====================
 * V5.7: the hint no longer depends on a one-time localStorage flag. It shows on every page load (returning
 * visitors too) while something below the controls is still out of view, hides for this page view once the
 * player scrolls past 24px or taps it (tap = smooth scroll down), and stops appearing only after the player
 * has opened 覆盤 once. The old V5.5.1 key "gupu.scrollHintSeen" is ignored. */
const REVIEW_OPENED_KEY = "gupu.reviewOpened";
const scrollHintMobile = () => window.matchMedia("(max-width: 600px)").matches;
let scrollHintDone = false; // hidden for this page view (scrolled / tapped / review opened)
let scrollHintProgrammatic = false; // V5.9.3: true while a puzzle switch scrolls the page by itself
let scrollHintSettleTimer = 0;
function beginProgrammaticScroll() { scrollHintProgrammatic = true; }
/** Calls fn once scrolling has stopped (no scroll event for 180 ms), or after 2.5 s at most. */
function settleProgrammaticScroll(fn) {
  const start = Date.now();
  let last = Date.now();
  const onScroll = () => { last = Date.now(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  clearInterval(scrollHintSettleTimer);
  scrollHintSettleTimer = setInterval(() => {
    if (Date.now() - start < 450 || (Date.now() - last < 180 && Date.now() - start < 2500)) return;
    clearInterval(scrollHintSettleTimer);
    window.removeEventListener("scroll", onScroll);
    scrollHintProgrammatic = false;
    fn();
  }, 60);
}
let switchLandToken = 0;
/**
 * V5.9.3: phones land at the top after a library switch. Jump instantly (no smooth animation), and keep the jump
 * while the new puzzle's layout settles: when the page gets shorter (WebKit) or images/fonts finish loading, the
 * browser can drop or clamp the position and leave the page down in the library, where the hint stays hidden.
 * Stops as soon as the player touches, wheels or presses a key, or after ~1.6 s.
 */
function landTopAfterSwitch() {
  const token = ++switchLandToken;
  let stop = false;
  const evs = ["touchstart", "wheel", "keydown", "pointerdown"];
  const onUser = () => { stop = true; cleanup(); };
  const cleanup = () => { for (const e of evs) window.removeEventListener(e, onUser, true); };
  for (const e of evs) window.addEventListener(e, onUser, { capture: true, passive: true });
  const jump = () => { if (window.scrollY !== 0) window.scrollTo({ top: 0, behavior: "auto" }); };
  jump();
  requestAnimationFrame(jump);
  for (const ms of [80, 200, 400, 700, 1100, 1600]) setTimeout(() => { if (!stop && token === switchLandToken) jump(); }, ms);
  setTimeout(cleanup, 1700);
}
/** V5.9.3: after switching puzzle, show the hint again like a fresh load (if near the top and more below). */
function resetScrollHintForPuzzle() {
  scrollHintDone = false;
  updateScrollHint();
  setTimeout(updateScrollHint, 400);
}
let reviewOpenedMem = false;
function reviewOpened() {
  try { return localStorage.getItem(REVIEW_OPENED_KEY) === "1"; } catch { return reviewOpenedMem; }
}
function markReviewOpened() {
  reviewOpenedMem = true;
  scrollHintDone = true;
  try { localStorage.setItem(REVIEW_OPENED_KEY, "1"); } catch { /* storage blocked: remember for this page only */ }
  const el = document.getElementById("scroll-hint");
  if (el) el.hidden = true;
}
function hideScrollHint() {
  scrollHintDone = true;
  const el = document.getElementById("scroll-hint");
  if (el) el.hidden = true;
}
/** Keep the pill inside the visible part of the screen (in-app browsers can have a shorter visual viewport),
 * and off the controls / 覆盤 button / goal line: if the bottom position would cover one of them, the pill
 * moves up to sit on the board's bottom frame edge (same spot it has on short screens). */
function placeScrollHint(el) {
  const vv = window.visualViewport;
  let lift = 0;
  if (vv) lift = Math.max(0, window.innerHeight - (vv.height + vv.offsetTop));
  el.style.top = "";
  el.style.bottom = "calc(" + Math.round(lift + 14) + "px + env(safe-area-inset-bottom))";
  const pill = el.firstElementChild || el;
  const anim = pill.style.animation;
  pill.style.animation = "none"; // measure without the bounce offset
  const r = el.getBoundingClientRect();
  const hit = [".controls", ".video-bar", "#review-open", "#goal"].some((sel) => {
    const t = document.querySelector(sel);
    if (!t || t.hidden) return false;
    const q = t.getBoundingClientRect();
    return q.height > 0 && r.bottom > q.top - 4 && r.top < q.bottom + 4 && r.right > q.left && r.left < q.right;
  });
  const board = document.querySelector(".board-wrap");
  if (hit && board) {
    const bb = board.getBoundingClientRect().bottom;
    const top = Math.round(bb - r.height + 15);
    if (top > 0 && top + r.height < window.innerHeight) { el.style.top = top + "px"; el.style.bottom = "auto"; }
  }
  pill.style.animation = anim;
  const r2 = el.getBoundingClientRect();
  const onPiece = [...document.querySelectorAll("#board [data-piece-sq]")].some((p) => { const q = p.getBoundingClientRect(); return q.bottom > r2.top && q.top < r2.bottom && q.right > r2.left && q.left < r2.right; });
  // V5.17.1: the pill is a button ("往下滑…"); it must always take the tap, even when it overlaps a piece.
  // (Previously it fell through to the board here, so on many phones the visible pill did nothing when tapped.)
  pill.style.pointerEvents = "auto";
  el.dataset.onPiece = onPiece ? "1" : "0";
}
function updateScrollHint() {
  const el = document.getElementById("scroll-hint");
  if (!el) return;
  if (R.active) markReviewOpened();
  // V5.15: 不再因為「曾經開過覆盤」就永久隱藏；每次新開頁面在頂端都正常顯示（與江湖對弈頁一致）。
  if (scrollHintDone) { el.hidden = true; return; }
  if (window.scrollY > 24) { if (scrollHintProgrammatic) { el.hidden = true; return; } hideScrollHint(); return; }
  const overlayOpen = ["nick-modal", "result", "codex-modal", "rules-modal"].some((id) => { const o = document.getElementById(id); return o && !o.hidden; });
  // "more below": something under the controls (覆盤 button, goal line, library) is still out of view
  const ctl = document.querySelector(".controls");
  const vv = window.visualViewport;
  const viewBottom = window.scrollY + (vv ? Math.min(window.innerHeight, vv.height + vv.offsetTop) : window.innerHeight);
  const moreBelow = document.documentElement.scrollHeight > viewBottom + 8;
  const show = scrollHintMobile() && moreBelow && !overlayOpen && !R.active;
  el.hidden = !show;
  if (show) placeScrollHint(el);
}
function wireScrollHint() {
  const el = document.getElementById("scroll-hint");
  if (!el) return;
  el.style.pointerEvents = "none";
  const pill = el.querySelector(".scroll-hint-pill");
  if (pill) {
    pill.style.pointerEvents = "auto";
    pill.style.cursor = "pointer";
    pill.setAttribute("role", "button");
    pill.addEventListener("click", () => {
      hideScrollHint();
      const ctl = document.querySelector(".controls");
      const top = ctl ? Math.max(0, ctl.getBoundingClientRect().top + window.scrollY - 8) : window.innerHeight * 0.8;
      window.scrollTo({ top, behavior: MOTION ? "auto" : "smooth" });
    });
  }
  window.addEventListener("scroll", () => {
    if (scrollHintProgrammatic) updateScrollHint();
    else if (!scrollHintDone && window.scrollY > 24) hideScrollHint();
    else updateScrollHint();
  }, { passive: true });
  window.addEventListener("resize", updateScrollHint, { passive: true });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateScrollHint, { passive: true });
    window.visualViewport.addEventListener("scroll", updateScrollHint, { passive: true });
  }
  window.addEventListener("pageshow", (e) => { if (e.persisted) { scrollHintDone = false; updateScrollHint(); } });
  // overlays opening / closing and review mode change whether the hint may show
  const mo = new MutationObserver(() => updateScrollHint());
  for (const id of ["nick-modal", "result", "codex-modal", "rules-modal"]) { const o = document.getElementById(id); if (o) mo.observe(o, { attributes: true, attributeFilter: ["hidden"] }); }
  mo.observe(document.getElementById("game"), { attributes: true, attributeFilter: ["data-review"] });
  setTimeout(updateScrollHint, 400);
  setTimeout(updateScrollHint, 1500);
}
function isMobileLayout() { return window.matchMedia("(max-width: 600px)").matches; }
/** Review on phones: put the board top at the top of the screen so board + commentary + controls share one screen. */
function scrollReviewTop() {
  const wrap = document.querySelector(".board-wrap");
  if (!isMobileLayout()) { board.scrollIntoView({ behavior: MOTION ? "auto" : "smooth", block: "start" }); return; }
  const top = wrap.getBoundingClientRect().top + window.scrollY - 4;
  window.scrollTo({ top: Math.max(0, top), behavior: MOTION ? "auto" : "smooth" });
}
let resultWasShown = false;
function revealResultCard() {
  const overlay = document.getElementById("result");
  const shown = overlay && !overlay.hidden;
  if (shown && !resultWasShown) {
    const report = overlay.querySelector(".report");
    if (report) report.scrollTop = 0;
    overlay.scrollTop = 0;
    // phones: bring the board to the top behind the 戰報, so closing it lands on the board + 覆盤 button
    if (isMobileLayout()) {
      const wrap = document.querySelector(".board-wrap");
      const top = wrap.getBoundingClientRect().top + window.scrollY - 4;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    }
  }
  resultWasShown = !!shown;
}


/* ===================== V5.15 戰報彈窗「挑戰下一局」：一盤接一盤 ===================== */
function libraryOrder() {
  const slugs = [...document.querySelectorAll(".card[data-puzzle]")].map((c) => c.dataset.puzzle).filter((s) => PUZZLES[s]);
  return slugs.length ? slugs : Object.keys(PUZZLES);
}
function clearedSlugs() {
  const done = new Set();
  let runs = [];
  try { runs = readRuns(); } catch { runs = []; }
  for (const r of runs) {
    const id = r.puzzleId || "qixing-juhui";
    const meta = Object.values(PUZZLES).find((p) => p.id === id);
    if (!meta) continue;
    // 破局：紅先勝只算將死（red_win）；其餘局 red_win 或守和（draw）。
    if (r.outcome === "red_win" || (r.outcome === "draw" && meta.goal !== "win" && meta.goal !== "survive")) done.add(meta.slug);
  }
  return done;
}
function pickNextPuzzle() {
  const order = libraryOrder();
  const i = Math.max(0, order.indexOf(S.slug));
  const after = order.slice(i + 1).concat(order.slice(0, i)); // 依關卡清單順序，最後一關循環回第一關
  if (!after.length) return null;
  const done = clearedSlugs();
  return after.find((s) => !done.has(s)) || after[0];
}
function syncNextPuzzleButton() {
  const btn = document.getElementById("result-next");
  if (!btn) return;
  const next = pickNextPuzzle();
  btn.hidden = !next;
  if (next) {
    btn.dataset.next = next;
    const pt = i18nPuzzleText(next);
    const nt = i18nLang() !== "zh-TW" && pt ? pt.title : PUZZLES[next].title;
    btn.textContent = res().nextBtn(nt);
  }
}
async function goNextPuzzle() {
  const btn = document.getElementById("result-next");
  const next = (btn && btn.dataset.next) || pickNextPuzzle();
  document.getElementById("result").hidden = true;
  S.resultDismissed = true;
  if (!next) return;
  await selectPuzzle(next);
  window.scrollTo({ top: 0, behavior: "auto" });
}


/* ===================== V5.18 破關進度「已破 X／N 局」 ===================== */
const CLEARED_KEY = "gupu-yisha:cleared";
const sessionCleared = new Set(); // used when localStorage is unavailable
const PROGRESS_TEXT = {
  "zh-TW": { label: (x, n) => "已破 " + x + "／" + n + " 局", done: "已破局" },
  "zh-CN": { label: (x, n) => "已破 " + x + "／" + n + " 局", done: "已破局" },
  en: { label: (x, n) => "Cleared " + x + "/" + n, done: "Cleared" },
  vi: { label: (x, n) => "Đã phá " + x + "/" + n + " ván", done: "Đã phá" },
};
/** Only puzzles that can be cleared count (紅先黑勝 goal "survive" puzzles are excluded). */
function clearableSlugs() {
  return Object.values(PUZZLES).filter((p) => p.goal !== "survive").map((p) => p.slug);
}
function readClearedStore() {
  try {
    const v = JSON.parse(localStorage.getItem(CLEARED_KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
/** Monotonic set: union of the stored set, this session's clears and clearedSlugs(); never shrinks. */
function clearedProgressSet() {
  const ok = new Set(clearableSlugs());
  const all = new Set([...readClearedStore(), ...sessionCleared, ...clearedSlugs()].filter((x) => ok.has(x)));
  for (const x of all) sessionCleared.add(x);
  try { localStorage.setItem(CLEARED_KEY, JSON.stringify([...all])); } catch { /* storage unavailable */ }
  return all;
}
function renderClearProgress() {
  const lib = document.querySelector("details.library");
  const summary = lib && lib.querySelector(":scope > summary");
  if (!summary) return;
  let title = summary.querySelector(".library-title");
  if (!title) {
    title = document.createElement("span");
    title.className = "library-title";
    title.textContent = summary.textContent.trim();
    summary.textContent = "";
    summary.append(title);
  }
  let box = summary.querySelector(".clear-progress");
  if (!box) {
    box = document.createElement("span");
    box.className = "clear-progress";
    box.setAttribute("data-testid", "clear-progress");
    const t = document.createElement("span");
    t.className = "clear-progress-text";
    const bar = document.createElement("span");
    bar.className = "clear-progress-bar";
    bar.setAttribute("aria-hidden", "true");
    bar.append(document.createElement("span"));
    box.append(t, bar);
    summary.append(box);
  }
  const done = clearedProgressSet();
  const total = clearableSlugs();
  const x = total.filter((sl) => done.has(sl)).length;
  const lang = i18nLang();
  const txt = PROGRESS_TEXT[lang] || PROGRESS_TEXT["zh-TW"];
  box.querySelector(".clear-progress-text").textContent = txt.label(x, total.length);
  box.querySelector(".clear-progress-bar > span").style.width = (total.length ? Math.round((x / total.length) * 100) : 0) + "%";
  box.dataset.cleared = String(x);
  box.dataset.total = String(total.length);
  for (const card of document.querySelectorAll(".card[data-puzzle]")) {
    // V5.18: cleared state as a class; the check mark itself is drawn by CSS ::before on the title,
    // so later text re-renders (language / card state) never wipe it.
    card.classList.toggle("is-cleared", done.has(card.dataset.puzzle));
  }
}
try { renderClearProgress(); } catch { /* progress is decorative; never block the game */ }

/* V5.17b: re-render dynamic JS text when the player switches language. */
window.addEventListener("gupu:langchange", () => {
  try {
    const topNow = document.getElementById("global-top");
    if (topNow && topNow.dataset.state === "loading") topNow.textContent = dyn().topLoading;
    const recentNow = document.getElementById("recent-feed");
    const recentPh = recentNow && recentNow.querySelector("li.recent-empty");
    if (recentPh && !recentNow.dataset.loaded && /^(載入中…|加载中…|Loading…|Đang tải…)$/.test(recentPh.textContent.trim())) recentPh.textContent = dyn().recentLoading;
    for (const b of document.querySelectorAll("#region-chips button[data-region]")) b.textContent = regionChipLabel(b.dataset.region);
    const fb = document.getElementById("fallback-badge");
    if (fb) fb.textContent = dyn().fallbackBadge;
    if (S.meta && S.meta.codex) renderCodex();
    if (S.puzzle) paint();
    if (S.status !== "playing") { fillResult(); syncNextPuzzleButton(); }
    localizeResultChrome();
    refreshLeaderboard();
    loadRecent(true);
    try { renderClearProgress(); } catch { /* ignore */ }
  } catch { /* never break the game over a label refresh */ }
});
setTimeout(() => {
  try {
    const topInit = document.getElementById("global-top");
    if (topInit && topInit.dataset.state === "loading") topInit.textContent = dyn().topLoading;
    const recentInit = document.getElementById("recent-feed");
    const recentInitPh = recentInit && recentInit.querySelector("li.recent-empty");
    if (recentInitPh && !recentInit.dataset.loaded && recentInitPh.textContent.trim() === "載入中…") recentInitPh.textContent = dyn().recentLoading;
    for (const b of document.querySelectorAll("#region-chips button[data-region]")) b.textContent = regionChipLabel(b.dataset.region);
    const fb = document.getElementById("fallback-badge");
    if (fb) fb.textContent = dyn().fallbackBadge;
    if (S.meta && S.meta.codex) renderCodex();
    if (S.puzzle) paint();
    refreshLeaderboard();
  } catch { /* ignore */ }
}, 0);

// V5.23: 9-theme board switcher & stats modal
initThemeUI();
window.addEventListener("gupu:themechange", () => {
  try { renderBoard(); } catch {} // V5.23.1: was render() (undefined) -> index pieces never re-rendered on theme switch
});
