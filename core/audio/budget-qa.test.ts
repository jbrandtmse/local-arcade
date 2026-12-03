// Story 3.7 QA (DW-53 x DW-54, census-1 posture): the two budget laws
// INTERACT, and the implement tiers pinned them separately (budget.test.ts
// the filter, budget.test.ts the rank, manager.test.ts each half at the
// manager tier). Here they meet, over the SHIPPED census-1 room: the real
// B0 placement's geometry (generated + placementGeometry, read-only - the
// shipped files are never touched) plus injected ghost chains. Pins:
//  - a nearer RECIPE-LESS chain takes no seat (DW-53) while staying awake;
//  - a SEATED cabinet wins the seat over a nearer recipe-bearing chain
//    (DW-54 over distance), and without seating distance wins (discriminating pair);
//  - a seated but recipe-less chain still gets NO seat - the recipe filter
//    is a seat PRECONDITION, seating only ranks within recipe holders;
//  - with both laws live, the NEAREST_N cut takes seated-first, then
//    distance, and never a recipe-less chain.
// computeBudget is pure over its arguments: no shipped ledger/registry/
// generated file is created, mutated, or reordered (hermetic).
import test from "node:test";
import assert from "node:assert/strict";
import { computeBudget, NEAREST_N, type BudgetListener, type BudgetTarget } from "./budget.ts";
import { gamePlacements } from "../../generated/game-placements.ts";
import { placementGeometry } from "../room/cabinets.ts";

// The shipped census-1 cabinet, at its authored geometry (DW-57 posture:
// the probe witnesses exactly what ships today).
const p0 = gamePlacements[0];
const g0 = placementGeometry(p0.slotId, p0.cabinetType);
// The visitor's ear: 1.2 m in front of B0's front plane, facing the shell
// (the audit's stance posture).
const lx = g0.front.x + g0.facing.x * 1.2;
const lz = g0.front.z + g0.facing.z * 1.2;
const EAR: BudgetListener = { x: lx, z: lz, yaw: Math.atan2(-(g0.center.x - lx), -(g0.center.z - lz)) };

const shippedB0 = (over: Partial<BudgetTarget> = {}): BudgetTarget => ({
  volumeId: p0.volumeId,
  x: g0.center.x,
  z: g0.center.z,
  visitorOccupied: false,
  hasRecipe: true,
  ...over,
});

test("QA (DW-53 at census 1): an injected recipe-less chain STANDING AT THE EAR is awake but takes no seat - the shipped B0 keeps the room's only budget seat (mutation: drop the hasRecipe term in budget.ts cullable filter and the ghost enters inBudgetIds, red here; the no-dead-machines law stays intact because the ghost remains in awakeIds)", () => {
  const ghost: BudgetTarget = { volumeId: "qa-ghost-recipeless", x: lx, z: lz, visitorOccupied: false, hasRecipe: false };
  const d = computeBudget(EAR, [shippedB0(), ghost]);
  assert.ok(d.awakeIds.includes(ghost.volumeId), "the recipe-less chain wakes (near leg at distance 0) - the liveness law does NOT run through budget seats");
  assert.deepEqual(d.inBudgetIds, [p0.volumeId], "the nearer silent chain holds no seat; the shipped cabinet's seat survives census 1");
});

test("QA (DW-54 x DW-53 pair): with seating, the shipped B0 wins the seat over a NEARER recipe-bearing ghost; unseated, the nearer ghost ranks first (the seated-priority leg is what flips the order - a distance-only sort would not discriminate)", () => {
  const ghost: BudgetTarget = { volumeId: "qa-ghost-recipe", x: lx, z: lz, visitorOccupied: false, hasRecipe: true };
  const seated = computeBudget(EAR, [shippedB0({ visitorOccupied: true }), ghost]);
  assert.deepEqual(seated.inBudgetIds, [p0.volumeId, ghost.volumeId], "visitor-seated B0 first, nearer ghost second (DW-54 ranks seated over distance)");
  const unseated = computeBudget(EAR, [shippedB0(), ghost]);
  assert.deepEqual(unseated.inBudgetIds, [ghost.volumeId, p0.volumeId], "unseated: distance asc wins - the pair separates the seated-priority leg (mutation: delete the visitorOccupied rank term in budget.ts sort and both rows read the unseated order, red here)");
});

test("QA (the interaction's third corner): a SEATED but recipe-less chain still holds NO seat - the recipe filter is a seat precondition; seating only ranks among recipe holders (and the seated silent chain stays fully awake)", () => {
  const seatedGhost: BudgetTarget = { volumeId: "qa-ghost-seated-silent", x: lx, z: lz, visitorOccupied: true, hasRecipe: false };
  const d = computeBudget(EAR, [shippedB0(), seatedGhost]);
  assert.ok(d.awakeIds.includes(seatedGhost.volumeId), "occupied wakes regardless of recipe");
  assert.deepEqual(d.inBudgetIds, [p0.volumeId], "no seat for the seated silent chain - DW-53 narrows the POOL first, DW-54 ranks WITHIN it");
});

test("QA (both laws under the NEAREST_N cut): eight injected chains at the same ear pose - the cut takes exactly NEAREST_N seats: seated-far first, then distance asc, recipe-bearing only; the two nearer silent chains never enter and the two far recipe-bearing chains fall to the cut (mutation: any law edit - filter, rank term, or slice - changes this exact vector, red here)", () => {
  const targets: BudgetTarget[] = [];
  for (let i = 1; i <= 5; i++) targets.push({ volumeId: `qa-recipe-${String(i)}`, x: 0, z: -i, visitorOccupied: false, hasRecipe: true });
  targets.push({ volumeId: "qa-recipe-seated-far", x: 0, z: -5.9, visitorOccupied: true, hasRecipe: true });
  targets.push({ volumeId: "qa-silent-1", x: 0, z: -0.5, visitorOccupied: false, hasRecipe: false });
  targets.push({ volumeId: "qa-silent-2", x: 0, z: -0.8, visitorOccupied: true, hasRecipe: false });
  const d = computeBudget({ x: 0, z: 0, yaw: 0 }, targets);
  assert.equal(d.awakeIds.length, 8, "every chain is within the near radius - all eight wake (budget seats are the narrowed view, not the wake view)");
  assert.equal(d.inBudgetIds.length, NEAREST_N, "exactly NEAREST_N seats exist");
  assert.deepEqual(d.inBudgetIds, ["qa-recipe-seated-far", "qa-recipe-1", "qa-recipe-2", "qa-recipe-3"], "seated-far first, then distance asc among recipe holders; qa-recipe-4/5 take the cut, the silent pair never enters despite being nearest/occupied");
});
