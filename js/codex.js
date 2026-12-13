/** 陷阱死法圖鑑（每盤棋各一本）。一次解鎖就記在本機，不隨悔棋收回。CODEX_ENTRIES / codexUnlockedBy = 《七星聚會》。 */
export const CODEX_ENTRIES = [
  {
    id: "instant",
    title: "一步秒殺",
    detail: "不將軍被「卒五進一」絕殺",
  },
  {
    id: "discover",
    title: "經典閃將",
    detail: "主線走到第 4 回合走「車二進九」遭「象五退七」閃將 4 步殺",
  },
  {
    id: "sacrifice",
    title: "棄車自爆",
    detail: "起手「車三進九」被象吃車 7 步殺",
  },
  {
    id: "pawn",
    title: "貪兵遇險",
    detail: "起手「兵四進一」6 步被殺",
  },
  {
    id: "cannon",
    title: "退炮失先",
    detail: "起手「炮二退一」8 步被殺",
  },
  {
    id: "hold",
    title: "唯一活路",
    detail: "起手「炮二平四」一路守和《七星聚會》",
  },
];

/**
 * @param {{redUcis:string[], replies?:string[], end:string, firstCheck?:boolean}} run
 * @returns {string[]}
 */
export function codexUnlockedBy(run) {
  const u = run.redUcis || [];
  const replies = run.replies || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1 && replies[0] === "e2e1" && !run.firstCheck) {
    ids.push("instant");
  }
  if (end === "black_win" && u[0] === "h2f2" && u[1] === "f7f8" && u[2] === "g0g8" && u[3] === "h0h9") {
    ids.push("discover");
  }
  if (end === "black_win" && u[0] === "g0g9") ids.push("sacrifice");
  if (end === "black_win" && u[0] === "f7f8") ids.push("pawn");
  if (end === "black_win" && u[0] === "h2h1") ids.push("cannon");
  if (end === "draw" && u[0] === "h2f2") ids.push("hold");
  return ids;
}

/**
 * 《蚯蚓降龍》圖鑑。條件全部對照 data/qiuyin_tree.json（Pikafish 逐手驗證）：
 * 起手 21 種走法裡 12 手下一手就被殺；車四進三／進五送車 2 步殺；車四進四 6 步殺；
 * 其餘 5 手最多撐 9 回合；只有兵一進一不輸。
 */
export const QIUYIN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 21 種走法裡有 12 手，下一手就被黑方絕殺" },
  { id: "sacrifice", title: "送車入口", detail: "起手「車四進三」或「車四進五」，車被吃掉，2 步被殺" },
  { id: "dive", title: "孤車深入", detail: "起手「車四進四」直衝底線，6 步被殺" },
  { id: "slow", title: "按兵不動", detail: "起手只動車（車四退一／退二／進一／進二、車一平二），最多撐 9 回合" },
  { id: "rush", title: "小兵直衝", detail: "走對「兵一進一」後，第二手小兵不平二繞路、直接再「兵一進一」往前衝，8 步被殺" },
  { id: "hold", title: "唯一活路", detail: "起手「兵一進一」，邊兵繞路回防，一路守和《蚯蚓降龍》" },
];

const QIUYIN_SLOW = new Set(["f4f2", "f4f3", "f4f5", "f4f6", "i0h0"]);

/**
 * @param {{redUcis:string[], replies?:string[], end:string}} run
 * @returns {string[]}
 */
export function qiuyinCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "f4f7" || u[0] === "f4f9")) ids.push("sacrifice");
  if (end === "black_win" && u[0] === "f4f8") ids.push("dive");
  if (end === "black_win" && QIUYIN_SLOW.has(u[0])) ids.push("slow");
  if (end === "black_win" && u[0] === "i4i5" && u[1] === "i5i6") ids.push("rush");
  if (end === "draw" && u[0] === "i4i5") ids.push("hold");
  return ids;
}
