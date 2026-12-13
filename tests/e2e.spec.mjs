import { expect, test } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { Position } from "../js/xiangqi.js";

const tree = JSON.parse(readFileSync(new URL("../data/qixing_tree.json", import.meta.url), "utf8"));
const HOLDING = ["h2f2", "f7f8", "g0g8", "h0h1", "h1e1", "e0e1", "e1e2", "d8c8", "c8d8"];
const FLASH = ["h2f2", "f7f8", "g0g8", "h0h9"];

mkdirSync("/opt/cursor/artifacts", { recursive: true });

function nextKey(key, uci, reply) {
  const pos = new Position(key);
  pos.make(uci);
  pos.make(reply);
  return pos.key();
}

function startKey() {
  return Object.keys(tree.nodes).find((k) => tree.nodes[k].ply === 0);
}

function walk(ucis) {
  let key = startKey();
  const replies = [];
  for (const uci of ucis) {
    const move = tree.nodes[key].moves.find((m) => m.uci === uci);
    if (!move) throw new Error("missing " + uci);
    replies.push(move);
    if (move.end === "black_win" || move.end === "draw" || move.end === "red_win" || move.end === "ongoing") {
      return { key, move, replies };
    }
    key = nextKey(key, uci, move.replyUci);
  }
  return { key, move: null, replies };
}

function shortestMate(key) {
  const queue = [{ key, moves: [] }];
  const seen = new Set([key]);
  while (queue.length) {
    const cur = queue.shift();
    const node = tree.nodes[cur.key];
    if (!node) continue;
    const win = node.moves.find((m) => m.end === "black_win");
    if (win) return cur.moves.concat(win.uci);
    for (const move of node.moves) {
      if (move.end) continue;
      const nk = nextKey(cur.key, move.uci, move.replyUci);
      if (seen.has(nk) || !tree.nodes[nk]) continue;
      seen.add(nk);
      queue.push({ key: nk, moves: cur.moves.concat(move.uci) });
    }
  }
  return null;
}

function attachErrors(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return errors;
}

async function boot(page, name) {
  await page.goto("/");
  await expect(page.getByTestId("sq-e0")).toHaveAttribute("data-piece", "K");
  await expect(page.getByTestId("nickname-modal")).toBeVisible();
  if (name) {
    await page.getByTestId("nickname-input").fill(name);
    await page.getByTestId("nickname-start").click();
  } else {
    await page.getByTestId("nickname-skip").click();
  }
  await expect(page.getByTestId("nickname-modal")).toBeHidden();
  await expect(page.getByTestId("nickname-chip")).toHaveText(name || "匿名棋客");
}

async function play(page, uci) {
  const before = Number(await page.locator("#game").getAttribute("data-turn"));
  await page.getByTestId("sq-" + uci.slice(0, 2)).click();
  await page.getByTestId("sq-" + uci.slice(2)).click();
  await expect(page.locator("#game")).toHaveAttribute("data-turn", String(before + 1), { timeout: 15000 });
  await expect(page.locator("#game")).toHaveAttribute("data-busy", "0");
}

test("board, holding line, pure-blood card, and copy", async ({ page }) => {
  const errors = attachErrors(page);
  await boot(page, "測試棋客");
  const board = page.getByTestId("board");
  await expect(board).toContainText("楚河");
  await expect(board).toContainText("漢界");
  await expect(board).toContainText("俥");
  await expect(board).toContainText("傌");
  await expect(board).toContainText("帥");
  await expect(board).toContainText("將");
  await page.screenshot({ path: "/opt/cursor/artifacts/qixing-board.png" });

  await play(page, HOLDING[0]);
  await expect(page.getByTestId("comment")).toContainText("炮二平四是這裡唯一不輸的著法");
  for (const uci of HOLDING.slice(1)) await play(page, uci);

  await expect(page.locator("#game")).toHaveAttribute("data-status", "draw");
  const card = page.getByTestId("result-card");
  await expect(card).toBeVisible();
  await expect(card).toContainText("破局成功！");
  await expect(card).toContainText("成功守和《七星聚會》！");
  await expect(page.getByTestId("pure-badge")).toBeVisible();
  await expect(page.getByTestId("pure-badge")).toContainText("無悔棋・純血破局");
  await expect(page.getByTestId("result-nick")).toHaveText("測試棋客");
  await expect(page.getByTestId("result-moves")).toHaveText("9 回合");
  await expect(page.getByTestId("result-time")).toHaveText(/^\d{2}:\d{2}$/);
  await expect(page.getByTestId("result-move")).toContainText("兵七平六");
  await page.screenshot({ path: "/opt/cursor/artifacts/qixing-pure-blood.png" });

  await page.getByTestId("copy-taunt").click();
  await expect(page.getByTestId("copy-taunt")).toHaveText("已複製！");
  const taunt = await card.getAttribute("data-taunt");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(taunt);
  expect(copied).toContain("七星聚會");
  expect(copied).toContain("純血");
  expect(copied).toContain(page.url());

  await expect(page.getByTestId("leaderboard")).toContainText("測試棋客");
  await expect(page.getByTestId("leaderboard")).toContainText("純血");
  await page.getByTestId("result-codex").click();
  await expect(page.locator('[data-codex="hold"]')).toHaveAttribute("data-unlocked", "1");
  expect(errors).toEqual([]);
});

test("discovered check on move 4 mates and unlocks the codex", async ({ page }) => {
  const errors = attachErrors(page);
  await boot(page, "陷阱客");
  for (const uci of FLASH) await play(page, uci);
  await expect(page.getByTestId("callout")).toContainText("閃將");
  await expect(page.getByTestId("comment")).toContainText("象五退七");
  await expect(page.getByTestId("comment")).toContainText("閃將");
  await page.screenshot({ path: "/opt/cursor/artifacts/qixing-discover.png" });

  const after = walk(FLASH);
  const rest = shortestMate(after.key);
  expect(rest).toBeTruthy();
  for (const uci of rest) await play(page, uci);

  await expect(page.locator("#game")).toHaveAttribute("data-status", "black_win");
  await expect(page.getByTestId("result-card")).toContainText("踩進陷阱！被黑方絕殺！");
  await expect(page.getByTestId("pure-badge")).toBeHidden();
  await page.getByTestId("result-codex").click();
  await expect(page.getByTestId("codex-modal")).toBeVisible();
  await expect(page.locator('[data-codex="discover"]')).toHaveAttribute("data-unlocked", "1");
  await expect(page.getByTestId("codex-progress")).toContainText("已解鎖 1/6");
  await page.screenshot({ path: "/opt/cursor/artifacts/qixing-codex.png" });
  expect(errors).toEqual([]);
});

test("undo, hint, reset, nickname, blocked rook, codex, and fallback", async ({ page }) => {
  const errors = attachErrors(page);
  await boot(page, "江湖客");
  await expect(page.getByTestId("remote-banner")).toContainText("全服累計挑戰次數 & 公開積分榜即將接通");
  await expect(page.getByText("野馬操田")).toBeVisible();
  await expect(page.getByText("千里獨行")).toBeVisible();
  await expect(page.getByText("蚯蚓降龍")).toBeVisible();
  await expect(page.getByText("街頭騙局系列")).toBeVisible();
  await expect(page.getByText("免費挑戰中")).toBeVisible();
  await expect(page.getByText("即將開放").first()).toBeVisible();

  await page.getByTestId("sq-h0").click();
  await page.getByTestId("sq-h9").click();
  await expect(page.getByTestId("toast")).toContainText("被自己的炮二");
  await expect(page.getByTestId("toast")).toBeHidden({ timeout: 6000 });
  await page.getByTestId("sq-h6").click();
  await expect(page.getByTestId("toast")).toContainText("走不到九路");

  await page.getByTestId("hint").click();
  await expect(page.getByTestId("hint-arrow")).toBeVisible();
  await expect(page.getByTestId("comment")).toContainText("炮二平四");
  await expect(page.getByTestId("purity")).toHaveText("已用輔助");

  await page.getByTestId("reset").click();
  await expect(page.getByTestId("sq-h2")).toHaveAttribute("data-piece", "C");
  await expect(page.locator("#game")).toHaveAttribute("data-turn", "0");
  await expect(page.getByTestId("purity")).toHaveText("純血挑戰中");
  await expect(page.getByTestId("hint-arrow")).toHaveCount(0);

  await play(page, "h2f2");
  await expect(page.getByTestId("sq-h2")).toHaveAttribute("data-piece", "");
  await page.getByTestId("undo").click();
  await expect(page.getByTestId("sq-h2")).toHaveAttribute("data-piece", "C");
  await expect(page.locator("#game")).toHaveAttribute("data-turn", "0");
  await expect(page.getByTestId("purity")).toHaveText("已用輔助");

  await page.getByTestId("reset").click();
  await page.getByTestId("sfx-toggle").click();
  await expect(page.getByTestId("sfx-toggle")).toHaveText("靜音");
  await page.getByTestId("sfx-toggle").click();
  await expect(page.getByTestId("sfx-toggle")).toHaveText("音效");

  await page.getByTestId("nickname-chip").click();
  await page.getByTestId("nickname-input").fill("棋客甲");
  await page.getByTestId("nickname-start").click();
  await expect(page.getByTestId("nickname-chip")).toHaveText("棋客甲");

  await page.getByTestId("codex-open").click();
  const codex = page.getByTestId("codex-modal");
  await expect(codex).toBeVisible();
  for (const title of ["一步秒殺", "經典閃將", "棄車自爆", "貪兵遇險", "退炮失先", "唯一活路"]) {
    await expect(codex).toContainText(title);
  }
  await expect(page.getByTestId("codex-progress")).toContainText("已解鎖");
  await page.getByTestId("codex-close").click();
  await expect(codex).toBeHidden();

  const arrived = walk(["g0g9", "h2h1"]);
  expect(arrived.move.uci).toBe("h2h1");
  expect(arrived.move.end).toBe("ongoing");
  const after = new Position(arrived.key);
  after.make(arrived.move.uci);
  after.make(arrived.move.replyUci);
  const nextUci = after.legalMoves()[0].uci;

  await page.getByTestId("reset").click();
  await play(page, "g0g9");
  await play(page, "h2h1");
  await expect(page.getByTestId("fallback-badge")).toBeVisible();
  await expect(page.getByTestId("fallback-badge")).toContainText("本地 AI");
  await expect(page.getByTestId("callout")).toContainText("閃將");
  await play(page, nextUci);
  await expect(page.locator("#game")).toHaveAttribute("data-fallback", "1");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  expect(wide).toBe(false);
  expect(errors).toEqual([]);
});
