// Census-driven baseline law (the QA clone suites' fold, Story 3.9 review
// I2): anchors ride the CLONE's OWN committed ledger — the census grows as
// Games land, and a frozen count reddens the day the census grows, not the
// day the law breaks. The fold replicates the validator's law (AD-9): ops
// per gameId, not rows — registered/refurbished stand, removed does not.
// (mutation: hand-anchor a count and the clone suites redden at the next
// registration — witnessed 2026-12-07 when galaga's row landed.)
import { readFileSync } from "node:fs";
import path from "node:path";

export function cloneStanding(scratch: string): number {
  const rows = JSON.parse(readFileSync(path.join(scratch, "arcade-ledger.json"), "utf8")) as Array<{ gameId: string; op: string }>;
  const state = new Map<string, boolean>(); // gameId -> stands (the validator's fold: ops per id, not rows)
  for (const r of rows) {
    if (r.op === "registered" || r.op === "refurbished") state.set(r.gameId, true);
    else if (r.op === "removed") state.set(r.gameId, false);
  }
  return [...state.values()].filter(Boolean).length;
}
