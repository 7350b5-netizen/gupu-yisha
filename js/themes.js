/**
 * V5.23: 9-theme board & full-page theme switcher ("換棋盤") shared by index.html and duiyi.html.
 * - Default "classic" fetches ZERO files under assets/themes/.
 * - Theme choice persists in localStorage ("gupu_board_theme") and can be overridden via ?theme=<id>.
 * - Dispatches "gupu:themechange" so app.js / duiyi.js re-render SVG piece discs immediately.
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

function readStoredTheme() {
  try {
    return normalizeTheme(localStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

let currentTheme = queryTheme() || readStoredTheme() || DEFAULT_THEME;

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
    try { localStorage.setItem(STORAGE_KEY, id); } catch { /* ignore */ }
  }
  applyThemeToDom(id);
  syncModalState();
  window.dispatchEvent(new CustomEvent("gupu:themechange", { detail: { theme: id } }));
  return id;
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
      setTheme(th.id);
      closeModal();
    });
    grid.appendChild(btn);
  }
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
  if (typeof onLangChange === "function") {
    onLangChange(() => { syncTriggerLabel(); syncModalState(); });
  }
  window.addEventListener("gupu:langchange", () => { syncTriggerLabel(); syncModalState(); });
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
