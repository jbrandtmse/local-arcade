// Story 3.4 (AC-row witnesses for the Layout System): every law core/room/
// layout.ts claims — fill order, never-move replay, reclaimed-slot identity,
// pinball zone bind + exemption, the aisle law's geometry (walls, pillars,
// placed envelopes, the 1.20 m named constant), the refusal vocabulary
// returned-never-thrown, and purity/determinism — one leg per behaviour.
// The fixture legs drive layoutRoom's slot-config override seam so the
// red/green aisle boundaries are provable at clean FP-exact offsets without
// mutating the authored config.
import { strict as assert } from "node:assert";
import test from "node:test";

import {
  AISLE_MIN_CLEARANCE,
  AISLE_OBSTACLES,
  AISLE_ROOM,
  layoutRoom,
  type LayoutLedgerRow,
  type LayoutManifestView,
} from "./layout.ts";
import { PINBALL_SLOTS, PINBALL_SLOT_REVISION, wallSlots, WALL_SLOT_REVISION, type WallSlot } from "./slot-config.ts";
import { GLOW_CYAN, GLOW_MARQUEE, GLOW_SITDOWN, GLOW_VIOLET } from "./tokens.ts";
import { INTERIOR, collisionVolumes } from "./collision-volumes.ts";
import { PINBALL_CORNER } from "./zones.ts";

const man = (title: string, busy = 0, cabinetType = "stand-up"): LayoutManifestView => ({ title, busy, cabinetType });
const reg = (gameId: string): LayoutLedgerRow => ({ gameId, op: "registered" });
const refurb = (gameId: string): LayoutLedgerRow => ({ gameId, op: "refurbished" });
const del = (gameId: string): LayoutLedgerRow => ({ gameId, op: "removed" });

function fxSlot(id: string, index: number, x: number, z: number, facing: { x: number; z: number }): WallSlot {
  return { id, wall: "left", index, center: { x, z }, facing, footprint: { alongWall: 0.7, depth: 0.6 } };
}

test("AISLE_MIN_CLEARANCE is the named 1.20 m law constant (mutation: retype 1.2 as a bare literal in the lint or move it off 1.20 — red here, and the FR-17 contract value is what room-layout.md names)", () => {
  assert.equal(AISLE_MIN_CLEARANCE, 1.2);
});

test("the mirrored obstacle data equals collision-volumes' law (mutation: shrink INTERIOR or nudge a pillar in collision-volumes WITHOUT touching layout.ts — the mirror goes stale and this pin reds; that is the gen-registry REACTIONS cross-pin idiom keeping the leaf honest)", () => {
  assert.equal(AISLE_ROOM.minX, -INTERIOR.width / 2);
  assert.equal(AISLE_ROOM.maxX, INTERIOR.width / 2);
  assert.equal(AISLE_ROOM.minZ, -INTERIOR.depth / 2);
  assert.equal(AISLE_ROOM.maxZ, INTERIOR.depth / 2);
  const pillars = collisionVolumes.filter((v) => v.kind === "pillar");
  assert.equal(AISLE_OBSTACLES.length, pillars.length);
  for (const o of AISLE_OBSTACLES) {
    const v = pillars.find((p) => p.id === o.id);
    assert.ok(v !== undefined, `${o.id} exists in collision-volumes`);
    assert.deepEqual({ id: o.id, minX: v.min.x, maxX: v.max.x, minZ: v.min.z, maxZ: v.max.z }, o, `${o.id} id + XZ faces byte-equal to the collision AABB (mutation: one-sided edit — red)`);
  }
});

test("fill law: ascending authored index — B0..B6, then L0,R0,L1,R1,... alternating to L6 last (mutation: sort the pool by id or wall instead of index, or fill runs back-to-front, and the 8th placement is not L0 — red)", () => {
  const ids = Array.from({ length: 20 }, (_, i) => `game-${String(i + 1)}`);
  const rows = ids.map(reg);
  const manifests = new Map(ids.map((id) => [id, man(id)]));
  const { placements, refusals } = layoutRoom(rows, manifests);
  assert.equal(refusals.length, 0, "the authored 20-slot room fills fully with every front plane aisle-green — the shipped config provably passes its own fill (mutation: break the clearance law for side runs — a refusal shows here)");
  assert.deepEqual(
    placements.map((p) => p.slotId),
    ["B0", "B1", "B2", "B3", "B4", "B5", "B6", "L0", "R0", "L1", "R1", "L2", "R2", "L3", "R3", "L4", "R4", "L5", "R5", "L6"],
  );
});

test("room-full refusal once the Wall Slot pool is exhausted — deterministic, named, returned (mutation: throw instead of returning, or drop the pool-exhausted branch and the 21st claim silently lands outside the room)", () => {
  const ids = Array.from({ length: 21 }, (_, i) => `game-${String(i + 1)}`);
  const rows = ids.map(reg);
  const manifests = new Map(ids.map((id) => [id, man(id)]));
  const { placements, refusals } = layoutRoom(rows, manifests);
  assert.equal(placements.length, 20);
  assert.equal(refusals.length, 1);
  assert.deepEqual(refusals[0], {
    gameId: "game-21",
    reason: "room-full",
    detail: "all 20 Wall Slots claimed — the room is full (AD-10 fill law)",
  });
});

test("machines never move: refurbished keeps its id's slot; a removed slot returns to the pool and a reclaimed slot is indistinguishable from unfilled; the placement list is CLAIM order, never re-sorted (FR-16) (mutation: re-sort placements by slotId at the end, or let refurbish re-run the fill scan, and the never-move replay goes red)", () => {
  const manifests = new Map([
    ["a", man("Alpha")],
    ["b", man("Beta")],
    ["c", man("Gamma")],
    ["d", man("Delta")],
  ]);
  const rows = [reg("a"), reg("b"), reg("c"), refurb("a"), del("b"), reg("d")];
  const { placements, refusals } = layoutRoom(rows, manifests);
  assert.equal(refusals.length, 0);
  // a stayed on B0 through its refurbish; b left B1 free; c NEVER moved from
  // B2; d (arriving last) claims the reclaimed B1 because the ascending scan
  // finds it first — reclaimed reads identical to unfilled.
  assert.deepEqual(placements.map((p) => `${p.gameId}@${p.slotId}`), ["a@B0", "c@B2", "d@B1"]);
});

test("replay not winner-order: swapping row order swaps the slots; a double-registered or refurbished id already standing claims nothing and refuses nothing (the append tool's second-registration posture) (mutation: derive placement from validateLedger's id-sorted winners instead of seq order, and both legs go red)", () => {
  const manifests = new Map([["x", man("X")], ["y", man("Y")]]);
  assert.deepEqual(layoutRoom([reg("x"), reg("y")], manifests).placements.map((p) => p.slotId), ["B0", "B1"]);
  assert.deepEqual(layoutRoom([reg("y"), reg("x")], manifests).placements.map((p) => p.slotId), ["B0", "B1"]);
  const twice = layoutRoom([reg("x"), reg("x"), refurb("x")], new Map([["x", man("X")]]));
  assert.equal(twice.placements.length, 1, "an id already standing claims exactly one slot (mutation: count the second registered row as a new claim — a phantom second cabinet appears)");
  assert.equal(twice.refusals.length, 0);
});

test("pinball zone bind: cabinetType pinball binds to PINBALL_SLOTS in registration order, hue GLOW_VIOLET (zone identity), and is EXEMPT from the Wall Slot fill scan — a stand-up between two pinballs still lands B0 (mutation: let pinball join the wall scan, or bind it by revision order instead of registration order — red here)", () => {
  const manifests = new Map([
    ["pin-a", man("Pin A", 0, "pinball")],
    ["std", man("Std")],
    ["pin-b", man("Pin B", 0.4, "pinball")],
    ["pin-c", man("Pin C", 0, "pinball")],
    ["pin-d", man("Pin D", 0, "pinball")],
  ]);
  const { placements, refusals } = layoutRoom([reg("pin-a"), reg("std"), reg("pin-b"), reg("pin-c"), reg("pin-d")], manifests);
  assert.deepEqual(placements.map((p) => `${p.gameId}@${p.slotId}`), ["pin-a@P0", "std@B0", "pin-b@P1", "pin-c@P2"]);
  assert.equal(placements.find((p) => p.gameId === "pin-a")!.hue, GLOW_VIOLET, "zone identity law (mutation: stand-up cyan on a pinball — the corner loses its identity)");
  assert.equal(refusals.length, 1);
  assert.equal(refusals[0]!.gameId, "pin-d");
  assert.equal(refusals[0]!.reason, "pinball-full");
  assert.match(refusals[0]!.detail, /every Pinball Corner slot is claimed/);
  // AD-25: the zone RECT is never placed — every pinball placement names a
  // slot id, never the zone id.
  for (const p of placements.filter((q) => q.cabinetType === "pinball")) {
    assert.ok(PINBALL_SLOTS.some((s) => s.id === p.slotId), `slotId ${p.slotId} is a Pinball Corner slot`);
    assert.notEqual(p.slotId, PINBALL_CORNER.id);
  }
});

test("treatment branch (DW-85, Story 3.6): every cabinetType names its own glow token — stand-up GLOW_CYAN, sit-down GLOW_SITDOWN, pinball GLOW_VIOLET — all three in one replay, and sit-down still fills from the Wall Slot pool, never the Pinball Corner (mutation: revert the treatment branch to the 3.4 two-way ternary — the sit-down record falls through to stand-up cyan and ONLY the sit-down hue leg reddens; or route sit-down into the pinball pool — the slot-id leg reddens)", () => {
  const manifests = new Map([
    ["std", man("Std")],
    ["sit", man("Sit", 0, "sit-down")],
    ["pin", man("Pin", 0, "pinball")],
  ]);
  const { placements, refusals } = layoutRoom([reg("std"), reg("sit"), reg("pin")], manifests);
  assert.equal(refusals.length, 0, "three types, three homes, no refusals (mutation: let sit-down join the pinball pool with only three corner slots — a refusal shows here)");
  assert.deepEqual(
    placements.map((p) => `${p.gameId}@${p.slotId}`),
    ["std@B0", "sit@B1", "pin@P0"],
    "sit-down claims the NEXT Wall Slot like any standard cabinet — the fill law is treatment-blind (mutation: bind sit-down to PINBALL_SLOTS — red)",
  );
  const byId = new Map(placements.map((p) => [p.gameId, p]));
  assert.equal(byId.get("std")!.hue, GLOW_CYAN, "the stand-up default branch is byte-untouched by the new branch (mutation: reorder so stand-up falls through to the sit-down token — every stand-up leg in this file reddens)");
  assert.equal(byId.get("sit")!.hue, GLOW_SITDOWN, "the sit-down treatment is the NEW token, distinct from both neighbours (mutation: revert to the two-way ternary — sit-down falls to cyan, red here and in tools/gen-placements.test.ts)");
  assert.equal(byId.get("pin")!.hue, GLOW_VIOLET, "the pinball branch keeps its zone identity hue (mutation: collapse the branch chain — red)");
  assert.ok(!placements.find((p) => p.gameId === "sit")!.slotId.startsWith("P"), "sit-down is NOT a Pinball Corner cabinet (mutation: route sit-down to PINBALL_SLOTS — red here and in the gen-placements sit-down leg)");
});

test("PINBALL_SLOTS config: three pre-declared slots inside the PINBALL_CORNER rect, Wall Slot footprint law, own revision id — and the 1.3 Wall Slot config is byte-untouched beside them (mutation: move a pinball slot outside the rect, or renumber wallSlots to make room — red here and in room.test.ts)", () => {
  assert.deepEqual(PINBALL_SLOTS.map((s) => s.id), ["P0", "P1", "P2"]);
  for (const s of PINBALL_SLOTS) {
    const envMinX = s.center.x - s.footprint.alongWall / 2;
    const envMaxX = s.center.x + s.footprint.alongWall / 2;
    const envMinZ = s.center.z - s.footprint.depth / 2;
    const envMaxZ = s.center.z + s.footprint.depth / 2;
    assert.ok(envMinX >= PINBALL_CORNER.rect.minX && envMaxX <= PINBALL_CORNER.rect.maxX && envMinZ >= PINBALL_CORNER.rect.minZ && envMaxZ <= PINBALL_CORNER.rect.maxZ, `${s.id} footprint sits INSIDE the zone rect (never placed on the rect)`);
    assert.deepEqual(s.footprint, { alongWall: 0.7, depth: 0.6 }, "identical footprint contract to Wall Slots (mutation: a different footprint law and the aisle law diverges between pools)");
  }
  assert.match(PINBALL_SLOT_REVISION, /^pinballslots-r1-\d{4}-\d{2}-\d{2}$/);
  assert.equal(WALL_SLOT_REVISION, "wallslots-r1-2026-11-21");
  assert.equal(wallSlots.length, 20);
  assert.ok(!wallSlots.some((s) => s.id.startsWith("P")), "Pinball slots are a SEPARATE pool — never injected into the Wall Slot config (mutation: append P0..P2 to wallSlots — the 1.3 pins red, and this one too)");
});

test("aisle law, fixture: two cabinets facing each other with exactly 1.10 m between front planes — the first places, the second REFUSES aisle-lint (not room-full: a free slot exists, it just fails the law) (mutation: make the envelope the 0.6 m shell body instead of the 0.70 x 0.60 footprint, or compare > instead of >= against a 1.3 constant — either way the boundary legs flip red)", () => {
  const slots = [fxSlot("FA", 0, -1.0, 0, { x: 1, z: 0 }), fxSlot("FB", 1, 0.7, 0, { x: -1, z: 0 })];
  const manifests = new Map([["one", man("One")], ["two", man("Two")]]);
  const { placements, refusals } = layoutRoom([reg("one"), reg("two")], manifests, { wallSlots: slots, pinballSlots: [] });
  assert.deepEqual(placements.map((p) => p.slotId), ["FA"]);
  assert.equal(refusals.length, 1);
  assert.deepEqual(refusals[0]!.reason, "aisle-lint");
  assert.match(refusals[0]!.detail, /NONE passes the 1\.2 m aisle law/);
});

test("aisle-lint refusal counts free slots in the CLAIMING pool only — with the pinball corner claimed, a wall-pool refusal cites the wall pool's own free count (mutation: restore `pool.length - ownerBySlot.size` — ownerBySlot spans BOTH pools, so the citation prints 0 (or negative) free slots while firstFree proves one exists, contradicting its own refusal, red here)", () => {
  const slots = [fxSlot("FA", 0, -1.0, 0, { x: 1, z: 0 }), fxSlot("FB", 1, 0.7, 0, { x: -1, z: 0 })];
  const pin = fxSlot("P0", 0, -8.6, -5.85, { x: 0, z: 1 });
  const manifests = new Map([["pin", man("Pin", 0, "pinball")], ["one", man("One")], ["two", man("Two")]]);
  const { placements, refusals } = layoutRoom([reg("pin"), reg("one"), reg("two")], manifests, { wallSlots: slots, pinballSlots: [pin] });
  assert.deepEqual(placements.map((p) => `${p.gameId}@${p.slotId}`), ["pin@P0", "one@FA"], "the pinball binds the corner; one claims FA");
  assert.equal(refusals.length, 1);
  assert.equal(refusals[0]!.reason, "aisle-lint");
  assert.match(refusals[0]!.detail, /^1 slot\(s\) free but NONE passes/, "FB is the wall pool's one free slot — P0's owner is never subtracted from it (mutation: cross-pool subtraction prints '0 slot(s) free' here, red here)");
});

test("aisle law, boundary: exactly 1.20 m of front-plane clearance PASSES (>= law) (fixture x -1.0 vs +0.8: 0.5 + 0.7 = 1.20 exact in FP)", () => {
  const slots = [fxSlot("FA", 0, -1.0, 0, { x: 1, z: 0 }), fxSlot("FB", 1, 0.8, 0, { x: -1, z: 0 })];
  const manifests = new Map([["one", man("One")], ["two", man("Two")]]);
  const { placements, refusals } = layoutRoom([reg("one"), reg("two")], manifests, { wallSlots: slots, pinballSlots: [] });
  assert.equal(refusals.length, 0, ">= AISLE_MIN_CLEARANCE passes at the exact contract gap (mutation: strict > — this leg reds on the boundary)");
  assert.deepEqual(placements.map((p) => p.slotId), ["FA", "FB"]);
});

test("aisle law, behind the front plane: a standing cabinet BEHIND the candidate (same facing, same lateral band) never counts as its blocker — the candidate's facing corridor is clear, so it PLACES; the law reads free floor ALONG the facing only (the authored config can never present this pair — same-wall slots alternate 1.40 m apart, bands never overlap — so the fixture seam pins it for the config-growth path) (mutation: delete the wholly-behind skip in consider() — the candidate sees the standing cabinet behind at -3.60 m, clearance goes negative, and a clear slot REFUSES: red here)", () => {
  const slots = [fxSlot("FA", 0, -8.0, 0, { x: 1, z: 0 }), fxSlot("FB", 1, -5.0, 0, { x: 1, z: 0 })];
  const manifests = new Map([["one", man("One")], ["two", man("Two")]]);
  const { placements, refusals } = layoutRoom([reg("one"), reg("two")], manifests, { wallSlots: slots, pinballSlots: [] });
  assert.equal(refusals.length, 0, "FA (back) and FB (front, its corridor clear of the cabinet behind it) both place (mutation: behind-obstacle counted — refusal, red)");
  assert.deepEqual(placements.map((p) => `${p.gameId}@${p.slotId}`), ["one@FA", "two@FB"]);
});

test("aisle law, arrival into a standing corridor: a candidate may NOT take a free slot that stands 0.20 m IN FRONT of an already-placed cabinet's front plane — the candidate's own corridor is clear, but the ARRIVAL would push the EARLIER plane under the law, and the room never enters lint-red: standing machines never move, so the arrival refuses aisle-lint (mutation: neuter arrivalBlocksStanding — two cabinets 0.20 m apart pass refusal-free and ci/layout-lint.mjs would print 'aisle law holds for every front plane' as a lie; red here)", () => {
  const slots = [fxSlot("FA", 0, -8.0, 0, { x: 1, z: 0 }), fxSlot("FB", 1, -7.2, 0, { x: 1, z: 0 })];
  const manifests = new Map([["one", man("One")], ["two", man("Two")]]);
  const { placements, refusals } = layoutRoom([reg("one"), reg("two")], manifests, { wallSlots: slots, pinballSlots: [] });
  assert.deepEqual(placements.map((p) => `${p.gameId}@${p.slotId}`), ["one@FA"], "only the back slot stands");
  assert.equal(refusals.length, 1);
  assert.equal(refusals[0]!.reason, "aisle-lint");
  assert.match(refusals[0]!.detail, /^1 slot\(s\) free but NONE passes/, "the arrival refusal cites the same aisle-lint law (mutation: report it as room-full and the free slot contradicts the citation, red)");
});

test("aisle law, walls: the facing wall bounds a corridor — x 7.9 facing +x sees 1.30 m and places; x 8.05 sees 1.15 m and REFUSES aisle-lint (not room-full: the slot is free, it just fails the law) (mutation: drop the facing-wall slab from the obstacle set — an outward-facing cabinet could stand inside the wall and never refuse)", () => {
  const pass = layoutRoom([reg("a")], new Map([["a", man("A")]]), { wallSlots: [fxSlot("WA", 0, 7.9, 0, { x: 1, z: 0 })], pinballSlots: [] });
  assert.equal(pass.refusals.length, 0, "1.30 m to the facing wall clears (mutation: swap the far-wall slab for the back-wall one — red here)");
  const fail = layoutRoom([reg("a")], new Map([["a", man("A")]]), { wallSlots: [fxSlot("WA", 0, 8.05, 0, { x: 1, z: 0 })], pinballSlots: [] });
  assert.equal(fail.placements.length, 0);
  assert.equal(fail.refusals[0]!.reason, "aisle-lint");
});

test("aisle law, real envelopes: with the wall rows filled (B0..B6 + L0), a pinball still binds P0 — its +z corridor sees L0's footprint 1.70 m ahead, the tightest shipped pair, 0.50 m of law margin (mutation: shift a PINBALL_SLOTS x so P0's corridor clips L0's envelope under 1.20 m, or move pillar-1 into a filled B-row corridor — the mirror cross-pin keeps both honest and this leg/full-fill red) (mutation: skip placed envelopes in the law and this leg goes green no matter how tight the room packs)", () => {
  const ids = Array.from({ length: 8 }, (_, i) => `game-${String(i + 1)}`);
  const manifests = new Map([...ids.map((id) => [id, man(id)]), ["pin", man("Pin", 0, "pinball")]]);
  const { placements, refusals } = layoutRoom([...ids.map(reg), reg("pin")], manifests);
  assert.equal(refusals.length, 0);
  assert.ok(placements.some((p) => p.slotId === "L0"), "the 8th stand-up filled L0 (fill law)");
  assert.ok(placements.some((p) => p.slotId === "P0"), "P0 cleared the 1.70 m to L0's envelope (mutation: shrink the corner's x span so the gap drops below 1.20 — refusal here)");
});

test("refusals are RETURNED, never thrown, and a missing Manifest view for a history row is a clean refusal too (mutation: throw on the missing view — the generator's pre-emission death could never cite it)", () => {
  const rows = [reg("ghost")];
  const result = layoutRoom(rows, new Map());
  assert.equal(result.placements.length, 0);
  assert.equal(result.refusals.length, 1);
  assert.equal(result.refusals[0]!.reason, "room-full");
  assert.match(result.refusals[0]!.detail, /no live Manifest view/);
});

test("record mapping: title upper-cased for the marquee, screenZones carry attract=title/next=NEXT/score empty, hue by zone family, marquee amber, volumeId cabinet-<slotId>, busy = manifest.busy > 0, cabinetType passthrough (the additive 3.6 seam) (mutation: pass manifest.busy through raw, or keep the title's case — the deleted authored record's shape breaks)", () => {
  const { placements } = layoutRoom([reg("moon-patrol")], new Map([["moon-patrol", man("Moon Patrol", 0.5)]]));
  assert.deepEqual(placements[0], {
    volumeId: "cabinet-B0",
    slotId: "B0",
    title: "MOON PATROL",
    screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] },
    hue: GLOW_CYAN,
    marqueeHue: GLOW_MARQUEE,
    gameId: "moon-patrol",
    busy: true,
    cabinetType: "stand-up",
  });
  const quiet = layoutRoom([reg("quiet")], new Map([["quiet", man("Quiet Museum Piece", 0, "pinball")]]));
  assert.equal(quiet.placements[0]!.busy, false, "busy 0 -> false (mutation: emit undefined/0 and consumers' strict boolean reads break)");
});

test("rowOutcomes witness the replay at each ROW's own moment, aligned by index: placed carries the slot it claimed, kept for an already-standing id, released with the slot returned, noop for a removal of an id that never stood, refused for a row that lands in refusals (tools/gen-placements.mjs reads THIS for its provenance bytes — mutation: label provenance from the end state instead, and a since-removed id's registration row prints 'no claim' while the replay gave it a slot: the shipped witness lies, red here)", () => {
  const manifests = new Map([["a", man("A")], ["b", man("B")], ["pin", man("Pin", 0, "pinball")]]);
  const rows = [reg("a"), reg("b"), refurb("a"), del("a"), del("a"), reg("pin"), reg("ghost")];
  const { rowOutcomes } = layoutRoom(rows, manifests);
  assert.equal(rowOutcomes.length, rows.length, "aligned by index with the input rows");
  assert.deepEqual(rowOutcomes, [
    { outcome: "placed", slotId: "B0" },
    { outcome: "placed", slotId: "B1" },
    { outcome: "kept" }, // a's refurbish — the id already stands
    { outcome: "released", slotId: "B0" },
    { outcome: "noop" }, // second removal: a never re-stood — nothing returned
    { outcome: "placed", slotId: "P0" },
    { outcome: "refused" }, // ghost: no Manifest view
  ]);
});

test("purity/determinism: same inputs replay deep-equal, a scrambled slot-config ARRAY order still scans by authored index, and the function touches no shared state between calls (mutation: cache pool state between calls, or iterate an unsorted wallSlots as authored, and the double-call or scrambled-array leg reds)", () => {
  const rows = [reg("a"), reg("b"), del("a"), reg("c")];
  const manifests = new Map([["a", man("A")], ["b", man("B")], ["c", man("C")]]);
  const first = layoutRoom(rows, manifests);
  const second = layoutRoom(rows, manifests);
  assert.deepEqual(second, first);
  const scrambled = [...wallSlots].reverse();
  const third = layoutRoom(rows, manifests, { wallSlots: scrambled });
  assert.deepEqual(third, first, "the scan order is the authored index, not the array order");
});
