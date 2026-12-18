/**
 * V5.15 棋盤中央彈出提示：單一共用組件（古譜殘局 index.html 與 江湖對弈 duiyi.html 共用）。
 *   吃！            → 圓形朱砂紅印章（雙金圈、亮白粗楷、蓋章彈出）
 *   將軍！／閃將！  → 深玄紅烏木漆牌＋燙金邊框＋金白大字
 *   同一手兩者同時  → 上下兩顆章分層排布，各自清楚
 * 容器 #callout 永遠 pointer-events:none，不擋棋子點擊。
 */

/** 閃將：走完後對方被將軍，且把剛走到的那顆子拿掉，對方仍然被將軍（另一顆子或將帥照面在將軍）。 */
export function isDiscoveredCheck(pos, toSq) {
  try {
    if (!pos.isCheck()) return false;
    const x = toSq.charCodeAt(0) - 97, y = Number(toSq[1]);
    const moved = pos.board[y][x];
    if (!moved) return false;
    const opp = pos.side; // side to move after the move = the side that may be in check
    pos.board[y][x] = null;
    pos._check = {};
    const still = pos.inCheck(opp);
    pos.board[y][x] = moved;
    pos._check = {};
    return still;
  } catch {
    return false;
  }
}

/** Render the callout text ("吃！" / "將軍！" / "閃將！" / "吃！\n閃將！" …) as seals. Empty text hides it. */
export function renderCallout(el, text) {
  if (!el) return;
  const parts = String(text || "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) {
    el.hidden = true;
    el.replaceChildren();
    el.dataset.key = "";
    return;
  }
  const key = parts.join("|");
  el.hidden = false;
  if (el.dataset.key === key && el.childElementCount) return; // same callout already shown: don't restart the animation
  el.dataset.key = key;
  el.classList.toggle("callout-multi", parts.length > 1);
  const frag = document.createDocumentFragment();
  for (const p of parts) {
    const seal = document.createElement("span");
    const cap = /^吃/.test(p);
    seal.className = "co-seal " + (cap ? "co-cap" : "co-check");
    seal.dataset.kind = cap ? "capture" : /閃將/.test(p) ? "discovered" : "check";
    const t = document.createElement("span");
    t.className = "co-text";
    t.textContent = p.replace(/[！!？?。，,、]/g, ""); // V5.16 印章不帶標點
    seal.append(t);
    frag.append(seal);
  }
  el.replaceChildren(frag);
}
