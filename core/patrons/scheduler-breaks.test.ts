// Story 1.6 QA (AC4/AC5): the roundBreak half of the scheduler's
// canonical-break law. Every executed break in the rig suites drains a
// natural gameEnded (the sim's gameover pair); the sim's OTHER canonical
// end event — level clear -> roundBreak — reaches the same arbitration
// only through this file. Two pins: at a roundBreak a PRESENT waiting
// Visitor takes over through the SeatHandover interface (claim honoured,
// queue cleared, no extra autoplay run consumed, figure lifts off, the
// taken chair is not reclaimed), and with the claimant ABSENT the busy
// machine re-offers THAT same break on the next derived seed while the
// wait persists — "every break re-offers" must hold on both break kinds.
//
// Tier, labelled honest: the scheduler against its documented injected
// seam (SeatHandover — records at this seam are plain data; the seat's
// real sit/stand law is pinned in seat.test.ts, and the real-rig legs of
// both laws run the gameEnded kind in scheduler.test.ts). Real scheduler,
// real presenter, real placements (busy B0), real player, real wrapper
// instance. Story 1.7 adds the launch-gate pair at the same seam (the
// faultedFor predicate is arbRig's optional third input; the real-rig
// fault-during-autoplay leg runs in scheduler.test.ts).
import test from "node:test";
import assert from "node:assert/strict";
import type { EventRecord } from "../loop.ts";
import { createGameInstance } from "../contract/index.ts";
import { TARGET_REACH, createPlayerController, type PlayerController } from "../player.ts";
import { placementGeometry } from "../room/cabinets.ts";
import { ENTRY_SPAWN, collisionVolumes } from "../room/collision-volumes.ts";
import { gameRegistry } from "../../generated/game-registry.ts";
import { createFigurePresenter, type FigurePresenter } from "./presenter.ts";
import {
  ATTRACT_DWELL_TICKS,
  WAIT_LEAVE_DWELL_TICKS,
  createPatronScheduler,
  derivedSeed,
  type PatronScheduler,
  type SeatHandover,
} from "./scheduler.ts";

const ENTRY = gameRegistry.find((e) => e.id === "moon-patrol")!;
const IMPULSES = ENTRY.impulses!;

function breakRec(tick: number, type: "roundBreak"): EventRecord {
  return { gameId: ENTRY.id, tick, event: { type, payload: {} } };
}

// The seat's one-chair contract, mirrored at the injected seam: a taken
// chair blocks a second takeOver, and seatedAt reports exactly the volume
// handed over (what the real seat does after its sit law ran).
function arbRig(faultedFor?: (gameId: string) => boolean) {
  const player = createPlayerController(collisionVolumes, ENTRY_SPAWN);
  const presenter: FigurePresenter = createFigurePresenter();
  const taken: string[] = [];
  let seatedVolume: string | null = null;
  const seat: SeatHandover = {
    takeOver(volumeId) {
      if (seatedVolume !== null) return false;
      seatedVolume = volumeId;
      taken.push(volumeId);
      return true;
    },
    seatedAt(volumeId) {
      return seatedVolume === volumeId;
    },
  };
  const instance = createGameInstance(ENTRY.createSim, ENTRY.seed ?? 0);
  const sched: PatronScheduler = createPatronScheduler({ seat, player, presenter, faultedFor });
  sched.track({
    volumeId: "cabinet-B0",
    gameId: ENTRY.id,
    instance,
    seed: ENTRY.seed!,
    impulses: IMPULSES,
  });
  const b0 = () => sched.state().cabinets.find((c) => c.volumeId === "cabinet-B0")!;
  return { player, presenter, sched, instance, taken, b0 };
}

function distToFront(player: PlayerController): number {
  const f = placementGeometry("B0").front;
  const s = player.state;
  return Math.sqrt((s.x - f.x) ** 2 + (s.z - f.z) ** 2);
}

test("roundBreak handover: a PRESENT waiting Visitor takes over at a level-clear break through the SeatHandover seam (queue cleared, no extra run consumed, figure lifts off, the taken chair is not reclaimed)", () => {
  const r = arbRig();
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // the authored dwell closes: autoplay run 1 launched
  assert.equal(r.b0().occupancy, "patron-autoplay", "the Patron owns the machine before the break");
  assert.equal(r.b0().runCount, 1);

  r.sched.claimWait("cabinet-B0");
  assert.equal(r.b0().queue.length, 1, "the Visitor's claim is in the queue");
  assert.deepEqual(r.sched.drainWaitCues(), [{ volumeId: "cabinet-B0", kind: "join" }], "the join queued its plain-data cue (2.6)");

  const g = placementGeometry("B0");
  r.player.teleport({ x: g.front.x + g.facing.x * 0.5, z: g.front.z + g.facing.z * 0.5, yaw: 0, pitch: 0 });
  assert.ok(distToFront(r.player) <= TARGET_REACH, "the claimant stands inside the presence radius");

  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1);
  assert.deepEqual(r.taken, ["cabinet-B0"], "the roundBreak break arbitrates: the present claim is honoured through the seat seam");
  assert.equal(r.b0().occupancy, "visitor-seated", "occupancy flips exactly as on a gameEnded break");
  assert.deepEqual(r.b0().queue, [], "claims are cleaned up on handover");
  assert.equal(r.b0().runCount, 1, "the handover consumed no extra autoplay run");
  assert.equal(r.sched.figureActive("cabinet-B0"), false, "the figure lifts off for the Visitor at a clear break too");

  r.sched.dispatch([], ATTRACT_DWELL_TICKS + 2);
  assert.equal(r.b0().occupancy, "visitor-seated", "the Patron never reclaims the taken chair (seatedAt gates the launch law)");
});

test("roundBreak re-offer: with the claimant absent the machine restarts autoplay at THAT same level-clear break on the next derived seed, and the wait persists across the break", () => {
  const r = arbRig(); // the player stays at ENTRY_SPAWN
  r.sched.dispatch([], ATTRACT_DWELL_TICKS);
  const seed0 = r.b0().lastSeed;
  assert.equal(seed0, derivedSeed(ENTRY.seed!, 0));

  r.sched.claimWait("cabinet-B0");
  assert.ok(distToFront(r.player) > TARGET_REACH, "the claimant is outside the presence radius");

  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1);
  assert.deepEqual(r.taken, [], "no handover while absent");
  assert.equal(r.b0().occupancy, "patron-autoplay", "busy never withholds: the clear break re-offers as autoplay");
  assert.equal(r.b0().runCount, 2, "the same-break restart ran");
  assert.equal(r.b0().lastSeed, derivedSeed(ENTRY.seed!, 1), "run N+1 takes the next derived seed");
  assert.notEqual(r.b0().lastSeed, seed0, "and it differs from run N");
  assert.equal(r.b0().queue.length, 1, "the absent claim persists (sticky until the out-of-reach dwell releases it, or it is honoured)");
  assert.equal(r.sched.figureActive("cabinet-B0"), true, "the Patron (run 2) stands again");
});

// --- Story 2.6 (DW-67): the out-of-reach dwell release ------------------------

test("2.6 dwell release: a claim held with the claimant out of reach survives every dispatch up to WAIT_LEAVE_DWELL_TICKS and releases on the dwell-fulfilling one (queue cleared, counter reset, no autoplay run spent), and a re-press re-joins with a FRESH join cue (not a reaffirm)", () => {
  const r = arbRig(); // the player stays at ENTRY_SPAWN (absent)
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // run 1 launched; occupancy patron-autoplay
  r.sched.claimWait("cabinet-B0");
  assert.equal(r.b0().queue.length, 1, "the claim is held");
  assert.deepEqual(r.sched.drainWaitCues(), [{ volumeId: "cabinet-B0", kind: "join" }], "the join queued its cue");

  // Absent dispatches up to the dwell minus one: the counter builds, the
  // claim stands. (dispatch() calls, not wall clock — AD-3: the dwell is
  // counted in kernel ticks seen by the dispatch law.)
  for (let t = ATTRACT_DWELL_TICKS + 1; t < ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS; t++) {
    r.sched.dispatch([], t);
  }
  assert.equal(r.b0().queue.length, 1, "one dispatch short of the authored dwell: the claim still stands (mutation: off-by-one release reddens here)");

  r.sched.dispatch([], ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS);
  assert.deepEqual(r.b0().queue, [], "the out-of-reach dwell released the claim — the NEXT announce gate drops with the queue");
  assert.equal(r.b0().runCount, 1, "release is queue-only: no autoplay run was consumed by the release");
  assert.equal(r.b0().occupancy, "patron-autoplay", "the Patron still holds the machine — release is not a handover");

  // Re-press after release: a FRESH join (the queue was empty, so the
  // press is a join — the kind law follows the queue, not history).
  r.sched.claimWait("cabinet-B0");
  assert.equal(r.b0().queue.length, 1, "a re-press re-joins after the release");
  assert.deepEqual(r.sched.drainWaitCues(), [{ volumeId: "cabinet-B0", kind: "join" }], "the re-join is a fresh join cue (mutation: sticky-reaffirm ignoring the empty queue reddens here)");

  // And presence re-arms the counter: a present dispatch resets it, so a
  // claimant who walks back before the dwell keeps the claim (the
  // real-rig walk-back leg in scheduler.test.ts carries that path; here
  // the counter reset is pinned at the seam).
  const g = placementGeometry("B0");
  r.player.teleport({ x: g.front.x + g.facing.x * 0.5, z: g.front.z + g.facing.z * 0.5, yaw: 0, pitch: 0 });
  r.sched.dispatch([], ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS + 1);
  assert.equal(r.b0().queue.length, 1, "the claim survives again after the counter reset");
});

test("2.6 dwell release counts UNBROKEN absence: one present dispatch resets the counter, so absence accumulated across presence gaps never releases a held claim, and a later unbroken span does (the matrix row's 'presence false every dispatch since' half)", () => {
  const r = arbRig(); // the player starts at ENTRY_SPAWN (absent)
  const home = { x: r.player.state.x, z: r.player.state.z, yaw: r.player.state.yaw, pitch: r.player.state.pitch };
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // run 1 launched; occupancy patron-autoplay
  r.sched.claimWait("cabinet-B0");
  assert.equal(r.b0().queue.length, 1, "the claim is held");

  // Build absence to one dispatch short of the dwell (records stay [] —
  // no break arbitration, only the occupancy tick law runs).
  for (let t = ATTRACT_DWELL_TICKS + 1; t < ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS; t++) {
    r.sched.dispatch([], t);
  }
  assert.equal(r.b0().queue.length, 1, "one dispatch short of the dwell: still held");

  // Step IN exactly at the would-be release tick: the present dispatch
  // resets the counter instead of releasing.
  const g = placementGeometry("B0");
  r.player.teleport({ x: g.front.x + g.facing.x * 0.5, z: g.front.z + g.facing.z * 0.5, yaw: 0, pitch: 0 });
  r.sched.dispatch([], ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS);
  assert.equal(r.b0().queue.length, 1, "the present dispatch broke the streak — release requires UNBROKEN absence (mutation: delete the reset else-leg and the carried count releases on the next absent dispatch, red below)");

  // Step back OUT: a fresh unbroken span releases only after a full dwell.
  r.player.teleport(home);
  assert.ok(distToFront(r.player) > TARGET_REACH, "back outside the presence radius");
  for (let t = ATTRACT_DWELL_TICKS + WAIT_LEAVE_DWELL_TICKS + 1; t < ATTRACT_DWELL_TICKS + 2 * WAIT_LEAVE_DWELL_TICKS; t++) {
    r.sched.dispatch([], t);
  }
  assert.equal(r.b0().queue.length, 1, "the second span one dispatch short: absence across the presence gap did not count");
  r.sched.dispatch([], ATTRACT_DWELL_TICKS + 2 * WAIT_LEAVE_DWELL_TICKS);
  assert.deepEqual(r.b0().queue, [], "the second UNBROKEN span released the claim");
});

// --- Story 1.7 (AC5): the launch gate while faulted, at the seam -------------------------

test("1.7 the launch gate while faulted: a faulted Cabinet never fires the dwell launch (no autoplay hook call, no derived seed consumed, occupancy stays attract, figure off), and at a roundBreak under fault the Patron flips to attract with the queue VOIDED instead of consuming a relaunch — an arbitration never relaunches into a dead sim", () => {
  // (a) dwell-launch half: the fault already stands when the dwell closes.
  const r = arbRig(() => true);
  r.sched.dispatch([], ATTRACT_DWELL_TICKS);
  assert.equal(r.b0().occupancy, "attract", "the dwell launch is gated while faulted (busy-never-withholds becomes fallback PERFORMANCE for a faulted cabinet, not a relaunch)");
  assert.equal(r.b0().runCount, 0, "no autoplay run consumed while faulted");
  assert.equal(r.b0().lastSeed, -1, "no derived seed spent at all — the gate precedes the seed arithmetic");
  assert.equal(r.instance.mode(), "attract", "the autoplay hook was never called at a faulted Cabinet");
  assert.equal(r.sched.figureActive("cabinet-B0"), false, "the figure never appears at a faulted Cabinet");

  // (b) break-relaunch half: healthy launch first, the fault lands while a
  // claim sits in the queue, and the break arrives with the claimant absent.
  let broken = false;
  const r2 = arbRig((gameId) => broken && gameId === "moon-patrol");
  r2.sched.dispatch([], ATTRACT_DWELL_TICKS);
  assert.equal(r2.b0().occupancy, "patron-autoplay", "healthy launch first: the Patron holds the machine");
  r2.sched.claimWait("cabinet-B0"); // claim; the player stays at ENTRY_SPAWN (absent at the break)
  broken = true;
  r2.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1);
  assert.deepEqual(r2.taken, [], "no handover (the claimant is absent) — and no relaunch either");
  assert.equal(r2.b0().occupancy, "attract", "the fault lifts the Patron this same dispatch: the break never relaunches a dead sim");
  assert.deepEqual(r2.b0().queue, [], "the queue is voided with the fault (no pending claim on a dead machine)");
  assert.equal(r2.b0().runCount, 1, "no second run consumed — the 1.6 re-offer law does not fire while faulted");
  assert.equal(r2.b0().lastSeed, derivedSeed(ENTRY.seed!, 0), "run 1's derived seed is still the last seed spent");
  assert.equal(r2.instance.mode(), "autoplay", "the raw instance stays where the fault froze it — mode() is corroborative only (an autoplay relaunch would KEEP it \"autoplay\"; only an attract path could flip it): the runCount/lastSeed pins above carry the discrimination (quarantine itself is the guard's law, pinned in containment.test.ts)");
});
