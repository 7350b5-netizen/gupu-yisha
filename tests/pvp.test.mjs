import test from "node:test";
import assert from "node:assert/strict";
import { Position, START_FEN, PUZZLE_FENS, VALID_THEMES, VALID_TURN_SECONDS } from "../workers/pvp/xiangqi-rules.js";

test("V5.24 PvP server rules: START_FEN has 44 legal opening moves & validates cannon h2e2", () => {
  const pos = new Position(START_FEN);
  const legals = pos.legalMoves();
  assert.equal(legals.length, 44);
  assert.equal(legals.some((m) => m.uci === "h2e2"), true);
  assert.equal(legals.some((m) => m.uci === "a0a9"), false);
  assert.equal(pos.notation("h2e2"), "炮二平五");
  pos.make("h2e2");
  assert.equal(pos.side, "b");
  assert.equal(pos.outcome(), null);
});

test("V5.24 PvP server rules: all 13 curated puzzles have valid Red-to-move FENs with legal moves", () => {
  const slugs = Object.keys(PUZZLE_FENS);
  assert.equal(slugs.length, 13);
  for (const slug of slugs) {
    const fen = PUZZLE_FENS[slug];
    assert.ok(fen && typeof fen === "string", `Missing FEN for ${slug}`);
    const pos = new Position(fen);
    assert.equal(pos.side, "w", `Expected Red to move in ${slug}`);
    assert.ok(pos.legalMoves().length > 0, `Expected legal moves in ${slug}`);
  }
});

test("V5.24 PvP server rules: checkmate & flying-general rejection", () => {
  // Simple checkmate position: Red rook at e9 delivers mate to Black king at d9 supported by Red king at d0? No, let's test classic iron-bolt mate:
  // Black king e9, Red king e0, Red rook d9 (mate!)
  const matePos = new Position("3Rk4/3R5/9/9/9/9/9/9/9/4K4 b - - 0 1");
  assert.equal(matePos.isCheck(), true);
  assert.deepEqual(matePos.outcome(), { end: "red_win", reason: "checkmate" });

  // Flying general: Black advisor blocking e-file cannot move away and expose facing kings
  const fgPos = new Position("4k4/4a4/9/9/9/9/9/9/9/4K4 b - - 0 1");
  const fgLegals = fgPos.legalMoves().map((m) => m.uci);
  assert.equal(fgLegals.some((u) => u.startsWith("e8")), false, "Advisor must not expose flying general");
});

test("V5.24 PvP server config: 9 themes and 30/60/120 turn timers", () => {
  assert.equal(VALID_THEMES.length, 9);
  assert.ok(VALID_THEMES.includes("classic"));
  assert.ok(VALID_THEMES.includes("macaron"));
  assert.deepEqual(VALID_TURN_SECONDS, [30, 60, 120]);
});
