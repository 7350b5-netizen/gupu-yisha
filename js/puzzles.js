/**
 * 古譜書庫：每盤棋一筆設定。網址 ?puzzle=<slug>（或完整 id）直接開那一盤；不帶參數開《七星聚會》。
 * 排行榜 / 全球累計用 id（qixing-juhui、qiuyin-xianglong、qianli-duxing…）分開計算，互不影響。
 */
import { CODEX_ENTRIES, QIUYIN_CODEX_ENTRIES, QIANLI_CODEX_ENTRIES, YEMA_CODEX_ENTRIES, codexUnlockedBy, qiuyinCodexUnlockedBy, qianliCodexUnlockedBy, yemaCodexUnlockedBy } from "./codex.js?v=v5.6.1";

export const PUZZLES = {
  qixing: {
    slug: "qixing",
    id: "qixing-juhui",
    title: "七星聚會",
    tree: "./data/qixing_tree.json",
    keyMoveCn: "炮二平四",
    // V5.4: 已發布的長片《七星聚會完整版》(2026-12-03 19:00 首播，頻道 RSS 核對過)
    youtubeUrl: "https://www.youtube.com/watch?v=2ZbylGBSmGo",
    // V5.5 覆盤：手寫解說＋古譜主變／變化（Pikafish 驗證，work/v55/build_review.mjs 產生）。
    review: "./data/qixing_review.json",
    codex: CODEX_ENTRIES,
    unlock: codexUnlockedBy,
  },
  qiuyin: {
    slug: "qiuyin",
    id: "qiuyin-xianglong",
    title: "蚯蚓降龍",
    tree: "./data/qiuyin_tree.json",
    keyMoveCn: "兵一進一",
    // 長片原定 12/20 才發布；發布後把網址填進 youtubeUrl，現在先導到頻道首頁。
    youtubeUrl: "",
    // 還沒有手寫解說：覆盤只用古譜樹自動產生的第二層短評。
    review: "",
    codex: QIUYIN_CODEX_ENTRIES,
    unlock: qiuyinCodexUnlockedBy,
  },
  qianli: {
    slug: "qianli",
    id: "qianli-duxing",
    title: "千里獨行",
    tree: "./data/qianli_tree.json",
    keyMoveCn: "車五平二",
    // V5.6: 已發布的長片《千里獨行完整版》(2026-12-13 19:30)
    youtubeUrl: "https://www.youtube.com/watch?v=WWnNdY-P8Fg",
    // 手寫解說：竹香齋／百局兩條古譜主變（depth 26 逐手全著法）＋三種將軍的陷阱線（取自古譜樹）。
    review: "./data/qianli_review.json",
    codex: QIANLI_CODEX_ENTRIES,
    unlock: qianliCodexUnlockedBy,
  },
  yema: {
    slug: "yema",
    id: "yema-caotian",
    title: "野馬操田",
    tree: "./data/yema_tree.json",
    // 起手兩步都能守和：古譜主變車一進四，另一步車二進四。
    keyMoveCn: "車一進四",
    keyMovesCn: ["車一進四", "車二進四"],
    // 已發布的長片《野馬操田完整版》(2026-12-05 19:50)
    youtubeUrl: "https://www.youtube.com/watch?v=uax4MIXPWdw",
    // 手寫解說：正局古譜主變 85 手＋長將作負示範＋車二進四活路＋兩條陷阱線。
    review: "./data/yema_review.json",
    codex: YEMA_CODEX_ENTRIES,
    unlock: yemaCodexUnlockedBy,
  },
};

export const DEFAULT_SLUG = "qixing";

/** V5.4 channel funnel. */
export const CHANNEL = {
  youtube: "https://www.youtube.com/channel/UCfENJAS69bzh0CyrsihL-1g",
  instagram: "https://www.instagram.com/gupu_yisha/",
  threads: "https://www.threads.net/@gupu_yisha",
};
export const SITE_URL = "https://rayimagestudio.com/gupu-yisha/";

/** The puzzle's own walkthrough video, or the channel when its long-form isn't out yet. */
export function walkthroughOf(meta) {
  if (meta && meta.youtubeUrl) return { url: meta.youtubeUrl, label: "看這盤完整解析（YouTube）", exact: true };
  return { url: CHANNEL.youtube, label: "看古譜一殺解析（YouTube）", exact: false };
}

/** Clean canonical link that opens this exact puzzle (七星聚會 is the bare site URL). */
export function puzzleUrl(slug) {
  return slug && slug !== DEFAULT_SLUG ? SITE_URL + "?puzzle=" + slug : SITE_URL;
}

/** slug or id (any case, 前後空白) → slug; unknown → null. */
export function slugOf(value) {
  const v = String(value == null ? "" : value).trim().toLowerCase();
  if (!v) return null;
  for (const p of Object.values(PUZZLES)) if (v === p.slug || v === p.id) return p.slug;
  return null;
}

/** Which puzzle a URL search string asks for (default 七星聚會). */
export function slugFromSearch(search) {
  let raw = null;
  try {
    raw = new URLSearchParams(search || "").get("puzzle");
  } catch {
    raw = null;
  }
  return slugOf(raw) || DEFAULT_SLUG;
}
