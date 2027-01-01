import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Position } from "../js/xiangqi.js";
import { NOTATION_RE, autoComment, buildBranches, buildLines, playerLine, shareNotes, tagFromTree } from "../js/review.js";

const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const qx = load("../data/qixing_tree.json");
const qy = load("../data/qiuyin_tree.json");
const review = load("../data/qixing_review.json");

test("V5.5 review lines replay legally and every ply has a comment", () => {
  const lines = buildLines(review, qx);
  shareNotes(lines);
  assert.deepEqual(lines.map((l) => l.id), ["book", "trap1", "trap2", "retreat", "alt21", "alt48"]);
  assert.equal(lines[0].plies.length, 89);
  for (const L of lines) {
    for (const p of L.plies) assert.ok((p.note || autoComment(p)).length > 0, L.id + " " + p.cn);
    if (L.id.startsWith("trap") || L.id === "retreat" || L.id === "alt21") assert.ok(L.plies.at(-1).mate, L.id + " ends in mate");
  }
  const notes = lines.flatMap((L) => L.plies.filter((p) => p.note));
  assert.ok(notes.length >= 20);
});

test("V5.5 every notation token in Layer-1 notes is a move of its line or legal there", () => {
  const lines = buildLines(review, qx);
  for (const L of lines) {
    L.plies.forEach((p, i) => {
      for (const tok of p.note.match(NOTATION_RE) || []) {
        const near = L.plies.slice(Math.max(0, i - 2), i + 21).map((x) => x.cn);
        const before = new Position(L.fens[i]);
        const after = new Position(L.fens[i + 1]);
        const legal = [...before.legalMoves().map((m) => before.notation(m.uci)), ...after.legalMoves().map((m) => after.notation(m.uci))];
        const other = lines.filter((M) => M.keys[i] === L.keys[i]).flatMap((M) => M.plies.slice(i, i + 21).map((x) => x.cn));
        assert.ok(near.includes(tok) || legal.includes(tok) || other.includes(tok), L.id + "[" + i + "] " + tok);
      }
    });
  }
});

test("V5.5 branches: root offers 車三進九 / 兵四進一 / 炮二平四 / 炮二退一", () => {
  const lines = buildLines(review, qx);
  const br = buildBranches(review, lines);
  const root = br.get(new Position(qx.puzzle.startFen).key());
  assert.deepEqual(root.options.map((o) => o.cn), ["車三進九", "兵四進一", "炮二平四", "炮二退一"]);
  assert.equal(br.size, 3);
});

test("V5.5 Layer 2 tags from the tree (both puzzles)", () => {
  const root = qx.nodes[new Position(qx.puzzle.startFen).key()];
  assert.equal(tagFromTree(root, root.moves.find((m) => m.uci === "h2f2")).tag, "only");
  assert.equal(tagFromTree(root, root.moves.find((m) => m.uci === "g0g9")).tag, "blunder");
  const L = buildLines(null, qy)[0];
  assert.equal(L.id, "hold");
  assert.equal(L.plies[0].cn, "兵一進一");
  assert.equal(L.plies[0].tag, "only");
  const log = [{ side: "w", uci: "g0g9" }, { side: "b", uci: root.moves.find((m) => m.uci === "g0g9").replyUci }];
  const mine = playerLine(qx, log, null, "");
  assert.equal(mine.plies[0].tag, "blunder");
  assert.equal(mine.plies[1].tag, "reply");
});


test("V5.19 背水戰勝 review: 5 lines replay legally to checkmate, 3 branches, 4 languages, no brand names", () => {
  const bsTree = load("../data/beishui_tree.json");
  const bsRev = load("../data/beishui_review.json");
  const lines = buildLines(bsRev, bsTree);
  shareNotes(lines);
  assert.deepEqual(lines.map((l) => l.id), ["main", "book", "refuse2", "trap_horse", "trap_mate1"]);
  assert.equal(lines[0].plies.length, 21);
  assert.equal(lines[1].plies.length, 13);
  assert.equal(lines[2].plies.length, 5);
  assert.equal(lines[3].plies.length, 14);
  assert.equal(lines[4].plies.length, 2);
  for (const L of lines) {
    assert.ok(L.plies.at(-1).mate, L.id + " must end in mate");
    assert.ok(L.i18n && L.i18n["zh-CN"] && L.i18n.en && L.i18n.vi, L.id + " has 4-lang i18n");
    for (const p of L.plies) assert.ok((p.note || autoComment(p)).length > 0, L.id + " " + p.cn);
  }
  const branches = buildBranches(bsRev, lines);
  assert.equal(branches.size, 3);
  const raw = JSON.stringify(bsRev).toLowerCase();
  assert.equal(raw.includes("pikafish") || raw.includes("皮卡"), false);
});

test("V5.21 落花流水 review: 7 lines replay legally to checkmate, 4 branches, 4 languages, no brand names", () => {
  const lhTree = load("../data/luohua_tree.json");
  const lhRev = load("../data/luohua_review.json");
  const lines = buildLines(lhRev, lhTree);
  shareNotes(lines);
  assert.deepEqual(lines.map((l) => l.id), ["main", "book", "refuse1", "retreat3", "trap_cannon", "trap_rook", "trap_mate1"]);
  assert.deepEqual(lines.map((l) => l.plies.length), [13, 13, 3, 7, 12, 8, 2]);
  for (const L of lines) {
    assert.ok(L.plies.at(-1).mate, L.id + " must end in mate");
    assert.ok(L.i18n && L.i18n["zh-CN"] && L.i18n.en && L.i18n.vi, L.id + " has 4-lang i18n");
    for (const p of L.plies) assert.ok((p.note || autoComment(p)).length > 0, L.id + " " + p.cn);
  }
  const branches = buildBranches(lhRev, lines);
  assert.equal(branches.size, 4);
  for (const b of branches.values()) assert.ok(b.options.length >= 2, b.title);
  const raw = JSON.stringify(lhRev).toLowerCase();
  assert.equal(raw.includes("pikafish") || raw.includes("皮卡"), false);
});

const assertReviewBatch = (specs) => {
  for (const spec of specs) {
    const tree = load(`../data/${spec.slug}_tree.json`);
    const rev = load(`../data/${spec.slug}_review.json`);
    const lines = buildLines(rev, tree);
    shareNotes(lines);
    assert.deepEqual(lines.map((l) => l.id), spec.ids, spec.slug + " line ids");
    assert.deepEqual(lines.map((l) => l.plies.length), spec.lens, spec.slug + " line lengths");
    for (const L of lines) {
      assert.ok(L.plies.at(-1).mate || L.plies.at(-1).stalemate, spec.slug + " " + L.id + " must end in mate or stalemate");
      assert.ok(L.i18n && L.i18n["zh-CN"] && L.i18n.en && L.i18n.vi, spec.slug + " " + L.id + " has 4-lang i18n");
      const rawLine = rev.lines.find((rl) => rl.id === L.id);
      L.plies.forEach((p, idx) => {
        assert.ok((p.note || "").length > 0, spec.slug + " " + L.id + "[" + idx + "] note");
        const rp = rawLine.plies[idx];
        assert.ok(rp && rp.i18n && rp.i18n["zh-CN"] && rp.i18n.en && rp.i18n.vi, spec.slug + " " + L.id + "[" + idx + "] 4-lang i18n");
      });
    }
    const branches = buildBranches(rev, lines);
    assert.equal(branches.size, spec.branches, spec.slug + " branch count");
    for (const b of branches.values()) assert.ok(b.options.length >= 2, spec.slug + " " + b.title);
    const raw = JSON.stringify(rev).toLowerCase();
    assert.equal(raw.includes("pikafish") || raw.includes("皮卡"), false, spec.slug + " no brand names");
    assert.equal(raw.includes("權威") || raw.includes("权威") || raw.includes("最完整"), false, spec.slug + " no boastful claims");
  }
};

test("V5.31 Batch 1 reviews (mingxiu/jianggong/liqing/xiliu/zhanru): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "mingxiu", ids: ["main", "alt_rook", "alt_adv", "trap_pawn", "trap_rook", "trap_mate1"], lens: [11, 7, 5, 6, 4, 2], branches: 2 },
    { slug: "jianggong", ids: ["main", "book", "alt_king6", "trap_cannon", "trap_mate1"], lens: [13, 9, 9, 20, 2], branches: 3 },
    { slug: "liqing", ids: ["main", "alt_adv", "trap_r4", "trap_r7", "trap_mate1"], lens: [11, 7, 8, 18, 2], branches: 2 },
    { slug: "xiliu", ids: ["main", "alt_adv1", "trap_rook", "trap_mate1"], lens: [13, 9, 4, 2], branches: 2 },
    { slug: "zhanru", ids: ["main", "book", "alt_adv", "trap_r2", "trap_mate1"], lens: [11, 11, 9, 8, 2], branches: 4 },
  ]);
});

test("V5.32 Batch 2 reviews (jingzhong/qianhou/qunshu/sanxian/sanqing): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "jingzhong", ids: ["main", "alt_king1", "trap_pawn", "trap_horse", "trap_mate1"], lens: [9, 3, 14, 10, 2], branches: 2 },
    { slug: "qianhou", ids: ["main", "alt_king2", "trap_mate1"], lens: [11, 5, 2], branches: 2 },
    { slug: "qunshu", ids: ["main", "alt_rook2", "trap_rook", "trap_cannon", "trap_mate1"], lens: [13, 7, 10, 4, 2], branches: 2 },
    { slug: "sanxian", ids: ["main", "alt_adv1", "trap_r7", "trap_mate1"], lens: [13, 3, 14, 2], branches: 2 },
    { slug: "sanqing", ids: ["main", "book", "alt_king6", "trap_king", "trap_mate1"], lens: [17, 17, 13, 8, 2], branches: 3 },
  ]);
});

test("V5.33 Batch 3 reviews (sanqi/pingma/qunhu/jingxing/jinmen): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "sanqi", ids: ["main", "alt_ele1", "alt_king3", "trap_king", "trap_mate1"], lens: [9, 3, 7, 6, 2], branches: 3 },
    { slug: "pingma", ids: ["main", "alt_king3", "trap_horse", "trap_mate1"], lens: [9, 7, 10, 2], branches: 2 },
    { slug: "qunhu", ids: ["main", "alt_rook1", "trap_cannon", "trap_mate1"], lens: [9, 3, 4, 2], branches: 2 },
    { slug: "jingxing", ids: ["main", "alt_king3", "trap_h8b", "trap_mate1"], lens: [15, 7, 14, 2], branches: 2 },
    { slug: "jinmen", ids: ["main", "book", "trap_c8", "trap_r9", "trap_mate1"], lens: [11, 11, 16, 4, 2], branches: 2 },
  ]);
});

test("V5.35 Wave 3 reviews (weizhen/menghu/fengshan/fangmi/xueye): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "weizhen", ids: ["main", "trap_p3a", "trap_r8", "trap_mate1"], lens: [15, 18, 4, 2], branches: 1 },
    { slug: "menghu", ids: ["main", "trap_r5", "trap_c8", "trap_mate1"], lens: [11, 12, 8, 2], branches: 1 },
    { slug: "fengshan", ids: ["main", "trap_r5f", "trap_r5b", "trap_mate1"], lens: [15, 16, 6, 2], branches: 1 },
    { slug: "fangmi", ids: ["main", "trap_p3a", "trap_p3b", "trap_mate1"], lens: [9, 16, 12, 2], branches: 1 },
    { slug: "xueye", ids: ["main", "alt_p5", "trap_c5", "trap_p6", "trap_mate1"], lens: [15, 15, 18, 6, 2], branches: 2 },
  ]);
});

test("V5.36 Wave 3b reviews (zhizao/tuixian/yuanfei/diyang/chumu): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "zhizao", ids: ["main", "trap_r1", "trap_r5", "trap_mate1"], lens: [9, 24, 10, 2], branches: 1 },
    { slug: "tuixian", ids: ["main", "trap_p4", "trap_c7", "trap_mate1"], lens: [9, 12, 12, 2], branches: 1 },
    { slug: "yuanfei", ids: ["main", "alt_r6", "trap_r6", "trap_h4", "trap_mate1"], lens: [11, 11, 14, 4, 2], branches: 2 },
    { slug: "diyang", ids: ["main", "alt_r8", "trap_p4", "trap_p6", "trap_mate1"], lens: [17, 17, 14, 12, 2], branches: 2 },
    { slug: "chumu", ids: ["main", "alt_h6", "trap_h4", "trap_r6", "trap_mate1"], lens: [17, 17, 10, 4, 2], branches: 2 },
  ]);
});

test("V5.37 Wave 4 reviews (xingrong/zaobi/minmian/pima/yanche): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "xingrong", ids: ["main", "alt_c2", "trap_r6", "trap_a5", "trap_mate1"], lens: [9, 9, 6, 4, 2], branches: 2 },
    { slug: "zaobi", ids: ["main", "trap_r1a", "trap_r1b", "trap_mate1"], lens: [11, 10, 10, 2], branches: 1 },
    { slug: "minmian", ids: ["main", "alt_a6", "trap_p4a", "trap_p4b", "trap_mate1"], lens: [9, 9, 18, 12, 2], branches: 2 },
    { slug: "pima", ids: ["main", "trap_r2", "trap_h6", "trap_mate1"], lens: [11, 18, 14, 2], branches: 1 },
    { slug: "yanche", ids: ["main", "trap_c9", "trap_c1", "trap_mate1"], lens: [7, 10, 8, 2], branches: 1 },
  ]);
});

test("V5.38 Wave 5 reviews (lushuai): legal mate, all notes, 4 languages, no brand names", () => {
  assertReviewBatch([
    { slug: "lushuai", ids: ["main", "alt_b7", "trap_c5", "trap_r4", "trap_mate1"], lens: [17, 17, 18, 14, 2], branches: 2 },
  ]);
});
