// Story 3.17 QA (AD-25/AD-26): the ONE kernel dialogue stage — the
// rotation law, the kernel cue slots, and the room-level handoff pair.
// The stage is pure kernel state: no tick, no rng, no clock (AD-26 keeps
// it out of sim snapshot()/stateHash/recordings; determinism here comes
// from the occurrence-index rotation, so a replay of the same events
// paints the same lines regardless of dispatch ORDER across Cabinets).
//
// Tier: the stage against plain injected feeds (a real registry tree is
// NOT needed — trees arrive verbatim from gen-registry, whose embed law
// is pinned in tools/gen-registry.test.ts; the painter fit of every
// authored line is pinned in core/room/surfaces.test.ts).
import test from "node:test";
import assert from "node:assert/strict";
import { createDialogueStage, type DialogueLineRecord, type DialogueTree } from "./dialogue.ts";
import { HANDOFF_LINES, HANDOFF_TEXTS } from "../room/handoff-scripts.ts";
import { BANTER_SIGN_DWELL_TICKS } from "../tuning.ts";

const TREE: DialogueTree = {
  start: [
    { id: "s0", line: "start line zero" },
    { id: "s1", line: "start line one" },
  ],
  fire: [
    { id: "f0", line: "fire line zero" },
    { id: "f1", line: "fire line one" },
    { id: "f2", line: "fire line two" },
  ],
  clear: [{ id: "c0", line: "only clear line" }],
};

function lines(stage: ReturnType<typeof createDialogueStage>): string[] {
  return stage.drain().map((r) => r.line);
}

test("rotation law: the Nth firing of a (volumeId, eventId) slot paints branch[N mod len] — an occurrence rotation, no rng; a replayed feed into a FRESH stage is deepEqual to the first (replay-identical dialogue, AD-26)", () => {
  const a = createDialogueStage();
  a.setTree("cabinet-B1", TREE);
  const seen: string[] = [];
  for (let i = 0; i < 7; i++) {
    a.feedEvent("cabinet-B1", "fire");
    seen.push(...lines(a));
  }
  assert.deepEqual(
    seen,
    ["fire line zero", "fire line one", "fire line two", "fire line zero", "fire line one", "fire line two", "fire line zero"],
    "branch[N mod 3] per firing — a wrapped rotation, never a repeat, never a skip (mutation: an rng draw reddens HERE on replay and on order)",
  );

  // Replay-identical: the same event sequence into a brand-new stage.
  const b = createDialogueStage();
  b.setTree("cabinet-B1", TREE);
  const replay: string[] = [];
  for (let i = 0; i < 7; i++) {
    b.feedEvent("cabinet-B1", "fire");
    replay.push(...lines(b));
  }
  assert.deepEqual(replay, seen, "a fresh stage fed the same events replays the same lines — determinism without a seeded rng");
});

test("counters advance at FEED time: three fires fed before any drain emit the full rotation window (the coalescing consumer never rewinds the stage — witness 11's stage half)", () => {
  const s = createDialogueStage();
  s.setTree("cabinet-B0", TREE);
  s.feedEvent("cabinet-B0", "fire");
  s.feedEvent("cabinet-B0", "fire");
  s.feedEvent("cabinet-B0", "fire"); // nothing drained between feeds
  const records = s.drain();
  assert.deepEqual(records.map((r) => r.line), ["fire line zero", "fire line one", "fire line two"], "all three records ride out in feed order, each a distinct rotation step");
  s.feedEvent("cabinet-B0", "fire");
  assert.deepEqual(lines(s), ["fire line zero"], "the 4th firing continues from counter 3 — even if the hold later COALESCED those three records away, the rotation never rewinds (the counters are FEED state, not paint state)");
});

test("the `start` cue is a kernel feed: feedRunOpen rotates the tree's `start` branch and tags it source \"start\" (the sim never emits it; a feedEvent(\"start\") shares the SAME slot counter — one rotation namespace)", () => {
  const s = createDialogueStage();
  s.setTree("cabinet-B1", TREE);
  s.feedRunOpen("cabinet-B1");
  assert.deepEqual(
    s.drain(),
    [{ volumeId: "cabinet-B1", eventId: "start", line: "start line zero", window: BANTER_SIGN_DWELL_TICKS, source: "start" }],
    "the run-open record deepEquals the authored branch line + the tuning dwell row + the source tag",
  );
  // The asset notes: `start` is a tree key AND a kernel cue — a sim event
  // of that name would share the slot (documented, single counter).
  s.feedEvent("cabinet-B1", "start");
  assert.deepEqual(lines(s), ["start line one"], "the shared slot continues the rotation (no second counter, no collision)");
});

test("every record carries the hold's window row verbatim (main.ts feeds the hold with zero policy of its own) and drain() READS AND CLEARS in feed order", () => {
  const s = createDialogueStage();
  s.setTree("cabinet-B0", TREE);
  s.setTree("cabinet-B1", TREE);
  s.feedEvent("cabinet-B1", "clear");
  s.feedRunOpen("cabinet-B0");
  s.feedEvent("cabinet-B0", "fire");
  const records = s.drain();
  assert.deepEqual(records.map((r) => [r.volumeId, r.eventId]), [["cabinet-B1", "clear"], ["cabinet-B0", "start"], ["cabinet-B0", "fire"]], "feed order preserved across Cabinets (dispatch order is the stage's only order)");
  for (const r of records) {
    assert.equal(r.window, BANTER_SIGN_DWELL_TICKS, `record for ${r.eventId} carries the tuning dwell row`);
  }
  assert.deepEqual(s.drain(), [], "drain() read AND cleared — the single consumer pass can never double-feed the hold (AD-25 one drain site corroborated at the stage)");
});

test("silence law: no tree, or a tree that does not voice the event, feeds NOTHING — and the counters of voiced slots are untouched by silent feeds", () => {
  const s = createDialogueStage();
  s.feedEvent("cabinet-B9", "fire"); // no tree at all
  s.feedRunOpen("cabinet-B9");
  s.setTree("cabinet-B0", TREE);
  s.feedEvent("cabinet-B0", "deaths"); // tree has no such key
  s.feedRunOpen("cabinet-B0"); // start exists, voices
  assert.deepEqual(s.drain().map((r) => r.line), ["start line zero"], "unvoiced events and missing trees are silent; a single silent feed never consumes a rotation step (mutation: advancing on the miss reddens the NEXT rotation below)");
  s.feedEvent("cabinet-B0", "fire");
  assert.deepEqual(lines(s), ["fire line zero"], "the fire slot's counter is still 0 after the silent `deaths` feed");
});

test("setTree swaps the tree without rewinding the rotation: the swapped tree rotates from the NEXT occurrence (counters are per-slot, not per-tree)", () => {
  const s = createDialogueStage();
  s.setTree("cabinet-B0", { go: [{ id: "a0", line: "old tree line" }, { id: "a1", line: "old tree line two" }] });
  s.feedEvent("cabinet-B0", "go");
  assert.deepEqual(lines(s), ["old tree line"]);
  s.setTree("cabinet-B0", { go: [{ id: "b0", line: "new zero" }, { id: "b1", line: "new one" }, { id: "b2", line: "new two" }] });
  s.feedEvent("cabinet-B0", "go");
  assert.deepEqual(lines(s), ["new one"], "counter carried (1) into the swapped tree: branch[1 mod 3] — a swapped tree never restarts the rotation mid-conversation");
});

test("handoff pair law: feedHandoff queues the OUTGOING parting line then the INCOMING settling line, in that order, tagged handoff-out/handoff-in — a swapped pair reads as the newcomer greeting itself (the AC's handoff law)", () => {
  const s = createDialogueStage();
  // No tree needed: the exchange is room-level (AD-25), authored in
  // core/room/handoff-scripts.ts, rotated through the same slot machinery.
  s.feedHandoff("cabinet-B1");
  assert.deepEqual(
    s.drain(),
    [
      { volumeId: "cabinet-B1", eventId: "handoff-out", line: HANDOFF_LINES.out[0]!.line, window: BANTER_SIGN_DWELL_TICKS, source: "handoff-out" },
      { volumeId: "cabinet-B1", eventId: "handoff-in", line: HANDOFF_LINES.in[0]!.line, window: BANTER_SIGN_DWELL_TICKS, source: "handoff-in" },
    ],
    "out first, in second — each its own rotation slot (the pair never collides with tree keys)",
  );
});

test("handoff rotation over the IMPORTED authored sets (KEEP-16): both branch sets are non-empty, and every handoff round paints branch[i mod len] for i in 0..2*len — pinning the shipped 4+4 sets rotate through ALL their text, plus the HANDOFF_TEXTS derivation law", () => {
  // Non-emptiness FIRST: an empty set makes the rotation law vacuous
  // (rotate() returns null on len 0 — the stage would go silent and this
  // file would pass on nothing). KEEP-16: the test rotates over the
  // IMPORTED sets, never a restatement of the text.
  assert.ok(HANDOFF_LINES.out.length > 0, "the outgoing parting set is authored non-empty");
  assert.ok(HANDOFF_LINES.in.length > 0, "the incoming settling set is authored non-empty");
  assert.deepEqual(
    HANDOFF_TEXTS,
    [...HANDOFF_LINES.out.map((n) => n.line), ...HANDOFF_LINES.in.map((n) => n.line)],
    "HANDOFF_TEXTS is the flat view of the pair (derived, so pair and flat set can never drift — character-lint joins on this)",
  );

  const s = createDialogueStage();
  const rounds = Math.max(HANDOFF_LINES.out.length, HANDOFF_LINES.in.length) * 2;
  const outs: string[] = [];
  const ins: string[] = [];
  for (let i = 0; i < rounds; i++) {
    s.feedHandoff("cabinet-B0");
    const records = s.drain();
    assert.equal(records.length, 2, `round ${i} voices exactly the pair`);
    outs.push(records[0]!.line);
    ins.push(records[1]!.line);
  }
  assert.deepEqual(
    outs,
    Array.from({ length: rounds }, (_, i) => HANDOFF_LINES.out[i % HANDOFF_LINES.out.length]!.line),
    "the out slot rotates branch[i mod out.len] across the WHOLE authored set, twice over",
  );
  assert.deepEqual(
    ins,
    Array.from({ length: rounds }, (_, i) => HANDOFF_LINES.in[i % HANDOFF_LINES.in.length]!.line),
    "the in slot rotates branch[i mod in.len] across the WHOLE authored set, twice over",
  );
});

test("per-Cabinet and per-eventId namespaces stay separate: the same feed at two Cabinets rotates independently, and a handoff slot never disturbs the tree slots of the same Cabinet", () => {
  const s = createDialogueStage();
  s.setTree("cabinet-B0", TREE);
  s.setTree("cabinet-B1", TREE);
  s.feedEvent("cabinet-B0", "fire");
  s.feedEvent("cabinet-B0", "fire");
  s.feedEvent("cabinet-B1", "fire");
  const records = s.drain() as DialogueLineRecord[];
  assert.deepEqual(records.map((r) => r.line), ["fire line zero", "fire line one", "fire line zero"], "B1's first firing starts at branch 0 while B0 is at branch 2 (counters are per-Cabinet)");
  s.feedHandoff("cabinet-B0");
  const pair = s.drain();
  assert.deepEqual(pair.map((r) => r.eventId), ["handoff-out", "handoff-in"], "the exchange lands on its own slots");
  s.feedEvent("cabinet-B0", "fire");
  assert.deepEqual(lines(s), ["fire line two"], "the handoff consumed no fire rotation step (distinct eventId keys, distinct counters)");
});
