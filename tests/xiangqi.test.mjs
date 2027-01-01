import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { chooseMove } from "../js/fallback-ai.js";
import { compareRuns } from "../js/api.js";
import { codexUnlockedBy } from "../js/codex.js";
import { Position, isBeyondBlocker, sameDirection } from "../js/xiangqi.js";

const tree = JSON.parse(readFileSync(new URL("../data/qixing_tree.json", import.meta.url), "utf8"));
const nodes = tree.nodes;

function diff(got, exp) {
  const missing = [...exp].filter((u) => !got.has(u));
  const extra = [...got].filter((u) => !exp.has(u));
  return { missing, extra };
}

test("every node key round-trips and legal moves match the tree", () => {
  const keys = Object.keys(nodes);
  assert.equal(keys.length, 221);
  let moves = 0;
  const problems = [];
  for (const key of keys) {
    const node = nodes[key];
    const pos = new Position(key);
    assert.equal(pos.key(), key, "key round-trip\n" + pos.dump());
    const got = new Set(pos.legalMoves().map((m) => m.uci));
    const exp = new Set(node.moves.map((m) => m.uci));
    moves += exp.size;
    if (got.size !== exp.size || [...exp].some((u) => !got.has(u))) {
      const d = diff(got, exp);
      problems.push(
        `ply ${node.ply} ${key}\n missing ${d.missing.join(" ")}\n extra ${d.extra.join(" ")}\n${pos.dump()}`
      );
      if (problems.length >= 6) break;
    }
  }
  assert.equal(problems.length, 0, problems.join("\n\n"));
  assert.equal(moves, 1852);
});

test("notation matches every red move and every black reply", () => {
  const bad = [];
  for (const [key, node] of Object.entries(nodes)) {
    const pos = new Position(key);
    for (const m of node.moves) {
      const cn = pos.notation(m.uci);
      if (cn !== m.cn) {
        bad.push(`red ${m.uci} got ${cn} want ${m.cn}\n${pos.dump()}`);
      }
      pos.make(m.uci);
      const reply = pos.notation(m.replyUci);
      const legal = pos.legalMoves().some((x) => x.uci === m.replyUci);
      if (!legal || reply !== m.replyCn) {
        bad.push(
          `reply ${m.uci}->${m.replyUci} legal=${legal} got ${reply} want ${m.replyCn}\n${pos.dump()}`
        );
      }
      pos.unmake();
      if (bad.length >= 8) break;
    }
    if (bad.length >= 8) break;
  }
  assert.equal(bad.length, 0, bad.join("\n\n"));
});

test("continuations, mates, and draws agree with the engine", () => {
  let mates = 0;
  let cont = 0;
  for (const [key, node] of Object.entries(nodes)) {
    for (const m of node.moves) {
      const pos = new Position(key);
      pos.make(m.uci);
      pos.make(m.replyUci);
      const next = pos.key();
      if (!m.end) {
        cont++;
        assert.ok(nodes[next], "missing continuation " + m.uci + " -> " + next);
      }
      if (m.end === "black_win") {
        mates++;
        const outcome = pos.outcome();
        assert.ok(outcome, "black_win but engine says play continues\n" + pos.dump());
        assert.equal(outcome.end, "black_win");
        assert.equal(outcome.reason, "checkmate");
      }
      if (m.end === "draw") {
        assert.equal(pos.outcome(), null);
      }
    }
  }
  assert.equal(mates, 1284);
  assert.ok(cont > 0);
});

test("root geometry: cannon screen, rook block, 31 legal moves", () => {
  const key = Object.keys(nodes).find((k) => nodes[k].ply === 0);
  const pos = new Position(key);
  const ucis = new Set(pos.legalMoves().map((m) => m.uci));
  assert.equal(ucis.size, 31);
  assert.ok(ucis.has("h2f2"));
  assert.ok(ucis.has("h2b2"));
  assert.ok(!ucis.has("h0h9"));
  assert.ok(!ucis.has("h2e2"));
  assert.equal(pos.notation("h2f2"), "炮二平四");
  assert.equal(pos.notation("g0g9"), "車三進九");
  assert.ok(isBeyondBlocker(pos, "h0", "h9"));
  assert.ok(isBeyondBlocker(pos, "h0", "h5"));
  assert.ok(isBeyondBlocker(pos, "h0", "h2"));
  assert.equal(isBeyondBlocker(pos, "h0", "h1"), false);
  assert.ok(sameDirection("h0", "h9", "h5"));
  assert.equal(sameDirection("h0", "h9", "i0"), false);
});

test("flying general, horse leg, elephant eye, advisor palace", () => {
  const face = new Position("4k4/9/9/9/9/9/9/9/9/4K4 w");
  assert.equal(face.isCheck(), true);
  assert.deepEqual(
    face.legalMoves().map((m) => m.uci).sort(),
    ["e0d0", "e0f0"]
  );

  const blocked = new Position("4k4/9/9/9/4P4/9/9/9/9/4K4 w");
  const pawns = new Set(blocked.legalMoves().map((m) => m.uci));
  assert.ok(pawns.has("e5e6"));
  assert.ok(pawns.has("e0e1"));
  assert.ok(!pawns.has("e5d5"));
  assert.ok(!pawns.has("e5f5"));

  const horse = new Position("3k5/9/9/9/9/9/9/1p7/1N7/4K4 w");
  const hops = new Set(horse.legalMoves().filter((m) => m.piece === "N").map((m) => m.uci));
  assert.ok(!hops.has("b1a3"));
  assert.ok(!hops.has("b1c3"));
  assert.ok(hops.has("b1d2"));

  const elephant = new Position("3k5/9/9/9/9/9/9/9/3p5/2B1K4 w");
  const steps = new Set(elephant.legalMoves().filter((m) => m.piece === "B").map((m) => m.uci));
  assert.ok(steps.has("c0a2"));
  assert.ok(!steps.has("c0e2"));

  const river = new Position("3k5/9/9/9/9/4B4/9/9/9/4K4 w");
  const cross = river.legalMoves().filter((m) => m.piece === "B").map((m) => m.uci);
  assert.ok(cross.includes("e4c2"));
  assert.ok(cross.includes("e4g2"));
  assert.ok(!cross.includes("e4c6"));
  assert.ok(!cross.includes("e4g6"));

  const pinned = new Position("4k4/9/9/9/9/9/9/9/4A4/4K4 w");
  assert.equal(pinned.kingsFace(), false);
  assert.deepEqual(pinned.legalMoves().filter((m) => m.piece === "A"), []);

  const advisor = new Position("3k5/9/9/9/9/9/9/9/4A4/4K4 w");
  const adv = advisor.legalMoves().filter((m) => m.piece === "A").map((m) => m.uci).sort();
  assert.deepEqual(adv, ["e1d0", "e1d2", "e1f0", "e1f2"]);
});

test("checkmate and 困斃", () => {
  const mate = new Position("3k5/9/9/9/9/9/9/9/3p1p3/r3K4 w");
  assert.equal(mate.isCheckmate(), true);
  assert.equal(mate.outcome().end, "black_win");
  assert.equal(mate.outcome().reason, "checkmate");

  const stale = new Position("4k4/9/9/9/9/9/9/4p4/3p1p3/4K4 w");
  assert.equal(stale.isCheck(), false);
  assert.equal(stale.isStalemate(), true);
  assert.equal(stale.outcome().reason, "stalemate");
  assert.equal(stale.outcome().end, "black_win");
});

test("make/unmake restores the key", () => {
  const key = Object.keys(nodes).find((k) => nodes[k].ply === 0);
  const pos = new Position(key);
  const before = pos.fen();
  for (const m of pos.legalMoves()) {
    pos.make(m.uci);
    pos.unmake();
  }
  assert.equal(pos.fen(), before);
});

test("fallback AI returns a legal move and finds mate in one", () => {
  const key = Object.keys(nodes).find((k) => nodes[k].ply === 0);
  const pos = new Position(key);
  const choice = chooseMove(pos, { maxDepth: 2, minDepth: 2, budgetMs: 2000, nodeLimit: 80000 });
  assert.ok(choice);
  assert.ok(pos.legalMoves().some((m) => m.uci === choice.uci));

  let mateFen = null;
  let mateUci = null;
  for (const [k, node] of Object.entries(nodes)) {
    const m = node.moves.find((x) => x.end === "black_win");
    if (!m) continue;
    const p = new Position(k);
    p.make(m.uci);
    mateFen = p.fen();
    mateUci = m.replyUci;
    break;
  }
  const black = new Position(mateFen);
  const hit = chooseMove(black, { maxDepth: 2, minDepth: 1, budgetMs: 2000, nodeLimit: 20000 });
  assert.equal(hit.uci, mateUci);
  black.make(hit.uci);
  assert.equal(black.isCheckmate(), true);
});

test("codex patterns and leaderboard ordering", () => {
  assert.deepEqual(
    codexUnlockedBy({ redUcis: ["d8c8"], replies: ["e2e1"], end: "black_win", firstCheck: false }),
    ["instant"]
  );
  assert.deepEqual(
    codexUnlockedBy({
      redUcis: ["h2f2", "f7f8", "g0g8", "h0h9", "g0g1"],
      replies: [],
      end: "black_win",
    }),
    ["discover"]
  );
  assert.deepEqual(codexUnlockedBy({ redUcis: ["g0g9"], replies: ["e7g9"], end: "black_win" }), ["sacrifice"]);
  assert.deepEqual(codexUnlockedBy({ redUcis: ["f7f8"], replies: ["f9f8"], end: "black_win", firstCheck: true }), [
    "pawn",
  ]);
  assert.deepEqual(codexUnlockedBy({ redUcis: ["h2h1"], replies: ["e9a9"], end: "black_win" }), ["cannon"]);
  assert.deepEqual(codexUnlockedBy({ redUcis: ["h2f2", "f7f8"], replies: [], end: "draw" }), ["hold"]);
  assert.deepEqual(codexUnlockedBy({ redUcis: ["h2f2", "f7f8"], replies: [], end: "black_win" }), []);

  const ranked = [
    { pure: false, outcome: "draw", elapsedMs: 1000, moves: 9 },
    { pure: true, outcome: "draw", elapsedMs: 5000, moves: 9 },
    { pure: false, outcome: "black_win", elapsedMs: 100, moves: 1 },
    { pure: true, outcome: "draw", elapsedMs: 2000, moves: 9 },
  ].sort(compareRuns);
  assert.equal(ranked[0].elapsedMs, 2000);
  assert.equal(ranked[1].elapsedMs, 5000);
  assert.equal(ranked[2].outcome, "draw");
  assert.equal(ranked[3].outcome, "black_win");

  // V5.18 Loss tier: surviving more moves ranks higher; equal moves → faster first. Clear tiers: fewer moves first, then faster.
  const losses = [
    { pure: false, outcome: "black_win", elapsedMs: 25000, moves: 1 },
    { pure: false, outcome: "black_win", elapsedMs: 44000, moves: 3 },
    { pure: false, outcome: "black_win", elapsedMs: 47000, moves: 4 },
    { pure: false, outcome: "black_win", elapsedMs: 46000, moves: 4 },
    { pure: false, outcome: "draw", elapsedMs: 90000, moves: 30 },
    { pure: false, outcome: "draw", elapsedMs: 60000, moves: 40 },
  ].sort(compareRuns);
  assert.deepEqual(losses.map((r) => r.outcome + ":" + r.moves + ":" + r.elapsedMs), [
    "draw:30:90000",
    "draw:40:60000",
    "black_win:4:46000",
    "black_win:4:47000",
    "black_win:3:44000",
    "black_win:1:25000",
  ]);
});

test("蚯蚓降龍 tree: 21 first moves, only 兵一進一 survives, 12 mate-in-1, codex unlocks", async () => {
  const { qiuyinCodexUnlockedBy, QIUYIN_CODEX_ENTRIES } = await import("../js/codex.js");
  const qy = JSON.parse(readFileSync(new URL("../data/qiuyin_tree.json", import.meta.url), "utf8"));
  assert.equal(qy.puzzle.id, "qiuyin-xianglong");
  assert.equal(qy.puzzle.startFen, "3ak4/4a4/4b4/9/2p6/5R2P/9/9/4p1p2/5K2R w - - 0 1");
  const start = new Position(qy.puzzle.startFen);
  const root = qy.nodes[start.key()];
  assert.equal(root.moves.length, 21);
  assert.equal(new Set(start.legalMoves().map((m) => m.uci)).size, 21);
  const alive = root.moves.filter((m) => !/^mate -/.test(m.score));
  assert.deepEqual(alive.map((m) => m.cn), ["兵一進一"]);
  assert.equal(root.best, "i4i5");
  assert.equal(root.moves.filter((m) => m.score === "mate -1" && m.end === "black_win").length, 12);
  assert.deepEqual(root.moves.filter((m) => m.score === "mate -2").map((m) => m.uci).sort(), ["f4f7", "f4f9"]);
  assert.deepEqual(root.moves.filter((m) => m.score === "mate -6").map((m) => m.uci), ["f4f8"]);
  assert.deepEqual(root.moves.filter((m) => m.score === "mate -9").map((m) => m.uci).sort(), ["f4f2", "f4f3", "f4f5", "f4f6", "i0h0"]);
  for (const m of root.moves) assert.equal(start.notation(m.uci), m.cn);
  assert.equal(QIUYIN_CODEX_ENTRIES.length, 6);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["f4c4"], end: "black_win" }), ["instant"]);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["f4f7", "x"], end: "black_win" }), ["sacrifice"]);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["f4f8", "x"], end: "black_win" }), ["dive"]);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["i0h0", "x"], end: "black_win" }), ["slow"]);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["i4i5", "i5i6", "x"], end: "black_win" }), ["rush"]);
  assert.deepEqual(qiuyinCodexUnlockedBy({ redUcis: ["i4i5", "i5h5"], end: "draw" }), ["hold"]);
});

// V5.18: leaderboard order = pure -> other clears -> losses; clears fewer moves first, then faster time
// (missing / non-positive time last), then earlier at, then id. Mirrors the Worker's GET /api/stats ORDER BY.
test("V5.18 leaderboard: fewer moves first, faster time tiebreak, missing time last", () => {
  const tag = (r) => [r.pure ? "P" : r.outcome, r.moves, r.elapsedMs, r.tag].join(":");
  const rows = [
    { tag: "a", pure: false, outcome: "red_win", moves: 14, elapsedMs: 30000 },
    { tag: "b", pure: false, outcome: "draw", moves: 19, elapsedMs: 50100 },
    { tag: "c", pure: false, outcome: "draw", moves: 19, elapsedMs: 51100 },
    { tag: "d", pure: true, outcome: "draw", moves: 40, elapsedMs: 200000 },
    { tag: "e", pure: false, outcome: "red_win", moves: 14, elapsedMs: 20000 },
    { tag: "f", pure: false, outcome: "draw", moves: 14, elapsedMs: 0 },
    { tag: "g", pure: false, outcome: "black_win", moves: 2, elapsedMs: 1000 },
    { tag: "h", pure: false, outcome: "black_win", moves: 9, elapsedMs: 90000 },
  ].sort(compareRuns);
  assert.deepEqual(rows.map((r) => r.tag), ["d", "e", "a", "f", "b", "c", "h", "g"]);
  const tie = [
    { tag: "late", pure: true, outcome: "draw", moves: 9, elapsedMs: 10000, at: "2026-12-20T00:00:00Z", id: "z" },
    { tag: "early", pure: true, outcome: "draw", moves: 9, elapsedMs: 10000, at: "2026-12-19T00:00:00Z", id: "a" },
  ].sort(compareRuns);
  assert.deepEqual(tie.map((r) => r.tag), ["early", "late"]);
  void tag;
});


test("V5.19 背水戰勝: FEN, 49-choose-1 tree, 11-move win line, slug, puzzle count = 44, codex", async () => {
  const { PUZZLES, slugFromSearch } = await import("../js/puzzles.js");
  const { beishuiCodexUnlockedBy } = await import("../js/codex.js");
  const bs = JSON.parse(readFileSync(new URL("../data/beishui_tree.json", import.meta.url), "utf8"));
  assert.equal(bs.puzzle.startFen, "3R4C/3P1P3/4kan2/9/C4PbN1/1n3N3/9/5p3/r3p4/3K5 w - - 0 1");
  assert.equal(bs.puzzle.goalType, "win");
  assert.equal(slugFromSearch("?puzzle=beishui"), "beishui");
  assert.equal(slugFromSearch("?puzzle=beishui-zhansheng"), "beishui");
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);

  // Verify every node in beishui_tree.json matches Position legalMoves & notation
  for (const [k, node] of Object.entries(bs.nodes)) {
    const pos = new Position(k + " - - 0 1");
    const lm = pos.legalMoves().map((m) => m.uci).sort();
    assert.deepEqual(node.moves.map((m) => m.uci).sort(), lm, "coverage " + k);
    for (const m of node.moves) {
      assert.equal(pos.notation(m.uci), m.cn, "cn " + k + " " + m.uci);
    }
  }

  // Root narrow gate: 49 legal, 1 winning (d9e9, mate 11), 47 mate -1, f4d5 mate -7
  const rootPos = new Position(bs.puzzle.startFen);
  const rootNode = bs.nodes[rootPos.key()];
  assert.equal(rootNode.moves.length, 49);
  assert.ok(rootNode.depth >= 30);
  const wins = rootNode.moves.filter((m) => /^mate [1-9]/.test(m.score));
  assert.deepEqual(wins.map((m) => m.uci), ["d9e9"]);
  assert.equal(wins[0].cn, "車六平五");
  assert.equal(wins[0].score, "mate 11");
  assert.equal(rootNode.moves.filter((m) => m.score === "mate -1").length, 47);
  const trap = rootNode.moves.find((m) => m.uci === "f4d5");
  assert.equal(trap.cn, "馬四進六");
  assert.equal(trap.score, "mate -7");
  assert.equal(trap.replyUci, "b4d5");
  assert.equal(trap.replyCn, "馬二退四");

  // Full 11-move main line reaches Red checkmate
  const mainLine = ["d9e9","e9e8","i9e9","f5f6","a5f5","f5f2","f8e8","e9d9","f4g6","g6e5","d9e9"];
  const p = new Position(bs.puzzle.startFen);
  for (let i = 0; i < mainLine.length; i++) {
    const node = bs.nodes[p.key()];
    assert.ok(node, "missing node at move " + (i + 1));
    const mv = node.moves.find((m) => m.uci === mainLine[i]);
    assert.ok(mv, "missing move " + mainLine[i]);
    p.make(mv.uci);
    if (i === mainLine.length - 1) {
      assert.equal(mv.end, "red_win");
      assert.equal(p.legalMoves().length, 0);
      assert.equal(p.inCheck(p.side), true);
    } else {
      assert.ok(mv.replyUci);
      p.make(mv.replyUci);
    }
  }

  // Codex unlocks
  assert.deepEqual(beishuiCodexUnlockedBy({ end: "black_win", redUcis: ["i9e9"] }), ["instant"]);
  assert.deepEqual(beishuiCodexUnlockedBy({ end: "black_win", redUcis: ["f4d5", "d9e9"] }), ["horse"]);
  assert.deepEqual(beishuiCodexUnlockedBy({ end: "red_win", redUcis: ["d9e9", "e9e8", "i9e9"] }), ["sacrifice", "win"]);
});

test("V5.21 落花流水: FEN, 59-choose-1 tree, 7-move win line, slug, clearable count = 42, codex", async () => {
  const { PUZZLES, slugFromSearch } = await import("../js/puzzles.js");
  const { luohuaCodexUnlockedBy } = await import("../js/codex.js");
  const lh = JSON.parse(readFileSync(new URL("../data/luohua_tree.json", import.meta.url), "utf8"));
  assert.equal(lh.puzzle.startFen, "3a1k3/R3a4/4b1P2/3R4C/9/4C1N2/r8/9/2r1p4/3K5 w - - 0 1");
  assert.equal(lh.puzzle.goalType, "win");
  assert.equal(slugFromSearch("?puzzle=luohua"), "luohua");
  assert.equal(slugFromSearch("?puzzle=luohua-liushui"), "luohua");
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);

  for (const [k, node] of Object.entries(lh.nodes)) {
    const pos = new Position(k + " - - 0 1");
    const lm = pos.legalMoves().map((m) => m.uci).sort();
    assert.deepEqual(node.moves.map((m) => m.uci).sort(), lm, "coverage " + k);
    for (const m of node.moves) assert.equal(pos.notation(m.uci), m.cn, "cn " + k + " " + m.uci);
  }

  const rootNode = lh.nodes[new Position(lh.puzzle.startFen).key()];
  assert.equal(rootNode.moves.length, 59);
  assert.ok(rootNode.depth >= 30);
  const wins = rootNode.moves.filter((m) => /^mate [1-9]/.test(m.score));
  assert.deepEqual(wins.map((m) => m.uci), ["d6d9"]);
  assert.equal(wins[0].cn, "車六進三");
  assert.equal(wins[0].score, "mate 7");
  assert.equal(rootNode.moves.filter((m) => m.score === "mate -1").length, 56);
  assert.equal(rootNode.moves.find((m) => m.uci === "i6i0").score, "mate -6");
  assert.equal(rootNode.moves.find((m) => m.uci === "d6f6").score, "mate -4");

  // Full 7-move main line (engine best defence) reaches Red checkmate 炮一進二
  const mainLine = ["d6d9", "a8f8", "g7f7", "g4e5", "e5g6", "g6h8", "i6i8"];
  const p = new Position(lh.puzzle.startFen);
  for (let i = 0; i < mainLine.length; i++) {
    const node = lh.nodes[p.key()];
    assert.ok(node, "missing node at move " + (i + 1));
    const mv = node.moves.find((m) => m.uci === mainLine[i]);
    assert.ok(mv, "missing move " + mainLine[i]);
    p.make(mv.uci);
    if (i === mainLine.length - 1) {
      assert.equal(mv.cn, "炮一進二");
      assert.equal(mv.end, "red_win");
      assert.equal(p.legalMoves().length, 0);
      assert.equal(p.inCheck(p.side), true);
    } else {
      assert.ok(mv.replyUci);
      p.make(mv.replyUci);
    }
  }

  // Codex unlocks
  assert.deepEqual(luohuaCodexUnlockedBy({ end: "black_win", redUcis: ["e4e8"] }), ["instant"]);
  assert.deepEqual(luohuaCodexUnlockedBy({ end: "black_win", redUcis: ["i6i0", "e4a4"] }), ["trap"]);
  assert.deepEqual(luohuaCodexUnlockedBy({ end: "red_win", redUcis: ["d6d9", "a8f8", "g7f7", "g4e5"] }), ["sacrifice", "win"]);
  assert.equal(JSON.stringify(lh).toLowerCase().includes("pikafish"), false);
});

test("V5.26 Batch 1 (mingxiu/jianggong/liqing/xiliu/zhanru): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "mingxiu", legal: 40, mate1: 37, keyCn: "兵三平四", hlLen: 6 },
    { slug: "jianggong", legal: 32, mate1: 30, keyCn: "車九進三", hlLen: 7 },
    { slug: "liqing", legal: 58, mate1: 54, keyCn: "車七進一", hlLen: 6 },
    { slug: "xiliu", legal: 50, mate1: 48, keyCn: "車二進二", hlLen: 7 },
    { slug: "zhanru", legal: 45, mate1: 44, keyCn: "車四進七", hlLen: 6 },
  ];
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.27 Batch 2 (jingzhong/qianhou/qunshu/sanxian/sanqing): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "jingzhong", legal: 40, mate1: 37, keyCn: "車三進三", hlLen: 5 },
    { slug: "qianhou", legal: 36, mate1: 35, keyCn: "車四進七", hlLen: 6 },
    { slug: "qunshu", legal: 51, mate1: 46, keyCn: "車七進二", hlLen: 7 },
    { slug: "sanxian", legal: 39, mate1: 35, keyCn: "車二進九", hlLen: 7 },
    { slug: "sanqing", legal: 39, mate1: 37, keyCn: "兵三平四", hlLen: 9 },
  ];
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.28 Batch 3 (sanqi/pingma/qunhu/jingxing): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "sanqi", legal: 49, mate1: 37, keyCn: "炮一進五", hlLen: 5 },
    { slug: "pingma", legal: 46, mate1: 44, keyCn: "車四平六", hlLen: 5 },
    { slug: "qunhu", legal: 39, mate1: 37, keyCn: "車八平六", hlLen: 5 },
    { slug: "jingxing", legal: 47, mate1: 44, keyCn: "車六進二", hlLen: 8 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.29 Batch 3 (jinmen): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "jinmen", legal: 38, mate1: 35, keyCn: "車一進一", hlLen: 6 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.35 Wave 3 (weizhen/menghu/fengshan/fangmi/xueye): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "weizhen", legal: 39, mate1: 36, keyCn: "兵三平四", hlLen: 8 },
    { slug: "menghu", legal: 54, mate1: 50, keyCn: "車六進五", hlLen: 6 },
    { slug: "fengshan", legal: 40, mate1: 37, keyCn: "前車平四", hlLen: 8 },
    { slug: "fangmi", legal: 37, mate1: 34, keyCn: "車三平四", hlLen: 5 },
    { slug: "xueye", legal: 43, mate1: 39, keyCn: "車四進四", hlLen: 8 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.36 Wave 3b (zhizao/tuixian/yuanfei/diyang/chumu): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "zhizao", legal: 40, mate1: 37, keyCn: "車五進一", hlLen: 5 },
    { slug: "tuixian", legal: 37, mate1: 33, keyCn: "車八進二", hlLen: 5 },
    { slug: "yuanfei", legal: 33, mate1: 30, keyCn: "馬四進二", hlLen: 6 },
    { slug: "diyang", legal: 44, mate1: 39, keyCn: "兵三平四", hlLen: 9 },
    { slug: "chumu", legal: 39, mate1: 36, keyCn: "車六平五", hlLen: 9 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.37 Wave 4 (xingrong/zaobi/minmian/pima/yanche): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
    { slug: "xingrong", legal: 52, mate1: 40, keyCn: "車六進一", hlLen: 5 },
    { slug: "zaobi", legal: 46, mate1: 41, keyCn: "馬五進三", hlLen: 6 },
    { slug: "minmian", legal: 44, mate1: 39, keyCn: "車六平五", hlLen: 5 },
    { slug: "pima", legal: 34, mate1: 26, keyCn: "馬六進五", hlLen: 6 },
    { slug: "yanche", legal: 39, mate1: 32, keyCn: "炮一進六", hlLen: 4 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});

test("V5.38 Wave 5 (lushuai): FEN, unique win, mate line, codex", async () => {
  const { PUZZLES } = await import("../js/puzzles.js");
  const specs = [
   { slug: "lushuai", legal: 67, mate1: 62, keyCn: "炮二進五", hlLen: 9 },
  ];
  assert.equal(Object.keys(PUZZLES).length, 44);
  assert.equal(Object.values(PUZZLES).filter((p) => p.goal !== "survive").length, 42);
  for (const s of specs) {
    const meta = PUZZLES[s.slug];
    assert.ok(meta, "missing PUZZLES." + s.slug);
    assert.equal(meta.goal, "win");
    assert.equal(meta.keyMoveCn, s.keyCn);
    const tree = JSON.parse(readFileSync(new URL("../data/" + s.slug + "_tree.json", import.meta.url), "utf8"));
    assert.equal(tree.puzzle.startFen, meta.startFen);
    const k0 = tree.puzzle.startFen.split(" ")[0] + " w";
    const moves = tree.nodes[k0].moves;
    assert.equal(moves.length, s.legal, s.slug + " legal count");
    const wins = moves.filter((m) => /^mate [1-9]/.test(m.score));
    assert.equal(wins.length, 1, s.slug + " unique win");
    assert.equal(wins[0].cn, s.keyCn, s.slug + " keyMoveCn");
    const m1 = moves.filter((m) => m.score === "mate -1");
    assert.equal(m1.length, s.mate1, s.slug + " mate1 count");
    assert.equal(tree.puzzle.holdingLine.length, s.hlLen, s.slug + " hlLen");
    assert.equal(tree.puzzle.holdingLine.at(-1).score, "mate 1", s.slug + " ends in mate 1");
    assert.ok(meta.unlock({ redUcis: [wins[0].uci], end: "red_win" }).includes("win"), s.slug + " codex win");
  }
});
