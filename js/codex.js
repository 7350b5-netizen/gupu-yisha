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

/**
 * 《千里獨行》圖鑑（V5.6）。條件對照 data/qianli_tree.json；根節點 17 手分數為 Pikafish 深度 34 全著法掃描：
 * 只有車五平二不輸；三種將軍兵五進一 8 步、兵五平六 12 步、兵五平四 18 步被殺；車五平八 21 步被殺；
 * 車離中路（平三／平七／平九／平一、退一、進三）4 步被殺，車五進一 3 步被殺。
 */
export const QIANLI_CODEX_ENTRIES = [
  { id: "quick", title: "車離中路", detail: "起手車五離開中路或只進退一兩步（平三、平七、平九、平一、退一、進一、進三），4 步內被殺" },
  { id: "pawn", title: "送兵入口", detail: "起手「兵五進一」將軍，黑方士四退五吃兵，8 步被殺" },
  { id: "left", title: "橫兵將軍", detail: "起手「兵五平六」將軍，黑方馬七進五回防，12 步被殺" },
  { id: "right", title: "將門躲閃", detail: "起手「兵五平四」將軍，黑將五平四躲開，18 步被殺" },
  { id: "far", title: "繞遠路", detail: "起手「車五平八」繞到另一邊，撐得最久也是 21 步被殺" },
  { id: "hold", title: "唯一活路", detail: "起手「車五平二」不將軍，一路守和《千里獨行》" },
];

const QIANLI_QUICK = new Set(["e2g2", "e2c2", "e2a2", "e2i2", "e2e1", "e2e3", "e2e5"]);

/**
 * @param {{redUcis:string[], replies?:string[], end:string}} run
 * @returns {string[]}
 */
export function qianliCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && QIANLI_QUICK.has(u[0])) ids.push("quick");
  if (end === "black_win" && u[0] === "e7e8") ids.push("pawn");
  if (end === "black_win" && u[0] === "e7d7") ids.push("left");
  if (end === "black_win" && u[0] === "e7f7") ids.push("right");
  if (end === "black_win" && u[0] === "e2b2") ids.push("far");
  if (end === "draw" && u[0] === "e2h2") ids.push("hold");
  return ids;
}

/**
 * 《野馬操田》圖鑑（V5.6）。條件對照 data/yema_tree.json：起手 28 手只有車一進四、車二進四不輸；
 * 25 手下一手被卒四進一絕殺；馬三進四 14 步被殺；連將局面第三次重複＝長將作負（前端以本局實際重複判定）。
 */
export const YEMA_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 28 種走法裡有 25 手不將軍，下一手就被黑方卒四進一絕殺" },
  { id: "horse", title: "躍馬將軍", detail: "起手「馬三進四」將軍，黑方士五進六，14 步被殺" },
  { id: "perp", title: "長將作負", detail: "馬六進四、馬四退六一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "rook2", title: "另一條活路", detail: "起手「車二進四」將軍，一路守和《野馬操田》" },
  { id: "hold", title: "古譜原著", detail: "起手「車一進四」（古譜主變），一路守和《野馬操田》" },
];

/**
 * @param {{redUcis:string[], replies?:string[], end:string, perp?:boolean}} run
 * @returns {string[]}
 */
export function yemaCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "g5f7") ids.push("horse");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (end === "draw" && u[0] === "h5h9") ids.push("rook2");
  if (end === "draw" && u[0] === "i5i9") ids.push("hold");
  return ids;
}
