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
import { PATRON_ARRIVAL_ODDS_DENOM } from "../tuning.ts";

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

// --- Story 3.17 (AD-16/AD-23, DW-136): arrivals, handoff, the DW-68 predicate ----
// (3.17 review pass 2: scheduler.test.ts stays byte-unchanged; EVERY
// 3.17 queue-identity/arrival/handoff/figureWaiting leg lands here, at
// the seam — the seeded arrival stream is a pure function of the launch
// history: derivedSeed(entrySeed, patronRolls) % PATRON_ARRIVAL_ODDS_DENOM
// === 0 at an OPEN gate; the gate closes ONLY on a standing VISITOR
// member, never on Patron members. The legs below derive each expected
// arrival from that expression, so the pins read as the law, not as a
// transcription of one seed's accident.)

const arrivalRollFires = (roll: number): boolean => derivedSeed(ENTRY.seed!, roll) % PATRON_ARRIVAL_ODDS_DENOM === 0;

test("3.17 arrival stream + Patron→Patron handoff end-to-end: the seeded roll lands a Patron member at an open-gate break relaunch, the next break hands the machine over (HandoffRecord drained read-and-clear, out/in exchange voiced via drainDialogueLines), the queue drains, and the NEXT firing roll lands again — the whole stream derived from derivedSeed(seed, patronRolls) % DENOM", () => {
  const r = arbRig(); // player at ENTRY_SPAWN (absent — no takeOver branch)
  assert.equal(r.sched.figureWaiting("cabinet-B0"), false, "the DW-68 predicate is false while the queue is empty");
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // run 1 launches; roll 0 spent
  assert.equal(r.b0().queue.length, 0, `roll 0 is a miss at this seed (${arrivalRollFires(0)}) — no Patron yet`);

  // The break relaunch is the open-gate launch that spends roll 1.
  assert.ok(arrivalRollFires(1), "the shipped entry seed + odds row make roll 1 a firing roll (if this reddens, tuning/seed changed — re-derive the leg's ticks, don't patch the assert blind)");
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1);
  assert.deepEqual(r.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }], "the arrival joins the queue as a Patron member stamped with its arrival tick (AD-16: {kind,tick} is the whole identity)");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), true, "DW-68: the queued Patron STANDS waiting (wait-stance figure) while the incumbent plays (figureActive stays true — the 1.6 predicate never merged)");
  assert.equal(r.sched.figureActive("cabinet-B0"), true, "the incumbent Patron still drives");

  // Next break: the Patron at the HEAD takes the seat from the incumbent.
  assert.ok(!arrivalRollFires(2), "roll 2 is a miss — the handoff relaunch adds no second Patron");
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 2, "roundBreak")], ATTRACT_DWELL_TICKS + 2);
  assert.deepEqual(
    r.sched.drainHandoffs(),
    [{ volumeId: "cabinet-B0", tick: ATTRACT_DWELL_TICKS + 2, claimTick: ATTRACT_DWELL_TICKS + 1 }],
    "the HandoffRecord: the waiting Patron (claimTick = its arrival stamp) took the seat at this break's tick (plain data, AD-6 footing)",
  );
  assert.deepEqual(r.sched.drainHandoffs(), [], "read-and-clear: the frame owns the record, once");
  assert.equal(r.b0().queue.length, 0, "the handoff consumed the head member — the queue is empty again");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), false, "no one waits once the Patron has taken the seat");
  assert.equal(r.b0().occupancy, "patron-autoplay", "Patron→Patron handoff keeps the machine in autoplay (the human seat seam is untouched: taken stays [])");
  assert.deepEqual(r.taken, [], "the seat was never handed to the Visitor (this is a Patron handoff, not a sit)");
  assert.deepEqual(r.sched.drainDialogueLines(), [], "no stage injected here — the drain degrades to [] (the stage legs live in dialogue.test.ts; the wiring leg in main-glue.test.ts pins the seam)");

  // The stream keeps firing at its own rhythm: rolls 3..5, the firing one
  // lands a fresh Patron member (Patron-only launches stay OPEN gates).
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 3, "roundBreak")], ATTRACT_DWELL_TICKS + 3); // roll 3 (miss)
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 4, "roundBreak")], ATTRACT_DWELL_TICKS + 4); // roll 4 (miss)
  assert.equal(r.b0().queue.length, 0, `rolls 3 and 4 are both misses (${arrivalRollFires(3)}, ${arrivalRollFires(4)})`);
  assert.ok(arrivalRollFires(5), "roll 5 fires (the stream is a pure function of launch history: closed gates consumed nothing, so the cursor stayed aligned)");
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 5, "roundBreak")], ATTRACT_DWELL_TICKS + 5);
  assert.deepEqual(r.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 5 }], "the next firing roll lands — the seeded schedule replays identically for a replay of the same launch history (AD-4)");
});

test("3.17 closed gate: a standing VISITOR claim closes the arrival gate — the break relaunch with the claim held adds NO Patron member and spends no roll, and a queued VISITOR alone never raises figureWaiting (the DW-68 predicate keys on Patron members, not queue emptiness)", () => {
  const r = arbRig();
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // run 1; roll 0 spent (miss)
  r.sched.claimWait("cabinet-B0"); // join at tick 600; player stays absent
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // relaunch: gate CLOSED
  assert.deepEqual(r.b0().queue, [{ kind: "visitor", tick: ATTRACT_DWELL_TICKS }], "the relaunch spent NO roll (roll 1 would fire at this seed — the closed gate's non-consumption is what keeps the stream aligned) and added NO Patron member");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), false, "the Visitor claim is not a waiting Patron: figureWaiting stays false on a visitor-only queue");
  assert.equal(r.b0().runCount, 2, "the relaunch itself still ran (busy-never-withholds is untouched by the gate)");
  r.sched.claimWait("cabinet-B0"); // sticky press against the Patron queue? No: visitor member held -> reaffirm
  assert.deepEqual(r.sched.drainWaitCues().map((c) => c.kind), ["join", "reaffirm"], "stickiness keys on the VISITOR member (AD-16 identity: a queued Patron never turns the human's E into a reaffirm — pinned positively here by shape, and via the Patron-only case below)");

  // The positive case: with ONLY a Patron member queued, a press is a
  // JOIN (the Patron queue is not the human's held claim).
  const r2 = arbRig();
  r2.sched.dispatch([], ATTRACT_DWELL_TICKS);
  r2.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // roll 1 lands [patron]
  r2.sched.claimWait("cabinet-B0");
  assert.deepEqual(r2.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }, { kind: "visitor", tick: ATTRACT_DWELL_TICKS + 1 }], "the human joins BEHIND the waiting Patron — the queue is a list (AD-16), arrival and claim coexist");
  assert.deepEqual(r2.sched.drainWaitCues().map((c) => c.kind), ["join"], "first human press at a Patron-queued Cabinet is a JOIN, not a reaffirm");
  assert.equal(r2.sched.figureWaiting("cabinet-B0"), true, "the Patron waits on, occupancy-independent");
});

// --- Story 3.17 (loopback-2 KEEP-11): the ONE both-members seam leg -------
// Witnesses 13 and 14: present-at-break seating splices ONLY the visitor
// member (the queued Patron re-queues; figureWaiting stays true), and the
// out-of-reach dwell release FILTERS the visitor out while KEEPING the
// Patron (a waiting Patron never wanders off because a human left the
// room). Spec: exactly ONE leg builds the [patron, visitor] pair and
// pins both directions — here, as two rigs, because the pair is built by
// the identical prefix (arrival roll lands, then claimWait).

test("3.17 both-members law (witnesses 13+14): present-at-break takeOver splices ONLY the visitor member — the queued Patron RE-QUEUES and figureWaiting stays true (no HandoffRecord: present beats the Patron head); the absent-dwell release filters the visitor out and KEEPS the Patron member (its roll was already spent)", () => {
  // (a) PRESENT at the break: the human takes the chair.
  const a = arbRig();
  a.sched.dispatch([], ATTRACT_DWELL_TICKS);
  a.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // roll 1 lands [patron]
  a.sched.claimWait("cabinet-B0");
  assert.deepEqual(a.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }, { kind: "visitor", tick: ATTRACT_DWELL_TICKS + 1 }], "the [patron, visitor] pair the law is about");
  const g = placementGeometry("B0");
  a.player.teleport({ x: g.front.x + g.facing.x * 0.5, z: g.front.z + g.facing.z * 0.5, yaw: 0, pitch: 0 });
  a.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 2, "roundBreak")], ATTRACT_DWELL_TICKS + 2);
  assert.deepEqual(a.taken, ["cabinet-B0"], "present beats the queue head: the Visitor sits (the 1.6 law intact)");
  assert.equal(a.b0().occupancy, "visitor-seated");
  assert.deepEqual(a.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }], "witness 13: takeOver splices ONLY the visitor member — the Patron RE-QUEUES, never voided, never silently dropped");
  assert.equal(a.sched.figureWaiting("cabinet-B0"), true, "the re-queued Patron keeps its wait stance straight through the visitor-seated stretch (DW-68 is occupancy-independent)");
  assert.equal(a.sched.figureActive("cabinet-B0"), false, "figureActive keeps its exact 1.6 meaning: no Patron drives while the Visitor sits (the predicates stay distinct — baseline pins forbid merging)");
  assert.deepEqual(a.sched.drainHandoffs(), [], "present beats the Patron head: NO Patron→Patron handoff record at this break");
  assert.deepEqual(a.sched.drainDialogueLines(), [], "...and no out/in exchange was voiced (the handoff law and the dialogue law share the break, not the human's sit)");

  // (b) ABSENT through the dwell: the claim releases, the Patron stays.
  const b = arbRig();
  b.sched.dispatch([], ATTRACT_DWELL_TICKS);
  b.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // roll 1 lands [patron]
  b.sched.claimWait("cabinet-B0"); // join at tick 601; player stays at ENTRY_SPAWN (absent)
  // Unbroken absence up to one dispatch short of the authored dwell.
  for (let t = ATTRACT_DWELL_TICKS + 2; t < ATTRACT_DWELL_TICKS + 1 + WAIT_LEAVE_DWELL_TICKS; t++) {
    b.sched.dispatch([], t);
  }
  assert.equal(b.b0().queue.length, 2, "one dispatch short of the dwell: the pair still stands");
  b.sched.dispatch([], ATTRACT_DWELL_TICKS + 1 + WAIT_LEAVE_DWELL_TICKS);
  assert.deepEqual(b.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }], "witness 14: the release FILTERS the visitor out and KEEPS the Patron member (void-all would drop a Patron whose arrival roll is already spent — the stream law above breaks with it)");
  assert.equal(b.sched.figureWaiting("cabinet-B0"), true, "the waiting Patron is untouched by a human walking out of the room");
  assert.equal(b.sched.figureActive("cabinet-B0"), true, "the incumbent still drives (the release is queue-only, never a handover)");
  assert.deepEqual(b.sched.drainHandoffs(), [], "no handoff happened anywhere in the release window");
});

// --- Story 3.17 (review pass 3, verification-gap 3): the fault void's Patron half.
// The 1.7 fault law (AC5) survives this story verbatim: containment voids the
// WHOLE queue — seeded Patron member included — because the MACHINE itself is
// unfit. That is deliberately asymmetric to the walk-away release (witness 14
// keeps Patrons because only the human left the room). The baseline fault pin
// (scheduler.test.ts:844) holds a visitor-only queue, so it cannot pin this
// half either way — this leg pins the decided posture.

test("3.17 fault containment voids the WHOLE queue — the waiting Patron included (the 1.7 AC5 law's Patron half, deliberately asymmetric to the walk-away release: a broken machine drops Patrons, a broken visit does not): fault lands mid-autoplay, the incumbent lifts off to attract, the queue is voided and figureWaiting falls (mutation: convert THIS void to the sibling keep-Patron filter and this pin reddens)", () => {
  let faulted = false;
  const r = arbRig(() => faulted);
  r.sched.dispatch([], ATTRACT_DWELL_TICKS); // run 1 launches (no fault yet); roll 0 misses
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // roll 1 lands [patron]
  assert.deepEqual(r.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }], "a seeded Patron stands waiting — the exact member shape the walk-away law KEEPS");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), true, "DW-68: the wait stance stands before the fault");
  assert.equal(r.b0().occupancy, "patron-autoplay", "the incumbent drives before the fault");
  faulted = true;
  r.sched.dispatch([], ATTRACT_DWELL_TICKS + 2); // the containment tick
  assert.equal(r.b0().occupancy, "attract", "1.7: the fault lifts the Patron off the machine this same tick");
  assert.deepEqual(r.b0().queue, [], "1.7: the queue is voided WITH the game — the waiting Patron goes too (the machine is broken; a Patron standing at a broken cabinet is the fiction this room does not stage — contrast witness 14's intact room)");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), false, "no wait stance at a fault-quarantined Cabinet");
  r.sched.dispatch([], ATTRACT_DWELL_TICKS + 3);
  assert.equal(r.b0().occupancy, "attract", "the launch gate holds while the fault stands (the 1.7 leg above survives alongside this half)");
  assert.equal(r.b0().queue.length, 0, "no arrival roll is spent while the fault stands");
});

// --- Story 3.17 (review pass 3, verification-gap 2): present-WITHOUT-claim.
// present() alone is not a seat claim: the 1.6 present-beats law fires ONLY
// for a QUEUED visitor member (the takeOver guard), so a human who stands at
// the Cabinet without ever pressing E must not deadlock the seeded stream —
// the handoff at the Patron head runs at their elbow. (Pass-2 legs kept the
// rigs far, or held a visitor member — this half was unwitnessed.)

test("3.17 a standing non-claiming Visitor never blocks the Patron→Patron handoff: present(st) with a Patron-only queue still runs the handover at the break (the present-beats law keys on the QUEUED visitor member, not on presence per se — the 1.6 seat law intact: nobody is seated)", () => {
  const r = arbRig();
  r.sched.dispatch([], ATTRACT_DWELL_TICKS);
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 1, "roundBreak")], ATTRACT_DWELL_TICKS + 1); // roll 1 lands [patron]
  const g = placementGeometry("B0");
  r.player.teleport({ x: g.front.x + g.facing.x * 0.5, z: g.front.z + g.facing.z * 0.5, yaw: 0, pitch: 0 }); // PRESENT — but never pressed E
  assert.deepEqual(r.b0().queue, [{ kind: "patron", tick: ATTRACT_DWELL_TICKS + 1 }], "the Patron head stands while the human merely stands");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), true, "the waiting Patron holds through the standing human (nothing released it — compare witness 14's release law)");
  r.sched.dispatch([breakRec(ATTRACT_DWELL_TICKS + 2, "roundBreak")], ATTRACT_DWELL_TICKS + 2);
  assert.deepEqual(
    r.sched.drainHandoffs(),
    [{ volumeId: "cabinet-B0", tick: ATTRACT_DWELL_TICKS + 2, claimTick: ATTRACT_DWELL_TICKS + 1 }],
    "the handoff fires at the human's elbow (mutation: gate the Patron-head branch on absence — `&& !present(st)` — and the Patron waits forever beside a watching human while the incumbent relaunches at every break, red here)",
  );
  assert.deepEqual(r.taken, [], "the seat stayed untouched — presence without a claim never sits (the both-members leg above pins the claimed case)");
  assert.deepEqual(r.b0().queue, [], "the handoff consumed the Patron head");
  assert.equal(r.sched.figureWaiting("cabinet-B0"), false, "no one waits after the handover");
  assert.equal(r.b0().occupancy, "patron-autoplay", "the new Patron drives on; the human keeps watching — busy-never-withholds, seat law intact");
});
