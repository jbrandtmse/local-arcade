// Story 3.5 (DW-28 carrier, DW-78): the per-game seat-key legend table,
// MOVED out of core/main.ts's bootArcade (was :419-424) unchanged in law —
// same shape, same keys, same consumer at the seat-track wiring. This is now
// the table's single home and it serves TWO consumers from one source:
// - the kernel routes devices through it (AD-7; core/seat.ts maps these
//   codes onto each Game's declared slots every tick, and core/main.ts wires
//   it into the seat service), and
// - tools/gen-cards.mjs derives every cabinet's CONTROLS block from it
//   (AD-24/FR-9): a card never advertises a key the kernel would not route;
//   a declared slot this table does not bind is a GENERATION refusal.
// The advertised==working cross-pin (UX-DR24 legend law, DW-15 source-pin
// tier) lives in core/seat-controls.test.ts and re-anchored to this home.
//
// FR-8 tension (inherited, not introduced): adding Game #2 still means
// editing a Core data row. 3.9 decides the binding home (game data asset or
// Manifest extension) — see the Story 3.5 spec frontmatter deferred item.

import type { SeatKeyMap } from "../seat.ts";

export const SEAT_KEYS: Record<string, SeatKeyMap> = {
  "moon-patrol": {
    axes: { move: { minus: ["ArrowLeft", "KeyA"], plus: ["ArrowRight", "KeyD"] } },
    buttons: { start: ["Enter"], jump: ["KeyX", "KeyK"], fire: ["KeyZ", "KeyJ"] },
  },
};
