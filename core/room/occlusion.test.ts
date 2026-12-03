// Story 1.3 (AC3, CAP-2 seed): the sampled-sightline pins over the SINGLE
// volume list — the same AABBs Epic 2's audio raycasts will ride (AD-7:
// "what blocks the ear blocks the eye"). Story 3.7 (DW-51) UNIFIES the
// clip: the XZ-plane sightlines below ride the SAME exported slab clip
// core/audio/occlusion.ts runs for the ear (the 1.3/2.1 duplicate deleted
// here — Rule 2 "extend, don't copy"); only the 2-axis wiring stays local,
// and the raw rects stay UNSHRUNK (this is authored-geometry design, not
// the ear's hysteresis). What this story pins is unchanged: each
// door->backmost-side-slot sightline breaks on exactly one pillar, and
// both door->frontmost-slot roadmap sightlines stay unobstructed from the
// entry spawn. Endpoints come from the authored data itself (ENTRY_SPAWN,
// Wall Slot centres), never retyped coordinates.
import test from "node:test";
import assert from "node:assert/strict";
import { ENTRY_SPAWN, collisionVolumes } from "./collision-volumes.ts";
import { wallSlots } from "./slot-config.ts";
import { clipAxis } from "../audio/occlusion.ts";

interface RectXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

// Slab-clipped segment vs axis-aligned rect — DW-51: built on the ONE
// shared clip (core/audio/occlusion.ts clipAxis, the ear's own slab test).
// A segment lying parallel to a slab AND inside it on that axis stays a
// candidate (never an early miss): that discipline is clipAxis's, pinned
// at the clip tier below.
function segHitsRect(ax: number, az: number, bx: number, bz: number, r: RectXZ): boolean {
  const bounds = { t0: 0, t1: 1 };
  if (!clipAxis(r.minX, r.maxX, ax, bx, bounds)) return false;
  if (!clipAxis(r.minZ, r.maxZ, az, bz, bounds)) return false;
  return true;
}

// The occluder set this story designed: the kind-pillar entries of the one
// list. Sampling those (not every current blocker) keeps the pins about the
// authored pillar geometry — when 1.4's shells enter the list at the slot
// centres these segments end on, only real occlusion design changes can
// move them. Epic 2's Audio Manager widens the set itself, on its own pins.
function blockers(): { id: string; rect: RectXZ }[] {
  return collisionVolumes
    .filter((v) => v.kind === "pillar")
    .map((v) => ({ id: v.id, rect: { minX: v.min.x, maxX: v.max.x, minZ: v.min.z, maxZ: v.max.z } }));
}

function blockedBy(ax: number, az: number, bx: number, bz: number): string[] {
  return blockers().filter((b) => segHitsRect(ax, az, bx, bz, b.rect)).map((b) => b.id);
}

function slotCenter(id: string): { x: number; z: number } {
  const s = wallSlots.find((c) => c.id === id);
  assert.ok(s, `slot "${id}" must exist to sample its sightline`);
  return s.center;
}

test("authored occluder set: the kind-pillar entries of the one collision list, ids pillar-1/pillar-2 (AC3)", () => {
  assert.deepEqual(
    collisionVolumes.filter((v) => v.kind === "pillar").map((v) => v.id),
    ["pillar-1", "pillar-2"],
  );
});

test("sampled sightline spawn->L0 breaks on exactly pillar-1; spawn->R0 on exactly pillar-2 (AC3, CAP-2 geometry authored by measurement)", () => {
  const l0 = slotCenter("L0"); // (-9.1, -3.5): the ray runs along the diagonal through pillar-1's centre
  assert.deepEqual(blockedBy(ENTRY_SPAWN.x, ENTRY_SPAWN.z, l0.x, l0.z), ["pillar-1"]);
  const r0 = slotCenter("R0");
  assert.deepEqual(blockedBy(ENTRY_SPAWN.x, ENTRY_SPAWN.z, r0.x, r0.z), ["pillar-2"]);
});

test("roadmap sightlines stay clear: spawn->L6 and spawn->R5 hit no occluder pillar at all (AC3, the CAP-2 success: the unfilled front stretches read from the door)", () => {
  const l6 = slotCenter("L6");
  const r5 = slotCenter("R5");
  assert.deepEqual(blockedBy(ENTRY_SPAWN.x, ENTRY_SPAWN.z, l6.x, l6.z), []);
  assert.deepEqual(blockedBy(ENTRY_SPAWN.x, ENTRY_SPAWN.z, r5.x, r5.z), []);
});

test("the shared slab clip itself (DW-51, helper trust): parallel-inside stays a candidate, parallel-outside misses \u2014 the divide-by-zero case now pins the EAR's clip, not a room-side copy", () => {
  const inside = { t0: 0, t1: 1 };
  assert.equal(clipAxis(0, 1, 0.5, 0.5, inside), true, "parallel to the slab and inside it: no early miss (the naive divide-by-zero version returns a NaN window and reddens here AND the sightlines above)");
  const outside = { t0: 0, t1: 1 };
  assert.equal(clipAxis(0, 1, 2, 2, outside), false, "parallel and outside the slab: miss");
  // The wiring tier the room side adds on top of the clip: two axes share
  // ONE t-window, so an entry on one axis can push past the other's exit.
  const crossing = { t0: 0, t1: 1 };
  assert.equal(clipAxis(0, 1, 0, 0.4, crossing), true, "X crosses the rect (t up to 0.4)");
  assert.equal(clipAxis(0, 1, 2, 3, crossing), false, "Z never reaches the rect: the shared window collapses \u2014 a per-axis AND would have wrongly passed");
});
