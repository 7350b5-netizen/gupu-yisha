/** 陷阱死法圖鑑。一次解鎖就記在本機，不隨悔棋收回。 */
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
