// Story 3.17 (AD-25, DW-136): the ONE kernel dialogue stage. Every
// authored line the room can voice — a game event tree (embedded by
// gen-registry from games/<id>/assets/dialogue.json), the kernel `start`
// run-open cue, and the room-level Patron→Patron handoff exchange
// (core/room/handoff-scripts.ts) — flows through THIS stage and nowhere
// else (AD-25: one kernel dialogue stage consumes the room-level scripts;
// mutation "voice handoff lines from a second consumer" dies where
// main.ts's exactly-one drain site is pinned).
//
// THE ROTATION LAW (Design Notes: deterministic by construction): the
// Nth firing of an (volumeId, eventId) slot paints branch[N mod len] —
// an occurrence-index rotation, NOT an rng draw. The spec's AC demands
// replay-identical dialogue; a seeded rng would make the line depend on
// draw ORDER (which Cabinets ticked first), while the occurrence counter
// depends only on how many times THIS slot has fired. A replay of the
// same sim replays the same events, so the same lines land on the same
// ticks — no rng, no clock (AD-26: dialogue state is kernel tick state,
// OUT of sim snapshot()/stateHash/recordings; the counters here are
// per-stage, never part of a game's sim).
//
// THE CLOCK-FREE LAW: the stage holds no tick — feeds arrive in dispatch
// order, records ride out in drain order, and how long a line STAYS is
// the subtitle hold's law (core/room/surfaces.ts), not this stage's.
// The occurrence counter advances at FEED time even when the line later
// coalesces away inside the hold (a re-fire before the first paint
// replaces the pending line but never rewinds the rotation — pinned in
// core/patrons/dialogue.test.ts).
//
// Line records carry the hold's window row (tuning's
// BANTER_SIGN_DWELL_TICKS) so main.ts feeds the hold with zero policy of
// its own, and a `source` tag so the L2 leg can tell an authored tree
// line from the handoff exchange. No DOM, no three.js, no clock, no rng.

import { BANTER_SIGN_DWELL_TICKS } from "../tuning.ts";
import { HANDOFF_LINES } from "../room/handoff-scripts.ts";

/** One authored branch node — the fixed {id,line} pair gen-registry
 * shape-validated at the build gate (AD-12 schema-adjacent; the scheduler
 * forwards trees verbatim and re-validates nothing). */
export interface DialogueBranchNode {
  readonly id: string;
  readonly line: string;
}

/** An authored event tree: eventId -> its branch set. Absent key = that
 * event voices nothing; the whole tree may be absent for a game with no
 * dialogue asset (moon-patrol). */
export type DialogueTree = Readonly<Record<string, readonly DialogueBranchNode[]>>;

/** Where a line's text came from (the L2 leg + tests join on this). */
export type DialogueSource = "tree" | "start" | "handoff-out" | "handoff-in";

/** One authored line, ready for the per-Cabinet subtitle hold. `eventId`
 * is the rotation slot key — tree keys, plus the kernel cue keys "start",
 * "handoff-out", "handoff-in" (distinct keys keep distinct hold slots and
 * distinct rotation counters — a handoff line and a tree line for the
 * same Cabinet never collide). `window` rides along so the hold never
 * re-reads tuning itself. */
export interface DialogueLineRecord {
  volumeId: string;
  eventId: string;
  line: string;
  window: number;
  source: DialogueSource;
}

export interface DialogueStage {
  /** Attach a Cabinet's authored tree (the scheduler calls this at
   * track() with the registry entry's embedded dialogue, verbatim). A
   * re-set replaces the tree; the rotation counters stay (a swapped tree
   * rotates from the next occurrence, never rewinds). */
  setTree(volumeId: string, tree: DialogueTree): void;
  /** A dispatched sim event's canonical-or-local type: rotate that
   * Cabinet's slot for `eventId` and queue the branch line, if the tree
   * voices that event at all. */
  feedEvent(volumeId: string, eventId: string): void;
  /** The kernel run-open cue (every launch): the tree's `start` branch,
   * seat-side — the asset notes make explicit that `start` is a kernel
   * cue, never a sim-emitted event. */
  feedRunOpen(volumeId: string): void;
  /** A Patron→Patron handoff: the room-level exchange, in order — the
   * outgoing Patron's parting line, then the incoming Patron's settling
   * line (the pair order is the AC's handoff law; a swapped pair reads
   * as the newcomer greeting itself). */
  feedHandoff(volumeId: string): void;
  /** Read AND clear the queued records, in feed order — main.ts's single
   * consumer pass feeds the hold and the cue from this one array. */
  drain(): DialogueLineRecord[];
}

/** The kernel cue slots live in the same rotation namespace as tree
 * keys. `start` is the ONE tree key that is a kernel cue (the galaga
 * asset notes say it outright: the sim never emits it — every run-open
 * launch feeds it seat-side); gen-registry refuses trees carrying the
 * handoff keys at the build gate, so a game asset can never forge the
 * room-level exchange. */
const START_KEY = "start";
const HANDOFF_OUT_KEY = "handoff-out";
const HANDOFF_IN_KEY = "handoff-in";

export function createDialogueStage(): DialogueStage {
  // Per-Cabinet state: the authored tree (verbatim from the registry),
  // and the per-slot occurrence counters. The out box is the drain
  // queue. Nothing else is state — no ticks, no rng, no clock.
  const trees = new Map<string, DialogueTree>();
  const counters = new Map<string, Map<string, number>>(); // volumeId -> Map(eventId -> firings)
  let queued: DialogueLineRecord[] = [];

  function rotate(volumeId: string, eventId: string, branches: readonly DialogueBranchNode[]): string | null {
    if (branches.length === 0) return null; // shape-validated non-empty; defensive, never silent
    const perCabinet = counters.get(volumeId) ?? new Map<string, number>();
    const n = perCabinet.get(eventId) ?? 0;
    perCabinet.set(eventId, n + 1); // advances at FEED time, coalesce or not
    counters.set(volumeId, perCabinet);
    return branches[n % branches.length]!.line;
  }

  function queue(volumeId: string, eventId: string, source: DialogueSource, line: string | null): void {
    if (line == null) return;
    queued.push({ volumeId, eventId, line, window: BANTER_SIGN_DWELL_TICKS, source });
  }

  return {
    setTree(volumeId, tree) {
      trees.set(volumeId, tree);
    },
    feedEvent(volumeId, eventId) {
      const branches = trees.get(volumeId)?.[eventId];
      if (branches == null) return; // no tree, or this event voices nothing
      queue(volumeId, eventId, "tree", rotate(volumeId, eventId, branches));
    },
    feedRunOpen(volumeId) {
      const branches = trees.get(volumeId)?.[START_KEY];
      if (branches == null) return;
      queue(volumeId, START_KEY, "start", rotate(volumeId, START_KEY, branches));
    },
    feedHandoff(volumeId) {
      // Room-level scripts (AD-25): authored at core/room/handoff-scripts,
      // rotated per Cabinet through the same slot machinery. Pair order:
      // out, then in.
      queue(volumeId, HANDOFF_OUT_KEY, "handoff-out", rotate(volumeId, HANDOFF_OUT_KEY, HANDOFF_LINES.out));
      queue(volumeId, HANDOFF_IN_KEY, "handoff-in", rotate(volumeId, HANDOFF_IN_KEY, HANDOFF_LINES.in));
    },
    drain() {
      const out = queued;
      queued = [];
      return out;
    },
  };
}
