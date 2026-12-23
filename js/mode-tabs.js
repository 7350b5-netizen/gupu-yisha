/**
 * V5.18/V5.24: top tab switcher 「古譜殘局｜江湖全盤｜開房約戰」 shared by index.html and duiyi.html.
 * Plain links for puzzles/full; button for PvP room mode.
 * Keeps ?lang=... when the current URL carries one; otherwise the saved language (localStorage) carries over.
 */
import { getLang, onLangChange } from "./i18n.js?v=v5.23";

const LABELS = {
  "zh-TW": { nav: "遊戲模式", puzzles: "古譜殘局", full: "江湖全盤", pvp: "開房約戰" },
  "zh-CN": { nav: "游戏模式", puzzles: "古谱残局", full: "江湖全盘", pvp: "开房约战" },
  en: { nav: "Game mode", puzzles: "Classic Puzzles", full: "Full Board", pvp: "PvP Room" },
  vi: { nav: "Chế độ chơi", puzzles: "Cờ thế cổ", full: "Đấu toàn bàn", pvp: "Đấu phòng" },
};

function langParam() {
  try {
    const raw = new URLSearchParams(location.search || "").get("lang");
    return raw ? raw : "";
  } catch {
    return "";
  }
}

function sync() {
  const nav = document.querySelector(".mode-tabs");
  if (!nav) return;
  const L = LABELS[getLang()] || LABELS["zh-TW"];
  nav.setAttribute("aria-label", L.nav);
  const a = nav.querySelector('[data-mode="puzzles"]');
  const b = nav.querySelector('[data-mode="full"]');
  const p = nav.querySelector('[data-mode="pvp"]');
  if (a) a.textContent = L.puzzles;
  if (b) b.textContent = L.full;
  if (p) p.textContent = L.pvp;
  const lang = langParam();
  const q = lang ? "?lang=" + encodeURIComponent(lang) : "";
  if (a && !a.hasAttribute("aria-current")) a.setAttribute("href", "./" + q);
  if (b && !b.hasAttribute("aria-current")) b.setAttribute("href", "./duiyi.html" + q);
}

sync();
if (typeof onLangChange === "function") onLangChange(sync);
window.addEventListener("gupu:langchange", sync);
