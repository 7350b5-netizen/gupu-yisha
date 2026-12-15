/**
 * Who (if anyone) is giving perpetual check in the repetition cycle that has just closed.
 * log: [{side:"w"|"b", chk:boolean, k?:string}] — each black entry carries k = the position key (red to move) after its reply.
 * key: the current position key (red to move); startKey: the key of the start position.
 * Returns "red", "black" or "". Rule (same as the precomputed tree): one side checked on every move of the cycle and the
 * other did not -> the checker is the perpetual-check side; both or neither -> "" (ordinary repetition).
 */
export function repetitionKind(log, key, startKey) {
  let j = -2;
  for (let i = log.length - 2; i >= 0; i--) {
    if (log[i].side === "b" && log[i].k === key) {
      j = i;
      break;
    }
  }
  if (j === -2) {
    if (key === startKey) j = -1;
    else return "";
  }
  const cyc = log.slice(j + 1);
  const reds = cyc.filter((x) => x.side === "w");
  const blacks = cyc.filter((x) => x.side === "b");
  const redAll = reds.length > 0 && reds.every((x) => x.chk);
  const blackAll = blacks.length > 0 && blacks.every((x) => x.chk);
  if (redAll && !blackAll) return "red";
  if (blackAll && !redAll) return "black";
  return "";
}
