// Story 3.17 (AD-25, DW-136 stage half): the room-level Patron->Patron
// handoff exchange — the authored text law for the one line pair every
// Patron->Patron handoff voices at ANY busy Cabinet.
//
// WHY core/room and not a game asset: the exchange is cross-cabinet by
// nature (the departing Patron's parting line and the incoming Patron's
// settling line belong to the ROOM's handoff ritual, not to either
// game's event tree), and the Manifest schema rejects unknown keys
// (AD-12) — there is no Manifest home for it. AD-25 names this home:
// room-level handoff scripts authored in core/room, consumed by the SAME
// kernel dialogue stage (core/patrons/dialogue.ts) that voices the
// per-game trees.
//
// THE TEXT LAW (the claim-check membership idiom, claim-check.ts:9-19):
// every line the banter sign can voice from a handoff is an authored
// constant here. HANDOFF_LINES.out/in are the two 4-line branch sets the
// stage rotates over (occurrence-index rotation per Cabinet, exactly like
// the per-game trees — no rng); HANDOFF_TEXTS is the flat membership set
// ci/character-lint.mjs judges (embedded ∪ this set = every paintable
// banter line; a planted outsider goes RED naming it, AD-24). Keep both
// views exported: character-lint joins the pair shape AND the flat set
// (3.17 review VG-O5), and every line passes the banter sheet's painter
// fit law (the surfaces.test.ts legs paint HANDOFF_TEXTS at the shipped
// dims) and the lint's banned-token scan (Leg C).
//
// Leaf room module (depcheck/AD-1 shape like claim-check.ts/cards.ts):
// pure authored constants, zero imports.

/** The branch-node shape this law module authors — structurally the
 * dialogue stage's authored branch ({id,line}, the fixed pair
 * gen-registry validates for game trees). Declared inline, NOT imported:
 * this is a leaf room module (depcheck/AD-1 shape — core/room never
 * imports core/patrons/; the stage imports this). */
interface HandoffBranchNode {
  readonly id: string;
  readonly line: string;
}

/** The outgoing Patron's parting lines (the incumbent lifting off — the
 * stage voices one per handoff, rotating per Cabinet). Sentence case:
 * this is spoken banter on the sign, the arcade's diegetic voice. */
export const HANDOFF_LINES: {
  readonly out: readonly HandoffBranchNode[];
  readonly in: readonly HandoffBranchNode[];
} = {
  out: [
    { id: "out-sit-out", line: "Sitting this one out. Back soon." },
    { id: "out-good-watch", line: "Good watch. I'll take the next." },
    { id: "out-clock-spent", line: "Clock's spent. Fresh try later." },
    { id: "out-step-back", line: "Stepping back. Your board's safe." },
  ],
  in: [
    { id: "in-eyed-all-day", line: "Thanks. I've eyed this all day." },
    { id: "in-my-turn", line: "My turn. Watch the low lane." },
    { id: "in-worth-wait", line: "Worth the wait. Watch this." },
    { id: "in-fresh-run", line: "Fresh run. Beat that number." },
  ],
};

/** The flat membership set (character-lint's join target): every handoff
 * line, in one list — derived from the branch sets so the pair and the
 * flat view can never drift apart. */
export const HANDOFF_TEXTS: readonly string[] = [
  ...HANDOFF_LINES.out.map((n) => n.line),
  ...HANDOFF_LINES.in.map((n) => n.line),
];
