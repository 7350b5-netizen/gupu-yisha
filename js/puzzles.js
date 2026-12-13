/**
 * 古譜書庫：每盤棋一筆設定。網址 ?puzzle=<slug>（或完整 id）直接開那一盤；不帶參數開《七星聚會》。
 * 排行榜 / 全球累計用 id（qixing-juhui、qiuyin-xianglong）分開計算，互不影響。
 */
import { CODEX_ENTRIES, QIUYIN_CODEX_ENTRIES, codexUnlockedBy, qiuyinCodexUnlockedBy } from "./codex.js?v=v5.3";

export const PUZZLES = {
  qixing: {
    slug: "qixing",
    id: "qixing-juhui",
    title: "七星聚會",
    tree: "./data/qixing_tree.json",
    keyMoveCn: "炮二平四",
    codex: CODEX_ENTRIES,
    unlock: codexUnlockedBy,
  },
  qiuyin: {
    slug: "qiuyin",
    id: "qiuyin-xianglong",
    title: "蚯蚓降龍",
    tree: "./data/qiuyin_tree.json",
    keyMoveCn: "兵一進一",
    codex: QIUYIN_CODEX_ENTRIES,
    unlock: qiuyinCodexUnlockedBy,
  },
};

export const DEFAULT_SLUG = "qixing";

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
