/**
 * V5.23: 9-theme board & full-page theme switcher ("換棋盤") shared by index.html and duiyi.html.
 * - Default "classic" fetches ZERO files under assets/themes/.
 * - Theme choice persists in localStorage ("gupu_board_theme") and can be overridden via ?theme=<id>.
 * - Dispatches "gupu:themechange" so app.js / duiyi.js re-render SVG piece discs immediately.
 * - V5.23.1: atomic switch — a not-yet-loaded theme is fully preloaded + decoded (images kept in memory)
 *   while the modal stays open with a "載入中…" card state; only then data-theme flips and the modal closes.
 */
import { getLang, onLangChange } from "./i18n.js?v=v5.23";

export const STORAGE_KEY = "gupu_board_theme";
export const DEFAULT_THEME = "classic";
export const ASSET_VER = "v5.23";

export const THEMES = [
  {
    id: "classic",
    metaColor: "#1a120c",
    thumb: "./assets/v5/board-frame.svg?v=v5.2",
    name: { "zh-TW": "經典核桃木", "zh-CN": "经典核桃木", en: "Classic Walnut", vi: "Gỗ óc chó cổ điển" },
    tag:  { "zh-TW": "預設實木",   "zh-CN": "默认实木",   en: "Default",        vi: "Mặc định" },
  },
  {
    id: "starwars",
    metaColor: "#14263b",
    // V5.23 Batch 1: 14 individual AI-engraved piece images in assets/themes/starwars/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/starwars/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "星戰星艦甲板", "zh-CN": "星战星舰甲板", en: "Starship Deck", vi: "Boong tàu vũ trụ" },
    tag:  { "zh-TW": "科幻電漿",     "zh-CN": "科幻电浆",     en: "Sci-Fi",        vi: "Khoa học viễn tưởng" },
  },
  {
    id: "ink",
    metaColor: "#141916",
    // V5.23 Batch 1: 14 individual AI-engraved piece images in assets/themes/ink/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/ink/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "水墨青綠山水", "zh-CN": "水墨青绿山水", en: "Ink Landscape", vi: "Thủy mặc sơn thủy" },
    tag:  { "zh-TW": "青玉宣紙",     "zh-CN": "青玉宣纸",     en: "Ink & Jade",    vi: "Mực tàu & Ngọc" },
  },
  {
    id: "park",
    metaColor: "#cfc0a4",
    // V5.23 Batch 1: 14 individual AI-engraved piece images in assets/themes/park/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/park/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "台灣公園石桌", "zh-CN": "台湾公园石桌", en: "Park Stone Table", vi: "Bàn đá công viên" },
    tag:  { "zh-TW": "磨石懷舊",     "zh-CN": "磨石怀旧",     en: "Terrazzo",      vi: "Đá mài hoài niệm" },
  },
  {
    id: "macaron",
    metaColor: "#cbe8d8",
    // V5.23 Batch 2: 14 individual AI-engraved piece images in assets/themes/macaron/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/macaron/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "馬卡龍積木",   "zh-CN": "马卡龙积木",   en: "Pastel Macaron", vi: "Khối màu Macaron" },
    tag:  { "zh-TW": "療癒粉彩",     "zh-CN": "治愈粉彩",     en: "Pastel Toy",    vi: "Màu pastel" },
  },
  {
    id: "kyoto",
    metaColor: "#d6c396",
    // V5.23 Batch 2: 14 individual AI-engraved piece images in assets/themes/kyoto/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/kyoto/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "京都抹茶櫻花", "zh-CN": "京都抹茶樱花", en: "Kyoto Matcha",  vi: "Matcha Kyoto" },
    tag:  { "zh-TW": "榻榻米漆器",   "zh-CN": "榻榻米漆器",   en: "Sakura",        vi: "Hoa anh đào" },
  },
  {
    id: "parchment",
    metaColor: "#261b12",
    // V5.23: 14 individual AI-engraved piece images in assets/themes/parchment/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/parchment/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "中世紀羊皮紙", "zh-CN": "中世纪羊皮纸", en: "Treasure Map",  vi: "Bản đồ da cừu" },
    tag:  { "zh-TW": "古堡羅盤",     "zh-CN": "古堡罗盘",     en: "Medieval",      vi: "Trung cổ" },
  },
  {
    id: "garden",
    metaColor: "#e6d7be",
    // V5.23 Batch 2: 14 individual AI-engraved piece images in assets/themes/garden/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/garden/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "療癒繪本花園", "zh-CN": "治愈绘本花园", en: "Storybook Garden", vi: "Khu vườn cổ tích" },
    tag:  { "zh-TW": "苔蘚溪流",     "zh-CN": "苔藓溪流",     en: "Botanical",     vi: "Thiên nhiên" },
  },
  {
    id: "tile",
    metaColor: "#1e130c",
    // V5.23 Batch 2: 14 individual AI-engraved piece images in assets/themes/tile/pieces/<r|b>-<K|A|B|R|N|C|P>.webp
    pieceSet: true,
    thumb: "./assets/themes/tile/thumb.webp?v=" + ASSET_VER,
    name: { "zh-TW": "台灣復古花磚", "zh-CN": "台湾复古花砖", en: "Retro Majolica", vi: "Gạch bông cổ điển" },
    tag:  { "zh-TW": "冰果室釉瓷",   "zh-CN": "冰果室釉瓷",   en: "Ceramic",       vi: "Gốm men cổ" },
  },
];

export const THEME_IDS = THEMES.map((t) => t.id);

const UI_TEXT = {
  "zh-TW": { btn: "風格", title: "選擇棋盤主題", sub: "即時切換整頁與棋盤風格・自動記住選擇", close: "關閉", active: "使用中" },
  "zh-CN": { btn: "风格", title: "选择棋盘主题", sub: "即时切换整页与棋盘风格・自动记住选择", close: "关闭", active: "使用中" },
  en:      { btn: "Style", title: "Choose Board Theme", sub: "Transforms the entire board & page · Saved automatically", close: "Close", active: "Active" },
  vi:      { btn: "Phong cách", title: "Chọn giao diện bàn cờ", sub: "Đổi toàn bộ bàn cờ & trang · Tự động lưu", close: "Đóng", active: "Đang dùng" },
};

function uiText() {
  return UI_TEXT[getLang()] || UI_TEXT["zh-TW"];
}

export function normalizeTheme(raw) {
  if (!raw || typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  return THEME_IDS.includes(s) ? s : null;
}

function queryTheme() {
  try {
    return normalizeTheme(new URLSearchParams(location.search || "").get("theme"));
  } catch {
    return null;
  }
}

function readStoredRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function readStoredTheme() {
  return normalizeTheme(readStoredRaw());
}

// V5.23.1: "random" mode — stored as "random"; each page load draws one of the 9 themes.
export const RANDOM_THEME = "random";
function isStoredRandom() {
  const v = readStoredRaw();
  return typeof v === "string" && v.trim().toLowerCase() === RANDOM_THEME;
}
function drawRandomTheme(exclude) {
  const pool = THEME_IDS.filter((id) => id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] || DEFAULT_THEME;
}

const queryThemeValue = queryTheme();
let randomMode = !queryThemeValue && isStoredRandom();
function earlyDrawnTheme() {
  try {
    return normalizeTheme(document.documentElement.getAttribute("data-theme-draw"));
  } catch {
    return null;
  }
}
let currentTheme = queryThemeValue || earlyDrawnTheme() || (randomMode ? drawRandomTheme(null) : null) || readStoredTheme() || DEFAULT_THEME;

export function getTheme() {
  return currentTheme;
}

const PIECE_SET_TYPES = "KABRNCP";

/** True when the active theme ships 14 individual engraved piece images (glyph baked into the art). */
export function hasPieceSet(themeId = currentTheme) {
  if (!themeId || themeId === DEFAULT_THEME) return false;
  const t = THEMES.find((x) => x.id === themeId);
  return !!(t && t.pieceSet);
}

/** Map a board piece code ("K".."P" red, "k".."p" black) to its individual piece image file name. */
export function pieceSetFile(piece) {
  if (!piece || typeof piece !== "string") return null;
  const up = piece.toUpperCase();
  if (up.length !== 1 || !PIECE_SET_TYPES.includes(up)) return null;
  return (piece === up ? "r-" : "b-") + up;
}

/**
 * Disc image for a themed piece.
 * - classic: null (default matte disc, zero assets/themes requests)
 * - theme with pieceSet: assets/themes/<id>/pieces/<r|b>-<TYPE>.webp when a piece code is given
 * - otherwise: the theme's blank piece-red / piece-black disc
 */
export function getPieceHref(isRed, piece) {
  if (currentTheme === DEFAULT_THEME) return null;
  if (piece && hasPieceSet()) {
    const f = pieceSetFile(piece);
    if (f) return "./assets/themes/" + currentTheme + "/pieces/" + f + ".webp?v=" + ASSET_VER;
  }
  return "./assets/themes/" + currentTheme + "/piece-" + (isRed ? "red" : "black") + ".webp?v=" + ASSET_VER;
}

function applyThemeToDom(id) {
  const root = document.documentElement;
  if (id === DEFAULT_THEME) {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = id;
  }
  const meta = THEMES.find((t) => t.id === id);
  const mc = document.querySelector('meta[name="theme-color"]');
  if (mc && meta) mc.setAttribute("content", meta.metaColor);
}

export function setTheme(rawId, opts) {
  const id = normalizeTheme(rawId) || DEFAULT_THEME;
  currentTheme = id;
  if (!opts || opts.persist !== false) {
    // V5.23.1: a fixed choice leaves random mode (opts.keepRandom keeps it, used by the random draw).
    if (!(opts && opts.keepRandom)) randomMode = false;
    try { localStorage.setItem(STORAGE_KEY, randomMode ? RANDOM_THEME : id); } catch { /* ignore */ }
  }
  applyThemeToDom(id);
  syncModalState();
  window.dispatchEvent(new CustomEvent("gupu:themechange", { detail: { theme: id } }));
  return id;
}

// ---------------------------------------------------------------------------
// V5.23.1: atomic theme preload
// ---------------------------------------------------------------------------
export const PRELOAD_TIMEOUT_MS = 12000; // V5.23.1: 3500ms expired before ~1-3MB theme sets finished on Fast 3G (measured 5-7.5s), so the safety cap is 12s
const preloadedThemes = new Set();
const preloadPromises = new Map();
const decodedImages = new Map(); // url -> HTMLImageElement (keeps decoded bitmaps alive)
let switchToken = 0;
let loadingCardId = null;

const THEME_FONTS = {
  macaron: ['"Huninn"'],
  tile: ['"LXGW WenKai TC"'],
  ink: ['"LXGW WenKai TC"'],
  park: ['"LXGW WenKai TC"'],
  kyoto: ['"LXGW WenKai TC"'],
  parchment: ['"LXGW WenKai TC"'],
  garden: ['"LXGW WenKai TC"'],
};

const RANDOM_TEXT = {
  "zh-TW": { name: "每次進站隨機", tag: "隨機換風格", drawn: "本次：" },
  "zh-CN": { name: "每次进站随机", tag: "随机换风格", drawn: "本次：" },
  en:      { name: "Random Each Visit", tag: "Surprise style", drawn: "Now: " },
  vi:      { name: "Ngẫu nhiên mỗi lần vào", tag: "Đổi ngẫu nhiên", drawn: "Lần này: " },
};

const HINT_TEXT = {
  "zh-TW": "可切換 9 種棋盤風格 ✨",
  "zh-CN": "可切换 9 种棋盘风格 ✨",
  en:      "9 board styles available ✨",
  vi:      "9 phong cách bàn cờ ✨",
};
export const HINT_SEEN_KEY = "gupu_theme_hint_seen";
let hintEl = null;
let hintTimer = 0;

function markHintSeen() {
  try { localStorage.setItem(HINT_SEEN_KEY, "1"); } catch { /* ignore */ }
}

function dismissThemeHint(immediate) {
  if (!hintEl) return;
  const el = hintEl;
  hintEl = null;
  if (hintTimer) { clearTimeout(hintTimer); hintTimer = 0; }
  window.removeEventListener("resize", positionThemeHint);
  window.removeEventListener("scroll", positionThemeHint);
  if (immediate) { el.remove(); return; }
  el.classList.add("is-leaving");
  setTimeout(() => el.remove(), 450);
}

function positionThemeHint() {
  if (!hintEl) return;
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const r = btn.getBoundingClientRect();
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const w = hintEl.offsetWidth;
  let left = r.right - w; // right-align with the 風格 button
  left = Math.max(8, Math.min(left, vw - w - 8));
  hintEl.style.left = Math.round(left + window.scrollX) + "px";
  hintEl.style.top = Math.round(r.bottom + window.scrollY + 8) + "px";
  const arrowX = Math.round(r.left + r.width / 2 - left);
  hintEl.style.setProperty("--hint-arrow-x", Math.max(12, Math.min(arrowX, w - 12)) + "px");
}

function maybeShowThemeHint() {
  try {
    if (localStorage.getItem(HINT_SEEN_KEY)) return;
  } catch { return; }
  if (queryThemeValue) return;
  if (currentTheme !== DEFAULT_THEME) return;
  const btn = document.getElementById("theme-toggle");
  if (!btn || hintEl) return;
  // First visit: the nickname sheet covers the page — wait until it is closed, then show the hint.
  const nick = document.getElementById("nick-modal");
  if (nick && !nick.hidden) { setTimeout(maybeShowThemeHint, 500); return; }
  const el = document.createElement("div");
  el.className = "theme-hint-bubble";
  el.id = "theme-hint-bubble";
  el.setAttribute("data-testid", "theme-hint-bubble");
  el.setAttribute("role", "status");
  el.textContent = HINT_TEXT[getLang()] || HINT_TEXT["zh-TW"];
  el.addEventListener("click", () => { markHintSeen(); dismissThemeHint(false); });
  document.body.appendChild(el);
  hintEl = el;
  positionThemeHint();
  requestAnimationFrame(() => { if (hintEl === el) el.classList.add("is-visible"); });
  window.addEventListener("resize", positionThemeHint);
  window.addEventListener("scroll", positionThemeHint, { passive: true });
  btn.addEventListener("click", () => { markHintSeen(); dismissThemeHint(false); }, { once: true });
  hintTimer = setTimeout(() => { markHintSeen(); dismissThemeHint(false); }, 6000);
  if (typeof onLangChange === "function") {
    onLangChange(() => { if (hintEl) { hintEl.textContent = HINT_TEXT[getLang()] || HINT_TEXT["zh-TW"]; positionThemeHint(); } });
  }
}

const LOADING_TEXT = { "zh-TW": "載入中…", "zh-CN": "加载中…", en: "Loading…", vi: "Đang tải…" };

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Collect the exact URLs css/themes.css references for this theme (incl. each file's own ?v= query). */
function cssThemeUrls(id) {
  const out = [];
  const needle = "/assets/themes/" + id + "/";
  const visit = (rules, sheetHref) => {
    for (const rule of rules) {
      if (rule.cssRules && rule.cssRules.length) visit(rule.cssRules, sheetHref);
      const txt = rule.cssText || "";
      if (txt.indexOf(needle) < 0) continue;
      const re = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
      let m;
      while ((m = re.exec(txt))) {
        try {
          const abs = new URL(m[2], sheetHref || location.href).href;
          if (abs.indexOf(needle) >= 0 && out.indexOf(abs) < 0) out.push(abs);
        } catch { /* ignore */ }
      }
    }
  };
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      if (rules) visit(rules, sheet.href);
    }
  } catch { /* ignore */ }
  return out;
}

/** All image URLs a theme needs to paint in one frame: CSS backgrounds/buttons + 14 piece images. */
export function themeAssetUrls(id) {
  const urls = cssThemeUrls(id);
  const add = (u) => { if (urls.indexOf(u) < 0) urls.push(u); };
  const dir = new URL("./assets/themes/" + id + "/", location.href).href;
  // Fallbacks in case the stylesheet rules could not be read.
  add(dir + "bg.webp?v=" + ASSET_VER);
  add(dir + "board.webp?v=" + ASSET_VER);
  for (const side of ["r", "b"]) {
    for (const t of PIECE_SET_TYPES) add(dir + "pieces/" + side + "-" + t + ".webp?v=" + ASSET_VER);
  }
  return urls;
}

function loadImage(url) {
  const cached = decodedImages.get(url);
  if (cached) return Promise.resolve(cached);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      const dec = typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
      dec.then(() => {
        if (img.naturalWidth > 0) decodedImages.set(url, img);
        resolve(img);
      });
    };
    img.onload = finish;
    img.onerror = () => { if (!settled) { settled = true; resolve(img); } };
    img.src = url;
    if (img.complete && img.naturalWidth > 0) finish();
  });
}

function loadFonts(id) {
  const fams = THEME_FONTS[id];
  if (!fams || !document.fonts || typeof document.fonts.load !== "function") return Promise.resolve();
  return Promise.all(fams.map((f) => document.fonts.load("16px " + f).catch(() => {}))).catch(() => {});
}

/** Preload + decode every asset of a theme (deduped). Resolves when done; never rejects. */
export function preloadThemeAssets(id) {
  id = normalizeTheme(id);
  if (!id || id === DEFAULT_THEME) return Promise.resolve();
  if (preloadedThemes.has(id)) return Promise.resolve();
  const inflight = preloadPromises.get(id);
  if (inflight) return inflight;
  const urls = themeAssetUrls(id);
  const p = Promise.all(urls.map(loadImage).concat([loadFonts(id)])).then((imgs) => {
    const ok = imgs.slice(0, urls.length).every((im) => im && im.naturalWidth > 0);
    if (ok) preloadedThemes.add(id);
    preloadPromises.delete(id);
  }).catch(() => { preloadPromises.delete(id); });
  preloadPromises.set(id, p);
  return p;
}

function isReadyInstantly(id) {
  return id === DEFAULT_THEME || id === currentTheme || preloadedThemes.has(id);
}

function clearLoadingCards() {
  loadingCardId = null;
  if (!modalEl) return;
  for (const c of modalEl.querySelectorAll(".theme-card.is-loading")) {
    c.classList.remove("is-loading");
    c.removeAttribute("aria-busy");
    const lab = c.querySelector(".theme-loading-label");
    if (lab) lab.remove();
  }
}

function showLoadingCard(id) {
  clearLoadingCards();
  if (!modalEl) return;
  const card = modalEl.querySelector('.theme-card[data-theme-choice="' + id + '"]');
  if (!card) return;
  loadingCardId = id;
  card.classList.add("is-loading");
  card.setAttribute("aria-busy", "true");
  const lab = document.createElement("span");
  lab.className = "theme-loading-label";
  lab.setAttribute("aria-live", "polite");
  lab.textContent = LOADING_TEXT[getLang()] || LOADING_TEXT["zh-TW"];
  (card.querySelector(".theme-thumb-wrap") || card).appendChild(lab);
}

function refreshLoadingLabel() {
  if (!modalEl || !loadingCardId) return;
  const lab = modalEl.querySelector(".theme-card.is-loading .theme-loading-label");
  if (lab) lab.textContent = LOADING_TEXT[getLang()] || LOADING_TEXT["zh-TW"];
}

/** Card click: instant for classic / already-preloaded; otherwise preload first, then switch + close in one frame. */
function chooseTheme(id, keepRandom) {
  id = normalizeTheme(id) || DEFAULT_THEME;
  const sopts = keepRandom ? { keepRandom: true } : undefined;
  const token = ++switchToken;
  if (isReadyInstantly(id)) {
    clearLoadingCards();
    setTheme(id, sopts);
    closeModal();
    return;
  }
  showLoadingCard(id);
  Promise.race([preloadThemeAssets(id), sleep(PRELOAD_TIMEOUT_MS)]).then(() => {
    if (token !== switchToken) return; // superseded by a later click or a manual close
    requestAnimationFrame(() => {
      if (token !== switchToken) return;
      if (!modalEl || modalEl.hidden) return;
      clearLoadingCards();
      setTheme(id, sopts);
      closeModal();
    });
  });
}

/** V5.23.1: 🎲 random card — store "random", draw a theme other than the current one, switch atomically. */
function chooseRandom() {
  randomMode = true;
  try { localStorage.setItem(STORAGE_KEY, RANDOM_THEME); } catch { /* ignore */ }
  const drawn = drawRandomTheme(currentTheme);
  chooseTheme(drawn, true);
  // chooseTheme -> setTheme persists; if it has not applied yet (async preload) keep "random" stored.
  try { localStorage.setItem(STORAGE_KEY, RANDOM_THEME); } catch { /* ignore */ }
}


function prewarmCard(id) {
  if (!id || id === DEFAULT_THEME || preloadedThemes.has(id)) return;
  preloadThemeAssets(id);
}

let modalEl = null;
let cardsBuilt = false;

function buildModalCards() {
  if (!modalEl || cardsBuilt) return;
  const grid = modalEl.querySelector(".theme-grid");
  if (!grid) return;
  cardsBuilt = true;
  const lang = getLang();
  const T = uiText();
  grid.innerHTML = "";
  for (const th of THEMES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-card";
    btn.dataset.themeChoice = th.id;
    btn.setAttribute("data-testid", "theme-choice-" + th.id);
    btn.setAttribute("aria-pressed", th.id === currentTheme ? "true" : "false");

    const thumbWrap = document.createElement("span");
    thumbWrap.className = "theme-thumb-wrap";
    const img = document.createElement("img");
    img.className = "theme-thumb";
    img.src = th.thumb;
    img.alt = th.name[lang] || th.name["zh-TW"];
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 180;
    img.height = 206;
    thumbWrap.appendChild(img);

    const badge = document.createElement("span");
    badge.className = "theme-active-badge";
    badge.textContent = T.active;
    thumbWrap.appendChild(badge);

    const label = document.createElement("span");
    label.className = "theme-card-name";
    label.textContent = th.name[lang] || th.name["zh-TW"];

    const sub = document.createElement("span");
    sub.className = "theme-card-tag";
    sub.textContent = th.tag[lang] || th.tag["zh-TW"];

    btn.append(thumbWrap, label, sub);
    btn.addEventListener("click", () => {
      chooseTheme(th.id);
    });
    if (th.id !== DEFAULT_THEME) {
      // V5.23.1: silent prewarm on hover / touch (deduped), no UI change.
      btn.addEventListener("pointerenter", () => prewarmCard(th.id));
      btn.addEventListener("touchstart", () => prewarmCard(th.id), { passive: true });
    }
    grid.appendChild(btn);
  }
  // V5.23.1: 🎲 random-each-visit option
  const rb = document.createElement("button");
  rb.type = "button";
  rb.className = "theme-card theme-card-random";
  rb.dataset.themeChoice = RANDOM_THEME;
  rb.setAttribute("data-testid", "theme-choice-random");
  rb.setAttribute("aria-pressed", "false");
  const rw = document.createElement("span");
  rw.className = "theme-thumb-wrap theme-random-wrap";
  const dice = document.createElement("span");
  dice.className = "theme-random-dice";
  dice.setAttribute("aria-hidden", "true");
  dice.textContent = "🎲";
  rw.appendChild(dice);
  const rbadge = document.createElement("span");
  rbadge.className = "theme-active-badge";
  rw.appendChild(rbadge);
  const rl = document.createElement("span");
  rl.className = "theme-card-name";
  const rs = document.createElement("span");
  rs.className = "theme-card-tag";
  rb.append(rw, rl, rs);
  rb.addEventListener("click", () => chooseRandom());
  grid.appendChild(rb);
}

function syncModalState() {
  if (!modalEl) return;
  const lang = getLang();
  const T = uiText();
  const h = modalEl.querySelector(".theme-modal-title");
  const s = modalEl.querySelector(".theme-modal-sub");
  const c = modalEl.querySelector(".theme-modal-close");
  if (h) h.textContent = T.title;
  if (s) s.textContent = T.sub;
  if (c) c.setAttribute("aria-label", T.close);

  for (const btn of modalEl.querySelectorAll(".theme-card[data-theme-choice]")) {
    const id = btn.dataset.themeChoice;
    const th = THEMES.find((t) => t.id === id);
    const active = id === currentTheme;
    btn.setAttribute("aria-pressed", active ? "true" : "false");
    btn.classList.toggle("is-active", active);
    if (th) {
      const nm = btn.querySelector(".theme-card-name");
      const tg = btn.querySelector(".theme-card-tag");
      const bd = btn.querySelector(".theme-active-badge");
      if (nm) nm.textContent = th.name[lang] || th.name["zh-TW"];
      if (tg) tg.textContent = th.tag[lang] || th.tag["zh-TW"];
      if (bd) bd.textContent = T.active;
    }
  }
  // V5.23.1: random card state — active when random mode; tag shows the theme drawn for this visit.
  const rb = modalEl.querySelector('.theme-card-random');
  if (rb) {
    const R = RANDOM_TEXT[lang] || RANDOM_TEXT["zh-TW"];
    rb.setAttribute("aria-pressed", randomMode ? "true" : "false");
    rb.classList.toggle("is-active", randomMode);
    const nm = rb.querySelector(".theme-card-name");
    const tg = rb.querySelector(".theme-card-tag");
    const bd = rb.querySelector(".theme-active-badge");
    if (nm) nm.textContent = R.name;
    if (bd) bd.textContent = T.active;
    if (tg) {
      const drawn = THEMES.find((t) => t.id === currentTheme);
      tg.textContent = randomMode && drawn ? R.drawn + (drawn.name[lang] || drawn.name["zh-TW"]) : R.tag;
    }
  }
}

function ensureModal() {
  if (modalEl) return modalEl;
  const T = uiText();
  const wrap = document.createElement("div");
  wrap.id = "theme-modal";
  wrap.className = "theme-modal";
  wrap.setAttribute("data-testid", "theme-modal");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-labelledby", "theme-modal-title");
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="theme-modal-card">' +
      '<div class="theme-modal-head">' +
        '<div>' +
          '<h2 id="theme-modal-title" class="theme-modal-title"></h2>' +
          '<p class="theme-modal-sub"></p>' +
        '</div>' +
        '<button type="button" class="theme-modal-close" data-testid="theme-modal-close" aria-label="' + T.close + '">✕</button>' +
      '</div>' +
      '<div class="theme-grid" role="group"></div>' +
    '</div>';
  wrap.addEventListener("click", (e) => {
    if (e.target === wrap) closeModal();
  });
  wrap.querySelector(".theme-modal-close").addEventListener("click", closeModal);
  document.body.appendChild(wrap);
  modalEl = wrap;
  return wrap;
}

export function openThemeModal() {
  ensureModal();
  buildModalCards();
  syncModalState();
  modalEl.hidden = false;
  const activeBtn = modalEl.querySelector('.theme-card[aria-pressed="true"]') || modalEl.querySelector(".theme-card");
  if (activeBtn) activeBtn.focus();
}

export function closeModal() {
  if (!modalEl || modalEl.hidden) return;
  // V5.23.1: a manual close cancels any in-flight atomic switch.
  switchToken++;
  clearLoadingCards();
  modalEl.hidden = true;
  const trig = document.getElementById("theme-toggle");
  if (trig) trig.focus();
}

function syncTriggerLabel() {
  const btn = document.getElementById("theme-toggle");
  if (!btn) return;
  const T = uiText();
  const lbl = btn.querySelector(".theme-toggle-label");
  if (lbl) lbl.textContent = T.btn;
  btn.setAttribute("aria-label", T.btn);
}

export function initThemeUI() {
  applyThemeToDom(currentTheme);
  // V5.25: keep the active theme's piece bitmaps warm so a later switch back does not blank the discs.
  if (currentTheme !== DEFAULT_THEME) preloadThemeAssets(currentTheme);
  const btn = document.getElementById("theme-toggle");
  if (btn && !btn.dataset.themeWired) {
    btn.dataset.themeWired = "1";
    btn.addEventListener("click", openThemeModal);
  }
  syncTriggerLabel();
  wireStatsModal();
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl && !modalEl.hidden) closeModal();
  });
  // V5.23.1: one-time first-visit hint bubble under the 風格 button (after first paint; no theme assets).
  const scheduleHint = () => setTimeout(maybeShowThemeHint, 900);
  if (document.readyState === "complete") scheduleHint();
  else window.addEventListener("load", scheduleHint, { once: true });
  if (typeof onLangChange === "function") {
    onLangChange(() => { syncTriggerLabel(); syncModalState(); refreshLoadingLabel(); });
  }
  window.addEventListener("gupu:langchange", () => { syncTriggerLabel(); syncModalState(); refreshLoadingLabel(); });
}

// Apply immediately on module evaluation
applyThemeToDom(currentTheme);

// V5.23: Top global-stats bar -> leaderboard/stats modal wiring + 4-lang i18n
const STATS_UI = {
  "zh-TW": { pill: "點開查看", title: "全球排行榜・本機戰績・最近挑戰", close: "關閉" },
  "zh-CN": { pill: "点开查看", title: "全球排行榜・本机战绩・最近挑战", close: "关闭" },
  en:      { pill: "View",     title: "Leaderboard · Local Stats · Recent", close: "Close" },
  vi:      { pill: "Xem",      title: "Bảng xếp hạng · Thành tích · Gần đây", close: "Đóng" },
};

function syncStatsModalLabels() {
  const S = STATS_UI[getLang()] || STATS_UI["zh-TW"];
  const pill = document.querySelector(".global-top-pill");
  const title = document.getElementById("stats-modal-title");
  const closeBtn = document.getElementById("stats-modal-close");
  if (pill) pill.textContent = S.pill;
  if (title) title.textContent = S.title;
  if (closeBtn) closeBtn.setAttribute("aria-label", S.close);
}

function wireStatsModal() {
  const btn = document.getElementById("global-top-btn");
  const modal = document.getElementById("stats-modal");
  const closeBtn = document.getElementById("stats-modal-close");
  if (!btn || !modal || btn.dataset.statsWired) return;
  btn.dataset.statsWired = "1";

  const open = () => {
    syncStatsModalLabels();
    modal.hidden = false;
    if (closeBtn) closeBtn.focus();
  };
  const close = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    btn.focus();
  };

  btn.addEventListener("click", open);
  if (closeBtn) closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });

  syncStatsModalLabels();
  if (typeof onLangChange === "function") onLangChange(syncStatsModalLabels);
  window.addEventListener("gupu:langchange", syncStatsModalLabels);
}
