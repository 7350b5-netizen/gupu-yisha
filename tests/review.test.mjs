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
