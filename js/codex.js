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
 * 《蚯蚓降龍》圖鑑。條件全部對照 data/qiuyin_tree.json（引擎逐手驗證）：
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
 * 《千里獨行》圖鑑（V5.6）。條件對照 data/qianli_tree.json；根節點 17 手分數為引擎深度 34 全著法掃描：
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


/**
 * V5.9.2 新增五局的圖鑑。每一條的步數、應著都對照 data/<slug>_tree.json 根局面（建樹時引擎算出；
 * 被淺層誤判的走法用古譜驗算資料夾的深層結果覆寫，見各樹 notes）。
 */
export const KAICHUANG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 58 種走法裡有 52 種，下一手就被黑方絕殺" },
  { id: "cannon", title: "先打炮將軍", detail: "起手「炮三平六」將軍，黑方士四退五，8 步被殺" },
  { id: "order", title: "次序顛倒", detail: "起手先棄「車九平六」，黑方馬二進四，4 步被殺" },
  { id: "win", title: "開窗邀月", detail: "起手「車七進三」棄車，4 步之內將死黑方" },
];
export function kaichuangCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "g4d4") ids.push("cannon");
  if (end === "black_win" && u[0] === "a8d8") ids.push("order");
  if (end === "red_win" && u[0] === "c6c9") ids.push("win");
  return ids;
}

export const CEMA_CODEX_ENTRIES = [
  { id: "eat", title: "吃士將軍", detail: "起手「兵四平五」吃士將軍，黑方士四進五，9 步被殺" },
  { id: "horse", title: "看似大優", detail: "起手「馬六進七」，黑方馬七退六，其實 17 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "win", title: "策馬入城", detail: "起手「兵四進一」送兵，4 步連將殺" },
];
export function cemaCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u[0] === "f8e8") ids.push("eat");
  if (end === "black_win" && u[0] === "d6c8") ids.push("horse");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (end === "red_win" && u[0] === "f8f9") ids.push("win");
  return ids;
}

export const BEISHUI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 49 種走法裡有 47 種，下一手就被黑方絕殺" },
  { id: "horse", title: "誤中誘殺", detail: "起手「馬四進六」看似將軍，黑方馬二退四吃馬，7 步反殺" },
  { id: "sacrifice", title: "棄車開路", detail: "前兩手走出「車六平五、車五退一」棄車正著，打開中路殺機" },
  { id: "win", title: "背水戰勝", detail: "前 8 手步步唯一解，11 步之內將死黑方破局" },
];
export function beishuiCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "f4d5") ids.push("horse");
  if (u[0] === "d9e9" && u[1] === "e9e8") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "d9e9") ids.push("win");
  return ids;
}

export const LUOHUA_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 59 種走法裡有 56 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮一退六」或「車六平四」不會一步被殺，卻會被黑方 6 步或 4 步反殺" },
  { id: "sacrifice", title: "連棄雙車一兵", detail: "前三手走出棄車吃士、再送一車、再送一兵的棄子正著，把黑將引出" },
  { id: "win", title: "落花流水", detail: "前三手連棄雙車一兵，馬炮連將，7 步之內將死黑方破局" },
];
export function luohuaCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "i6i0" || u[0] === "d6f6")) ids.push("trap");
  if (u[0] === "d6d9" && u[1] === "a8f8" && u[2] === "g7f7") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "d6d9") ids.push("win");
  return ids;
}

export const MINGXIU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 40 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵三進一」或「車五進三」不會一步被殺，卻會被黑方 3 步或 2 步反殺" },
  { id: "sacrifice", title: "連棄一兵雙車", detail: "連棄紅兵與雙車，把黑將硬拉出來讓出四路線" },
  { id: "win", title: "明修棧道", detail: "以兵與雙車連環棄子，後炮平四，6 步之內將死黑方破局" },
];
export function mingxiuCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "g8g9" || u[0] === "e6e9")) ids.push("trap");
  if (u[0] === "g8f8" && u[2] === "b8f8") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "g8f8") ids.push("win");
  return ids;
}

export const JIANGGONG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 32 種走法裡有 30 種，下一手就被黑方絕殺" },
  { id: "trap", title: "中炮誘殺", detail: "起手「炮八平五」不會一步被殺，卻會被黑方 12 步反殺" },
  { id: "knight", title: "歸心繞馬", detail: "紅車不破士、沉炮封底，再退馬繞位連將逼黑將出位" },
  { id: "win", title: "姜公釣渭", detail: "車炮控局、臥槽歸心繞馬連將，7 步之內將死黑方破局" },
];
export function jianggongCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "b6e6") ids.push("trap");
  if (u[0] === "a6a9" && u[1] === "b6b9" && u[3] === "f8g6") ids.push("knight");
  if (end === "red_win" && u[0] === "a6a9") ids.push("win");
  return ids;
}

export const LIQING_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 58 種走法裡有 54 種，下一手就被黑方絕殺" },
  { id: "trap", title: "貪吃中士", detail: "起手「車七平五」「車四平五」或「車四進一」看似兇狠，卻會被黑方 4 到 9 步反殺" },
  { id: "sacrifice", title: "連棄雙車", detail: "先後棄掉兩隻大車，把黑將與黑士引離守位" },
  { id: "win", title: "立傾敵國", detail: "連棄雙車騰挪炮位，馬六進七，6 步之內將死黑方破局" },
];
export function liqingCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "c8e8" || u[0] === "f8e8" || u[0] === "f8f9")) ids.push("trap");
  if (u[0] === "c8c9" && u[1] === "c9d9") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "c8c9") ids.push("win");
  return ids;
}

export const XILIU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 50 種走法裡有 48 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤搶中路", detail: "起手「車八平五」不會一步被殺，卻會被黑方 2 步反殺" },
  { id: "sacrifice", title: "連棄雙車", detail: "先棄右車破象士、再棄左車中路開門，讓雙炮在中線會師" },
  { id: "win", title: "細柳屯兵", detail: "連棄雙車清理中路，重炮成殺，7 步之內將死黑方破局" },
];
export function xiliuCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "b8e8") ids.push("trap");
  if (u[0] === "h7h9" && u[2] === "g9f9") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "h7h9") ids.push("win");
  return ids;
}

export const ZHANRU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 45 種走法裡有 44 種，下一手就被黑方絕殺" },
  { id: "sacrifice", title: "棄車沉底", detail: "起手棄車將軍把黑將拉到六路線，再沉第二隻車破象鎖宮" },
  { id: "cannons", title: "雙炮壓陣", detail: "兩門紅炮相繼挺進八路線，逼黑將一步步上浮" },
  { id: "win", title: "戰如烈火", detail: "棄車開道、雙炮壓頂、退車成殺，6 步之內將死黑方破局" },
];
export function zhanruCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (u[0] === "f2f9" && u[1] === "h5h9") ids.push("sacrifice");
  if (u[0] === "f2f9" && u[3] === "d2d8") ids.push("cannons");
  if (end === "red_win" && u[0] === "f2f9") ids.push("win");
  return ids;
}

export const JINGZHONG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 40 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵六進一」或「馬二退三」不會一步被殺，卻會被黑方 7 步或 5 步反殺" },
  { id: "sacrifice", title: "棄車騰挪", detail: "棄車破象再進兵躍馬、棄車抽開黑車，讓中路紅炮一擊致勝" },
  { id: "win", title: "精忠報國", detail: "連環棄子騰出炮路，炮五平四，5 步之內將死黑方破局" },
];
export function jingzhongCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "d8d9" || u[0] === "h9g7")) ids.push("trap");
  if (u[0] === "g6g9" && u[3] === "a8e8") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "g6g9") ids.push("win");
  return ids;
}

export const QIANHOU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 36 種走法裡有 35 種，下一手就被黑方絕殺" },
  { id: "knight", title: "棄車臥槽", detail: "起手棄車引將，隨即進馬退馬鎖住中路與肋道" },
  { id: "cannons", title: "雙炮會師", detail: "兩門紅炮相繼平到四路線，前後呼應" },
  { id: "win", title: "前後絕倫", detail: "棄車引將、雙炮會師四路線，6 步之內將死黑方破局" },
];
export function qianhouCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (u[0] === "f2f9" && u[1] === "g6h8") ids.push("knight");
  if (u[0] === "f2f9" && u[3] === "i2f2") ids.push("cannons");
  if (end === "red_win" && u[0] === "f2f9") ids.push("win");
  return ids;
}

export const QUNSHU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 51 種走法裡有 46 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵五平六」「兵五進一」「車七平六」或「炮八退一」不會一步被殺，卻會被黑方 2 到 8 步反殺" },
  { id: "sacrifice", title: "連棄雙車", detail: "連續棄掉雙車牽制黑象與黑炮，再出動雙炮與紅馬連環合圍" },
  { id: "win", title: "群鼠爭穴", detail: "連棄雙車佈下炮網，紅馬連跳成殺，7 步之內將死黑方破局" },
];
export function qunshuCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "e8d8" || u[0] === "e8e9" || u[0] === "c7d7" || u[0] === "b2b1")) ids.push("trap");
  if (u[0] === "c7c9" && u[1] === "h7d7") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "c7c9") ids.push("win");
  return ids;
}

export const SANXIAN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 35 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車七進一」「車七平六」或「炮三平六」不會一步被殺，卻會被黑方 8 到 11 步反殺" },
  { id: "sacrifice", title: "棄車棄炮", detail: "連棄雙車與紅炮清開九宮，讓紅馬高兵直逼黑將" },
  { id: "win", title: "三獻刖足", detail: "棄車棄炮開道，馬兵配合兵八平七，7 步之內將死黑方破局" },
];
export function sanxianCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "c8c9" || u[0] === "c8d8" || u[0] === "g6d6")) ids.push("trap");
  if (u[0] === "h0h9" && u[3] === "g6d6") ids.push("sacrifice");
  if (end === "red_win" && u[0] === "h0h9") ids.push("win");
  return ids;
}

export const SANQING_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "躲帥反被殺", detail: "起手「帥五平四」不會一步被殺，卻會被黑方 4 步反殺" },
  { id: "rooks", title: "雙車上下夾擊", detail: "棄兵引將後，雙車沿三路線進退騰挪，連棄雙車打通四路線" },
  { id: "win", title: "三請諸葛", detail: "雙車連番調度後重炮會師四路線，9 步之內將死黑方破局" },
];
export function sanqingCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "e0f0") ids.push("trap");
  if (u[0] === "g9f9" && u[1] === "g4g9" && u[2] === "g0g8") ids.push("rooks");
  if (end === "red_win" && u[0] === "g9f9") ids.push("win");
  return ids;
}

export const SANQI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 49 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵六進一」、「炮二進三」、「兵六平五」、「帥五平四」、「車六平四」、「車六平三」、「車三平四」、「車三退一」、「炮一平四」、「炮一平三」、「炮一平二」不會一步被殺，卻會被黑方 2 到 8 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「兵六進一」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "三氣周瑜", detail: "最後「炮二平五」成殺，5 步之內將死黑方破局" },
];
export function sanqiCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "d8d9" || u[0] === "h6h9" || u[0] === "d8e8" || u[0] === "e0f0" || u[0] === "d5f5" || u[0] === "d5g5" || u[0] === "g6f6" || u[0] === "g6g5" || u[0] === "i4f4" || u[0] === "i4g4" || u[0] === "i4h4")) ids.push("trap");
  if (u[0] === "i4i9" && u[1] === "d8d9") ids.push("attack");
  if (end === "red_win" && u[0] === "i4i9") ids.push("win");
  return ids;
}

export const PINGMA_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 46 種走法裡有 44 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「馬三進四」不會一步被殺，卻會被黑方 5 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「馬三進五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "憑馬渡江", detail: "最後「炮九進一」成殺，5 步之內將死黑方破局" },
];
export function pingmaCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "g4f6")) ids.push("trap");
  if (u[0] === "f4d4" && u[1] === "g4e5") ids.push("attack");
  if (end === "red_win" && u[0] === "f4d4") ids.push("win");
  return ids;
}

export const QUNHU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮五平六」不會一步被殺，卻會被黑方 2 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「馬二進四」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "群虎爭餐", detail: "最後「炮八進二」成殺，5 步之內將死黑方破局" },
];
export function qunhuCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "e2d2")) ids.push("trap");
  if (u[0] === "b8d8" && u[1] === "h8f9") ids.push("attack");
  if (end === "red_win" && u[0] === "b8d8") ids.push("win");
  return ids;
}

export const JINGXING_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 47 種走法裡有 44 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「馬八退六」、「馬八進六」不會一步被殺，卻會被黑方 3 到 7 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「馬八退六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "徑行自遂", detail: "最後「車九進五」成殺，8 步之內將死黑方破局" },
];
export function jingxingCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "b8d7" || u[0] === "b8d9")) ids.push("trap");
  if (u[0] === "d6d8" && u[1] === "b8d7") ids.push("attack");
  if (end === "red_win" && u[0] === "d6d8") ids.push("win");
  return ids;
}

export const JINMEN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 38 種走法裡有 35 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮八進三」、「車九平五」不會一步被殺，卻會被黑方 2 到 8 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「炮八進三」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "金門待漏", detail: "最後「車九平五」成殺，6 步之內將死黑方破局" },
];
export function jinmenCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "b6b9" || u[0] === "a8e8")) ids.push("trap");
  if (u[0] === "i8i9" && u[1] === "b6b9") ids.push("attack");
  if (end === "red_win" && u[0] === "i8i9") ids.push("win");
  return ids;
}

export const WEIZHEN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 36 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵三進一」、「車八退八」不會一步被殺，卻會被黑方 2 到 9 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「炮五進四」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "威鎮四海", detail: "最後「炮三進六」成殺，8 步之內將死黑方破局" },
];
export function weizhenCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "g8g9" || u[0] === "b8b0")) ids.push("trap");
  if (u[0] === "g8f8" && u[1] === "e2e6") ids.push("attack");
  if (end === "red_win" && u[0] === "g8f8") ids.push("win");
  return ids;
}

export const MENGHU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 54 種走法裡有 50 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車五進五」、「炮八平五」、「車六退四」不會一步被殺，卻會被黑方 4 到 6 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車五進五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "猛虎入山", detail: "最後「炮八進三」成殺，6 步之內將死黑方破局" },
];
export function menghuCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "e3e8" || u[0] === "b5e5" || u[0] === "d4d0")) ids.push("trap");
  if (u[0] === "d4d9" && u[1] === "e3e8") ids.push("attack");
  if (end === "red_win" && u[0] === "d4d9") ids.push("win");
  return ids;
}

export const FENGSHAN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 40 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「前車進三」、「後車平四」不會一步被殺，卻會被黑方 3 到 8 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車五進七」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "逢山開路", detail: "最後「馬八退六」成殺，8 步之內將死黑方破局" },
];
export function fengshanCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "e6e9" || u[0] === "e2f2")) ids.push("trap");
  if (u[0] === "e6f6" && u[1] === "e2e9") ids.push("attack");
  if (end === "red_win" && u[0] === "e6f6") ids.push("win");
  return ids;
}

export const FANGMI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 37 種走法裡有 34 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵三進一」、「兵三平四」不會一步被殺，卻會被黑方 6 到 8 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車七平四」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "放彌六合", detail: "最後「馬八進六」成殺，5 步之內將死黑方破局" },
];
export function fangmiCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "g8g9" || u[0] === "g8f8")) ids.push("trap");
  if (u[0] === "g7f7" && u[1] === "c8f8") ids.push("attack");
  if (end === "red_win" && u[0] === "g7f7") ids.push("win");
  return ids;
}

export const XUEYE_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 43 種走法裡有 39 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵六平五」、「後炮進二」、「兵六進一」不會一步被殺，卻會被黑方 3 到 10 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「兵六平五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "雪夜訪戴", detail: "最後「車三平四」成殺，8 步之內將死黑方破局" },
];
export function xueyeCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "d8e8" || u[0] === "e5e7" || u[0] === "d8d9")) ids.push("trap");
  if (u[0] === "f5f9" && u[1] === "d8e8") ids.push("attack");
  if (end === "red_win" && u[0] === "f5f9") ids.push("win");
  return ids;
}

export const ZHIZAO_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 40 種走法裡有 37 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車一進二」、「車五平六」不會一步被殺，卻會被黑方 5 到 10 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車一平五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "5步絕殺", detail: "紅方起手唯一勝著「車五進一」，以「車六平四」等手在 5 步內將死黑方" },
];

export function zhizaoCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "i7i9" || u[0] === "e8d8")) ids.push("trap");
  if (u[0] === "e8e9" && u[1] === "i7e7") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const TUIXIAN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 37 種走法裡有 33 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮七進七」、「兵四平五」、「兵四進一」不會一步被殺，卻會被黑方 5 到 6 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「兵四平五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "5步絕殺", detail: "紅方起手唯一勝著「車八進二」，以「炮九平七」等手在 5 步內將死黑方" },
];

export function tuixianCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "c2c9" || u[0] === "f8e8" || u[0] === "f8f9")) ids.push("trap");
  if (u[0] === "b7b9" && u[1] === "f8e8") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const YUANFEI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 33 種走法裡有 30 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車六進九」、「馬四退六」不會一步被殺，卻會被黑方 2 到 7 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車六進九」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "6步絕殺", detail: "紅方起手唯一勝著「馬四進二」，以「馬七退六」等手在 6 步內將死黑方" },
];

export function yuanfeiCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "d0d9" || u[0] === "f8d7")) ids.push("trap");
  if (u[0] === "f8h9" && u[1] === "d0d9") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const DIYANG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 44 種走法裡有 39 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵四進一」、「兵六平五」、「兵四平五」、「兵六進一」不會一步被殺，卻會被黑方 3 到 7 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「兵六平五」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "9步絕殺", detail: "紅方起手唯一勝著「兵三平四」，以「炮九進三」等手在 9 步內將死黑方" },
];

export function diyangCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "f8f9" || u[0] === "d8e8" || u[0] === "f8e8" || u[0] === "d8d9")) ids.push("trap");
  if (u[0] === "g9f9" && u[1] === "d8e8") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const CHUMU_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 36 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「馬四進三」、「車六進一」不會一步被殺，卻會被黑方 2 到 5 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「馬四進六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "9步絕殺", detail: "紅方起手唯一勝著「車六平五」，以「車四進一」等手在 9 步內將死黑方" },
];

export function chumuCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "f6g8" || u[0] === "d8d9")) ids.push("trap");
  if (u[0] === "d8e8" && u[1] === "f6d7") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const XINGRONG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 52 種走法裡有 40 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車六平五」、「炮九平八」、「炮九平七」、「車九平八」等不會一步被殺，卻會被黑方 2 到 3 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車九平六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "5步絕殺", detail: "紅方起手唯一勝著「車六進一」，以「車六進四」等手在 5 步內將死黑方" },
];

export function xingrongCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "d8e8" || u[0] === "a2b2" || u[0] === "a2c2" || u[0] === "a5b5" || u[0] === "a5c5" || u[0] === "d8b8" || u[0] === "d8c8" || u[0] === "e1f0" || u[0] === "e3b3" || u[0] === "e3c3" || u[0] === "g4e2")) ids.push("trap");
  if (u[0] === "d8d9" && u[1] === "a5d5") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const ZAOBI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 46 種走法裡有 41 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮八進三」、「車一平四」、「車一進四」、「車七退三」不會一步被殺，卻會被黑方 2 到 5 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車一平四」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "6步絕殺", detail: "紅方起手唯一勝著「馬五進三」，以「炮五平四」等手在 6 步內將死黑方" },
];

export function zaobiCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "b6b9" || u[0] === "i5f5" || u[0] === "i5i9" || u[0] === "c8c5")) ids.push("trap");
  if (u[0] === "e6g7" && u[1] === "i5f5") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const MINMIAN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 44 種走法裡有 39 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「兵四平五」、「兵四進一」、「車六進一」、「車六退七」不會一步被殺，卻會被黑方 2 到 9 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車三平六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "5步絕殺", detail: "紅方起手唯一勝著「車六平五」，以「兵四進一」等手在 5 步內將死黑方" },
];

export function minmianCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "f8e8" || u[0] === "f8f9" || u[0] === "d8d9" || u[0] === "d8d1")) ids.push("trap");
  if (u[0] === "d8e8" && u[1] === "g7d7") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const PIMA_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 34 種走法裡有 26 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「車二平四」、「馬六退八」、「馬六退四」、「馬六進八」等不會一步被殺，卻會被黑方 2 到 9 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「車五平六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "6步絕殺", detail: "紅方起手唯一勝著「馬六進五」，以「車七進二」等手在 6 步內將死黑方" },
];

export function pimaCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "h9f9" || u[0] === "d3b2" || u[0] === "d3f2" || u[0] === "d3b4" || u[0] === "d3f4" || u[0] === "d3c5" || u[0] === "d2c2")) ids.push("trap");
  if (u[0] === "d3e5" && u[1] === "e6d6") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const YANCHE_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 39 種走法裡有 32 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮九平六」、「炮九進六」、「炮一平六」、「炮九退三」等不會一步被殺，卻會被黑方 2 到 5 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「炮九平六」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "4步絕殺", detail: "紅方起手唯一勝著「炮一進六」，以「炮六平四」等手在 4 步內將死黑方" },
];

export function yancheCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "a3d3" || u[0] === "a3a9" || u[0] === "i3d3" || u[0] === "a3a0" || u[0] === "a3g3" || u[0] === "i3g3")) ids.push("trap");
  if (u[0] === "i3i9" && u[1] === "a3d3") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const LUSHUAI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 67 種走法裡有 62 種，下一手就被黑方絕殺" },
  { id: "trap", title: "誤中誘殺", detail: "起手「炮一平五」、「車八平五」、「炮二平五」、「車一平四」不會一步被殺，卻會被黑方 7 到 9 步反殺" },
  { id: "attack", title: "連將進逼", detail: "起手叫將後，紅方以「炮二退一」等著法步步進逼，不讓黑將喘息" },
  { id: "win", title: "9步絕殺", detail: "紅方起手唯一勝著「炮二進五」，以「兵七平六」等手在 9 步內將死黑方" },
];

export function lushuaiCodexUnlockedBy(run) {
  const u = run.redUcis || [];
  const end = run.end;
  const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && (u[0] === "i5e5" || u[0] === "b8e8" || u[0] === "h4e4" || u[0] === "i9f9")) ids.push("trap");
  if (u[0] === "h4h9" && u[1] === "h9h8") ids.push("attack");
  if (end === "red_win") ids.push("win");
  return ids;
}

export const PAODA_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 15 種走法裡有 13 種，下一手就被黑方絕殺" },
  { id: "bottom", title: "炮打底車", detail: "起手「炮四退八」打底下的車，黑方將四進一，10 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "hold", title: "炮打左狼", detail: "起手「炮四平八」打左邊的車，一路守和《炮打兩狼關》" },
];
export function paodaCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "f9f1") ids.push("bottom");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (end === "draw" && u[0] === "f9b9") ids.push("hold");
  return ids;
}

export const XIAOZHENGDONG_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 47 種走法裡有 42 種，下一手就被黑方絕殺" },
  { id: "cannon", title: "前炮搶將", detail: "起手「前炮平四」，黑方車六進一，21 步被殺" },
  { id: "rook", title: "車進底線", detail: "起手「車二進五」，黑方炮五平八，7 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "hold", title: "唯一活路", detail: "起手「兵五進一」，一路守和《小征東》" },
];
export function xiaozhengdongCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "i6f6") ids.push("cannon");
  if (end === "black_win" && u[0] === "h4h9") ids.push("rook");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (end === "draw" && u[0] === "e8e9") ids.push("hold");
  return ids;
}

export const DAZHENGXI_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 47 種走法裡有 42 種，下一手就被黑方絕殺" },
  { id: "pawn", title: "吃炮貪功", detail: "起手「兵五進一」吃炮，黑方將六平五，17 步被殺" },
  { id: "rook", title: "車進底線", detail: "起手「車一進五」，7 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "hold", title: "唯一活路", detail: "起手「前炮平四」，一路守和《大征西》" },
];
export function dazhengxiCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "e8e9") ids.push("pawn");
  if (end === "black_win" && u[0] === "i4i9") ids.push("rook");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (end === "draw" && u[0] === "g6f6") ids.push("hold");
  return ids;
}


/** V5.9.2 紅先黑勝的兩局：古譜／引擎都判紅方必輸，圖鑑記錄敗法和撐過的回合數。 */
export const HONGMEN_CODEX_ENTRIES = [
  { id: "instant", title: "一步秒殺", detail: "起手 45 種走法裡有 41 種，下一手就被黑方絕殺" },
  { id: "rook", title: "車口送將", detail: "起手「車五平六」將軍，黑方將四退一，7 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "s10", title: "撐過 10 回合", detail: "在紅方必輸的《鴻門宴》撐過 10 回合" },
  { id: "s20", title: "撐過 20 回合", detail: "在紅方必輸的《鴻門宴》撐過 20 回合" },
];
export function hongmenCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u.length === 1) ids.push("instant");
  if (end === "black_win" && u[0] === "e8d8") ids.push("rook");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (u.length >= 10) ids.push("s10");
  if (u.length >= 20) ids.push("s20");
  return ids;
}

export const HUOSHAO_CODEX_ENTRIES = [
  { id: "rook", title: "車離中路", detail: "起手「車五平四」，黑方象五進七，15 步被殺" },
  { id: "perp", title: "長將作負", detail: "一將再將不肯變著，同一局面第三次出現：按現行棋規長將作負" },
  { id: "s10", title: "撐過 10 回合", detail: "在紅方必輸的《火燒連營》撐過 10 回合" },
  { id: "s20", title: "撐過 20 回合", detail: "在紅方必輸的《火燒連營》撐過 20 回合（古譜首著「車三進四」最多能撐 37 回合）" },
];
export function huoshaoCodexUnlockedBy(run) {
  const u = run.redUcis || []; const end = run.end; const ids = [];
  if (end === "black_win" && u[0] === "e8f8") ids.push("rook");
  if (end === "black_win" && run.perp) ids.push("perp");
  if (u.length >= 10) ids.push("s10");
  if (u.length >= 20) ids.push("s20");
  return ids;
}
