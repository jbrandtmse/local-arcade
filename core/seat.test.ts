// Story 1.5 pins for the seat service (kept honest through Story 1.6 —
// see "Shared surfaces" in the 1.6 spec), run through the REAL kernel
// loop, input service, player controller, cabinet runtime, registry
// entry, and wrapper (the I/O matrix's Rule-1 rows): the E-law cycle
// (open -> sit -> stand) on the scripted walk from ENTRY_SPAWN; the
// KeyA/KeyD speed law reaching the sim through the seat's slot mapping;
// seated look/walk zeroed while E still routes (targeting holds B0 from
// the play pose); the stand pose identity and the never-sat transcript
// identity; the seed roles (kernel seedFn reaches the wrapper play path;
// the attract seed is the registry entry's number); game over while
// seated flips the machine to attract in place and Enter restarts on a
// fresh seed; standing neutralizes the kernel TickInput's declared slots;
// past SEAT_EVENT_WINDOW the exposed record holds exactly the last 32,
// in order.
//
// Story 1.6 rig move (the sanctioned one): the rigs now wire a patrons
// system that drains the loop's queue ONCE per tick and forwards the
// records into seat.step(codes, records) — the seat's exclusive drain
// from 1.5 moved. These rigs carry the tracked NOT-BUSY wiring: the
// scheduler is created but tracks nothing (no busy placement is tracked
// here), so every 1.5 law keeps its meaning — direct sit on E #2 and the
// seat-side gameEnded flip. The real busy B0 (placement busy: true) and
// the scheduler-owned flip are pinned in patrons/scheduler.test.ts.
//
// Story 1.7 tier (the sanctioned rig extension, existing calls byte-
// identical): a rig may inject a faultedFor predicate; when given, the
// loop/seat face the GUARDED instance (core/containment.ts) so a fault
// injection runs through the real guard + supervisor chain. The pins this
// adds: E at a faulted cabinet is the plain 1.4 coin-door law (never a sit,
// never a wait), and a seated Visitor is released by the stand law the same
// tick the fault lands — pose, door, neutralized input; the guarded faulted
// instance's attract() is a safe no-op.
//
// Story 3.6 tier (DW-77, the sanctioned rig reuse): the shell-keyed pose
// law (playPoseForPlacement over both modelled shells) and the tick-driven
// play-view zoom on the same B0 rigs. The zoom follows the machine's
// mode, not its provenance — the ramp-out leg flips the instance to
// attract directly, since the drain-driven flip is pinned above.

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createKernelLoop, MS_PER_TICK, type EventRecord } from "./loop.ts";
import { createInputService, type InputService } from "./input/index.ts";
import { createPlayerController, EYE_HEIGHT, MOUSE_SENSITIVITY, type PlayerController } from "./player.ts";
import {
  createSeatService,
  PLAY_STANDOFF_M,
  PLAY_VIEW_DOMINANCE_FLOOR,
  PLAY_ZOOM_RAMP_TICKS,
  SEAT_EVENT_WINDOW,
  playFaceCornersInsideView,
  playPoseFor,
  playPoseForPlacement,
  playViewDominanceFraction,
  type BusyGate,
  type SeatKeyMap,
} from "./seat.ts";
import { FOV_DEFAULT } from "./settings.ts";
import { guardInstance, type GameGuard } from "./containment.ts";
import { createPatronScheduler } from "./patrons/scheduler.ts";
import { createFigurePresenter } from "./patrons/presenter.ts";
import { createGameInstance, type GameInstance, type TickInput } from "./contract/index.ts";
import { ENTRY_SPAWN, collisionVolumes } from "./room/collision-volumes.ts";
import { createCabinetRuntime, placementGeometry, SHELL, SITDOWN_SHELL, type CabinetPlacement, type CabinetRuntime } from "./room/cabinets.ts";
import { gameRegistry } from "../generated/game-registry.ts";

const MOON_KEYS: SeatKeyMap = {
  axes: { move: { minus: ["ArrowLeft", "KeyA"], plus: ["ArrowRight", "KeyD"] } },
  buttons: { start: ["Enter"], jump: ["KeyX", "KeyK"], fire: ["KeyZ", "KeyJ"] },
};

const EPS = 1e-9;

interface Visit {
  loop: ReturnType<typeof createKernelLoop>;
  player: PlayerController;
  input: InputService;
  seat: ReturnType<typeof createSeatService>;
  instance: GameInstance;
  cabinets: CabinetRuntime;
  /** The kernel-owned TickInput the loop hands the instance (the seat's
   * mapping target — exposed for the standing-neutralization pin). */
  tickInput: TickInput;
  clock: { ms: number };
  /** Present only on the 1.7 rigs (faultedFor injected): the guard the
   * loop/seat face — injectFault drives a real fault through the chain. */
  guard?: GameGuard;
  tick(): void;
  key(code: string, down: boolean): void;
}

// One full rig, wired exactly as core/main.ts wires it: the registry entry's
// sim half through the wrapper, a kernel-owned TickInput the seat writes,
// the player + seat systems on the loop, pointer-locked aim.
function rig(seedFn: () => number, faultedFor?: (gameId: string) => boolean): Visit {
  const cabinets = createCabinetRuntime();
  const player = createPlayerController(collisionVolumes, ENTRY_SPAWN);
  const clock = { ms: 0 };
  const loop = createKernelLoop({ now: () => clock.ms });
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  const raw = createGameInstance(entry.createSim, entry.seed ?? 0);
  // 1.7 tier: a rig that injects the containment predicate faces the
  // GUARDED instance (exactly what main.ts registers), so injectFault is a
  // real fault through guard + supervisor. Without the predicate the rig
  // wires the bare wrapper — every 1.5/1.6 pin below byte-unchanged.
  let guard: GameGuard | undefined;
  let instance = raw;
  if (faultedFor != null) {
    guard = guardInstance(raw, loop.supervisor, entry.id, { tickCount: () => loop.tickCount });
    instance = guard.instance;
  }
  const tickInput: TickInput = { controls: {} };
  loop.addInstance(entry.id, instance, tickInput);
  const input = createInputService({ requestPointerLock: () => {} });
  input.pointerLockChanged(true);
  // 1.6 rig wiring mirrors main.ts: presenter + scheduler beside the seat,
  // each side seeing only its injected slice (BusyGate closures resolve the
  // mutual reference at call time). The scheduler tracks NOTHING here —
  // this suite is the tracked-not-busy machine; busy B0 lives in
  // patrons/scheduler.test.ts.
  const presenter = createFigurePresenter();
  const busyGate: BusyGate = {
    busyFor: (volumeId) => scheduler.busyFor(volumeId),
    playingFor: (volumeId) => scheduler.playingFor(volumeId),
    claimWait: (volumeId) => scheduler.claimWait(volumeId),
  };
  const seat = createSeatService({ player, cabinets, busy: busyGate, faultedFor, seedFn });
  seat.track({
    volumeId: "cabinet-B0",
    gameId: entry.id,
    instance,
    input: tickInput,
    controls: entry.controls!,
    keys: MOON_KEYS,
  });
  player.registerInteractable("cabinet-B0", (id) => seat.handleInteract(id));
  const scheduler = createPatronScheduler({ seat, player, presenter });
  loop.addSystem("player", () => player.step(1, seat.playerView(input.takeView())));
  // Story 1.6 wiring (registration order = AD-23 phase order): the patrons
  // system drains ONCE per tick and forwards; the scheduler tracks nothing
  // in this suite (not-busy wiring), so dispatch is inert and every 1.5
  // law below keeps its meaning.
  let patronsRecords: EventRecord[] = [];
  loop.addSystem("patrons", () => {
    patronsRecords = loop.drainEvents();
    presenter.step(loop.tickCount);
    scheduler.dispatch(patronsRecords, loop.tickCount);
  });
  loop.addSystem("seat", () => seat.step(input.takeCodeView(), patronsRecords));
  return {
    loop,
    player,
    input,
    seat,
    instance,
    cabinets,
    tickInput,
    clock,
    guard,
    tick() {
      // A hair above the tick length: the accumulator residual never crosses
      // a second tick inside these run lengths (max ~2160 steps -> +0.36 ms),
      // and it never underruns one either (the 0.1% margin swamps FP drift)
      // -> exactly one global tick per scripted step.
      clock.ms += MS_PER_TICK * 1.0001;
      assert.equal(loop.step(), 1, "exactly one global tick per frame at the tick rate");
    },
    key(code, down) {
      input.key(code, down);
    },
  };
}

// Walk the visitor into center-of-view of B0 (the real resolver, real
// targeting), then settle 30 idle ticks so the bob eases out (Design Notes:
// the pose-identity law binds on a settled pose). Returns the visit rig.
function walkToB0(seedFn: () => number = () => 4242, faultedFor?: (gameId: string) => boolean): Visit {
  const v = rig(seedFn, faultedFor);
  const g = placementGeometry("B0");
  const want = Math.atan2(-(g.center.x - ENTRY_SPAWN.x), -(g.center.z - ENTRY_SPAWN.z));
  v.input.mouseMove((ENTRY_SPAWN.yaw - want) / MOUSE_SENSITIVITY, 0);
  v.tick();
  v.key("KeyW", true);
  let guard = 0;
  while (v.player.state.targetId === null && guard < 6000) {
    v.tick();
    guard += 1;
  }
  v.key("KeyW", false);
  assert.ok(v.player.state.targetId === "cabinet-B0", `walk reached B0 (target=${v.player.state.targetId})`);
  for (let i = 0; i < 30; i++) v.tick(); // settle
  return v;
}

function poseOf(p: PlayerController): { x: number; z: number; yaw: number; pitch: number } {
  const s = p.state;
  return { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch };
}

test("the registry entry carries the authored attract seed and the declared control vocab (AC5)", () => {
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  assert.equal(typeof entry.seed, "number", "the entry authors a fixed attract seed (Design Notes: authored number)");
  assert.ok(entry.seed! >= 0 && Number.isInteger(entry.seed!), "the seed is a non-negative integer");
  assert.deepEqual(entry.controls, { vocab: 1, axes: ["move"], buttons: ["start", "jump", "fire"], aim: [] });
  // Source pin (Story 3.3 re-anchor): the seed (and the vocab) come from the
  // AUTHORED games/moon-patrol/manifest.json — the generator's only input
  // for them (AD-9 sole-seed-source; the registry-list is gone) — and
  // generated/ is derived, so an equal-looking pair of hand-moved numbers
  // cannot hide here.
  const authored = JSON.parse(
    readFileSync(path.resolve(import.meta.dirname, "..", "games", "moon-patrol", "manifest.json"), "utf8"),
  ) as { id: string; seed: number; controls: unknown };
  assert.equal(authored.id, "moon-patrol", "the Manifest names its own game (AD-9/AD-12 id law) (mutation: rewrite the Manifest's id and the entry↔manifest identity breaks right here, while the equal-looking numbers stay equal — red here)");
  assert.equal(entry.seed, authored.seed, "the attract seed IS the Manifest's number (mutation: hand-move the number in the generated module — the regeneration drift gate reddens on the same edit, and this source pin names the Manifest as the only seed source, AD-9 — red here)");
  assert.deepEqual(entry.controls, authored.controls, "the control vocab IS the Manifest's controls block (mutation: emit a fixed controls block from the generator template instead of the winner Manifest's, and this equality breaks while the entry-vs-hardcoded sibling pin stays green — red here)");
});

test("wrong dt and bad input grammar die at the wrapper for this sim too (AC2)", () => {
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  const instance = createGameInstance(entry.createSim, entry.seed ?? 0);
  assert.throws(() => instance.tick(1 / 30, { controls: {} }), /1\/60/);
  assert.throws(
    () => instance.tick(1 / 60, { controls: {}, extra: 1 } as unknown as TickInput),
    /exactly one field/,
  );
});

test("AC4 E-law cycle on the real rig: open, sit (play mode, play pose, targeting held), speed keys reach the sim, seated look/walk are dead, stand restores the exact pose + closed door + attract; post-stand transcript equals the never-sat run (I/O matrix Rule-1 seat rows)", () => {
  const v = walkToB0();

  // stand-and-target snapshot: the pre-sit pose, settled.
  const preSit = v.player.snapshot();
  assert.equal(preSit.bobAmp, 0, "the settle wait zeroed the bob (pose identity binds on a settled pose)");

  // E #1: opens the coin door, same tick (1.4 law intact).
  v.key("KeyE", true);
  v.tick();
  v.key("KeyE", false);
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], true, "first E opens");

  // E #2: sits. Wrapper holds play; visitor teleported to the authored
  // play pose; targeting still resolves B0 from the chair.
  v.key("KeyE", true);
  v.tick();
  v.key("KeyE", false);
  assert.equal(v.instance.mode(), "play", "second E sits: the kernel handed the stub seed to play");
  const playPose = poseOf(v.player);
  const authored = playPoseFor("cabinet-B0");
  assert.deepEqual(playPose, authored, "the visitor stands on the seat service's play pose");
  assert.ok(Math.abs(authored.x - -4.2) < 1e-6 && Math.abs(authored.z - -4.75) < 1e-6, "B0 play pose: 0.80m in front of the front plane");
  assert.equal(authored.yaw, 0, "B0 faces +Z -> yaw 0 looks back at the screen");
  assert.ok(
    Math.abs(authored.pitch - Math.atan2(SHELL.screen.centerY - EYE_HEIGHT, PLAY_STANDOFF_M)) < EPS,
    "pitch reads down at the screen-face centre from the eye line",
  );
  assert.equal(v.player.state.targetId, "cabinet-B0", "E still routes from the chair (targeting holds)");

  // speed law through the seat mapping: KeyD winds the buggy up to fast,
  // KeyA drops it back to slow (the vendored buggy never reverses - the
  // legend says "NEVER STOPS"; "moves left" reads as dropping speed and
  // falling behind the twin that kept KeyD held - Design Notes).
  v.key("KeyD", true);
  for (let i = 0; i < 60; i++) v.tick();
  const fastSnap = v.instance.snapshot() as { world: { buggy: { speed: number; x: number } } };
  assert.ok(Math.abs(fastSnap.world.buggy.speed - 190) < 1e-6, "KeyD held reaches the declared 'move' axis: fast 190");
  v.key("KeyD", false);
  v.key("KeyA", true);
  const xAtSwitch = fastSnap.world.buggy.x;
  for (let i = 0; i < 30; i++) v.tick();
  const slowSnap = v.instance.snapshot() as { world: { buggy: { speed: number; x: number } } };
  assert.ok(Math.abs(slowSnap.world.buggy.speed - 100) < 1e-6, "KeyA reaches the sim: speed drops back to slow 100");
  // the free-run twin covers (190+100)/2 * 0.5 s = 72.5 px in the window;
  // the KeyA run decelerates immediately, so it lands short of that mark.
  assert.ok(slowSnap.world.buggy.x < xAtSwitch + 72.5, "the KeyA window left the buggy behind the no-KeyA free run (the seat's mapping moves it left)");
  v.key("KeyA", false);
  v.key("KeyD", false);

  // seated law: look and walk are dead while seated.
  const beforeFrozen = v.player.snapshot();
  v.input.mouseMove(400, -300);
  v.key("KeyW", true);
  for (let i = 0; i < 20; i++) v.tick();
  v.key("KeyW", false);
  assert.deepEqual(v.player.snapshot(), beforeFrozen, "seated: mouse-look and walking change nothing");

  // E #3: stands. Pose fields back exactly, door closed, attract in place;
  // the visitor keeps the chair (no auto-eject).
  v.key("KeyE", true);
  v.tick();
  v.key("KeyE", false);
  assert.deepEqual(v.player.snapshot(), preSit, "standing restores the pre-sit player snapshot exactly");
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], false, "standing closes the coin door");
  assert.equal(v.instance.mode(), "attract", "the machine returns to attract in place");

  // post-stand transcript: identical to a run that never sat, from the same
  // settled state, through the same device inputs (the 60-tick strafe).
  const afterStand: unknown[] = [];
  v.key("KeyD", true);
  for (let i = 0; i < 60; i++) {
    v.tick();
    afterStand.push(v.player.snapshot());
  }
  v.key("KeyD", false);

  const v2 = walkToB0();
  const idleTicks =
    1 + // E open
    1 + // E sit
    60 + // KeyD speed window
    30 + // KeyA speed window
    20; // seated frozen-look window
  for (let i = 0; i < idleTicks; i++) v2.tick();
  const neverSat: unknown[] = [];
  v2.key("KeyD", true);
  for (let i = 0; i < 60; i++) {
    v2.tick();
    neverSat.push(v2.player.snapshot());
  }
  v2.key("KeyD", false);
  assert.deepEqual(afterStand, neverSat, "post-stand the player replays bit-identically to the never-sat run");
});

test("the seat consumes the patrons system's forwarded drain: the record keeps the canonical pair order (scoreSubmitted before gameEnded) (AC5)", async () => {
  // seed 8 full throttle dies inside the cap (the index.test gameover run);
  // stub seed 8 sits, KeyD full throttle, watch the machine flip to attract
  // in place, the visitor stays seated, and Enter restarts on a NEW seed.
  const stubs = [8, 5150];
  let stubCalls = 0;
  const v = walkToB0(() => stubs[stubCalls++]);
  // The executed sink leg (main.ts routes every drained record through
  // setEventSink to the presentation half): install a recorder BEFORE the
  // run so the death's event pair must pass through the sink path too.
  const sunk: { gameId: string; type: string; payload: unknown }[] = [];
  v.seat.setEventSink((rec) => sunk.push({ gameId: rec.gameId, type: rec.event.type, payload: rec.event.payload }));
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit on stub 8
  assert.equal(stubCalls, 1, "sitting consumed exactly one kernel seed");
  v.key("KeyD", true);
  let deathTick = -1;
  for (let i = 0; i < 4000 && deathTick < 0; i++) {
    v.tick();
    if (v.instance.mode() === "attract") deathTick = v.loop.tickCount;
  }
  assert.ok(deathTick > 0, "the run reaches game over inside the cap");
  assert.equal(v.instance.mode(), "attract", "the seat flipped the machine to attract on the drain");
  assert.ok(v.seat.state().seated, "game over does not eject the visitor (no auto-eject, Design Notes)");
  assert.deepEqual(poseOf(v.player), playPoseFor("cabinet-B0"), "the visitor is still in the chair");
  const drained = v.seat.state().events;
  const endIdx = drained.findIndex((r) => r.event.type === "gameEnded");
  assert.ok(endIdx >= 1, "the drained window carries the game over");
  assert.equal(drained[endIdx - 1]!.event.type, "scoreSubmitted", "scoreSubmitted drains directly before gameEnded");
  assert.deepEqual(drained[endIdx]!.event.payload, drained[endIdx - 1]!.event.payload, "both carry the same score");
  // Executed sink leg (the main.ts sink wiring, not just its source pin):
  // the same pair passed through setEventSink, in order, each record
  // carrying the game id the sink routes by.
  const sunkEnd = sunk.findIndex((r) => r.type === "gameEnded");
  assert.ok(sunkEnd >= 1, "the event sink saw the game over too");
  assert.equal(sunk[sunkEnd - 1]!.type, "scoreSubmitted", "the sink path keeps scoreSubmitted directly before gameEnded");
  assert.deepEqual(sunk[sunkEnd - 1]!.payload, drained[endIdx - 1]!.event.payload, "the sunk record carries the same score payload");
  for (const r of sunk) assert.equal(r.gameId, "moon-patrol", "every sunk record carries its game id (the sink routes by it)");
  // The in-place attract flip stays ALIVE: the state hash keeps advancing
  // after the flip (a mode flip that froze the sim state would pass the
  // mode()==="attract" pin but die here).
  const hashAfterFlip = v.instance.stateHash();
  v.tick();
  v.tick();
  assert.notEqual(v.instance.stateHash(), hashAfterFlip, "attract keeps ticking after the in-place flip (hash advances)");
  // Enter restarts on the NEXT stub seed; fresh play, still seated.
  v.key("KeyD", false);
  v.key("Enter", true);
  v.tick();
  v.key("Enter", false);
  assert.equal(stubCalls, 2, "the Enter edge pulled a fresh kernel seed");
  assert.equal(v.instance.mode(), "play", "Enter at attract restarts the seated visitor");
  // the restarted world differs from the dead run's corpse: the seed handed
  // over actually rebuilt it (fresh spawn x, no gameover mode).
  const fresh = v.instance.snapshot() as { mode: string; world: { mode: string; buggy: { x: number } } };
  assert.equal(fresh.mode, "play", "the instance holds play again");
  assert.notEqual(fresh.world.mode, "gameover", "the vendored world rebuilt under the new seed");
  assert.equal(fresh.world.buggy.x, 40, "the fresh world starts at the authored spawn x");
});

test("the seed roles: the seedFn value reaches play untouched (transcript identity vs direct play(stubSeed)); two stubs diverge, one stub replays bit-identical", () => {
  const sitRun = (seed: number) => {
    const v = walkToB0(() => seed);
    v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
    v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit
    v.key("KeyD", true);
    for (let i = 0; i < 40; i++) v.tick();
    v.key("KeyD", false);
    return v.instance.snapshot();
  };
  const a = sitRun(777);
  const b = sitRun(777);
  const c = sitRun(778);
  assert.deepEqual(b, a, "same stub seed -> bit-identical play transcripts");
  assert.notDeepEqual(c, a, "different stub seeds diverge - the seed reached the world generator (terrain/enemies differ; buggy kinematics alone stay seed-identical at 40 ticks)");

  // direct control: play(stubSeed) + wrapper ticks replaying the exact
  // mapped-input sequence the seat wrote (first play tick still carries the
  // zero mapping from the sit tick, then KeyD held - 40 play ticks total,
  // exactly like the sit run's ticks S+1..S+40).
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  const twin = createGameInstance(entry.createSim, entry.seed ?? 0);
  twin.play(777);
  twin.tick(1 / 60, { controls: { axes: { move: 0 }, buttons: { start: { down: false, pressed: false }, jump: { down: false, pressed: false }, fire: { down: false, pressed: false } } } });
  for (let i = 0; i < 39; i++) {
    twin.tick(1 / 60, { controls: { axes: { move: 1 }, buttons: { start: { down: false, pressed: false }, jump: { down: false, pressed: false }, fire: { down: false, pressed: false } } } });
  }
  assert.deepEqual(twin.snapshot(), a, "the seat-sit transcript equals direct play(777) + the same mapped inputs");
});

test("attract lives on the real loop: 3x720 ticks advance the state hash every block, and the attract state carries the registry entry's seed (AC3/AC5)", () => {
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  let ms = 0;
  const loop = createKernelLoop({ now: () => ms });
  const instance = createGameInstance(entry.createSim, entry.seed ?? 0);
  loop.addInstance(entry.id, instance);
  const hashes: string[] = [];
  for (let block = 0; block < 3; block++) {
    for (let i = 0; i < 720; i++) {
      ms += MS_PER_TICK;
      loop.step();
    }
    loop.drainEvents(); // keep the queue from growing; the seat-less rig drains here
    hashes.push(instance.stateHash());
  }
  assert.notEqual(hashes[0], hashes[1], "720 attract ticks moved the state hash (liveness through the real loop)");
  assert.notEqual(hashes[1], hashes[2], "and the next 720 moved it again");
  assert.notEqual(hashes[0], hashes[2], "pairwise: no two block snapshots coincide (rules out an oscillating two-state attract)");
  assert.equal(loop.tickCount, 2160, "the loop ran every scripted tick");

  // seed role at attract: the entry's number seeds the instance rng and the
  // snapshot cursor carries it - a twin with the entry's seed replays to the
  // identical snapshot, and a different number is a different state.
  const stepTwin = (g: GameInstance) => {
    for (let i = 0; i < 2160; i++) g.tick(1 / 60, { controls: {} });
    return g.snapshot();
  };
  const twin = stepTwin(createGameInstance(entry.createSim, entry.seed ?? 0));
  assert.deepEqual(twin, instance.snapshot(), "same entry seed -> identical attract snapshots (loop path == wrapper path)");
  const other = stepTwin(createGameInstance(entry.createSim, (entry.seed ?? 0) + 1));
  assert.notDeepEqual(other, instance.snapshot(), "the attract seed IS the registry entry's number (the kernelRng cursor carries it)");
});

test("standing neutralizes the kernel TickInput: the last seated mapping never outlives the chair (AC4 E-law state restore)", () => {
  const v = walkToB0();
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit
  const buttonIdle = {
    start: { down: false, pressed: false },
    jump: { down: false, pressed: false },
    fire: { down: false, pressed: false },
  };
  v.key("KeyD", true);
  for (let i = 0; i < 5; i++) v.tick();
  assert.deepEqual(
    v.tickInput.controls,
    { axes: { move: 1 }, buttons: buttonIdle },
    "the seated mapping is live on the kernel input object the loop hands the sim",
  );
  v.key("KeyD", false);
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // stand
  const neutral = { axes: { move: 0 }, buttons: buttonIdle };
  assert.deepEqual(v.tickInput.controls, neutral, "standing zeroes every declared slot on the kernel input object");
  for (let i = 0; i < 10; i++) v.tick();
  assert.deepEqual(v.tickInput.controls, neutral, "standing attract ticks never write input back from the empty chair");
});

test("the seat's debug event record caps at SEAT_EVENT_WINDOW: past that many drains it holds exactly the last 32, in drain order (AC5 record bound)", () => {
  const v = walkToB0(() => 8);
  const all: EventRecord[] = [];
  v.seat.setEventSink((rec) => all.push(rec));
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit on seed 8
  v.key("KeyD", true);
  v.key("KeyZ", true); // held fire: ~1 volley / 0.55s + tank volleys drain 'fire' records past the window
  for (let i = 0; i < 2500 && all.length < SEAT_EVENT_WINDOW + 1; i++) v.tick();
  v.key("KeyD", false);
  v.key("KeyZ", false);
  assert.ok(all.length > SEAT_EVENT_WINDOW, `the run drains more records than the window (${all.length})`);
  const shown = v.seat.state().events;
  assert.equal(shown.length, SEAT_EVENT_WINDOW, "the record is exactly the cap once the run exceeds it (the shift branch is exercised)");
  assert.deepEqual(shown, all.slice(-SEAT_EVENT_WINDOW), "the window holds the LAST 32 drained records, in drain order");
});

// --- Story 1.7: the seat-side containment laws (AC5) ----------------------

test("1.7 faulted Cabinet: E falls back to the plain 1.4 coin-door law — every press toggles, never a sit, never a wait, the pose is never touched (AC5)", () => {
  const v = walkToB0(() => 4242, () => true);
  const preSit = v.player.snapshot();
  // E #1 opens the door (the 1.4 law is intact on a faulted Cabinet too).
  v.key("KeyE", true); v.tick(); v.key("KeyE", false);
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], true, "the first E opens the coin door");
  // E #2 at a healthy cabinet would sit — here it CLOSES instead.
  v.key("KeyE", true); v.tick(); v.key("KeyE", false);
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], false, "the second E closes — never a sit");
  assert.equal(v.seat.state().seated, false, "the Visitor never sits at a faulted Cabinet");
  assert.equal(v.instance.mode(), "attract", "no kernel seed is consumed at a faulted Cabinet");
  // E #3: the fallback E-law is the plain toggle, not a one-shot.
  v.key("KeyE", true); v.tick(); v.key("KeyE", false);
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], true, "the third E opens again (the toggle keeps toggling)");
  assert.deepEqual(v.player.snapshot(), preSit, "the Visitor's pose is never touched at a faulted Cabinet");
  // The predicate alone does not freeze the room — a QUARANTINE is the
  // guard's job (pinned in containment.test.ts), the seat law only reroutes E.
  const hash = v.instance.stateHash();
  for (let i = 0; i < 20; i++) v.tick();
  assert.notEqual(v.instance.stateHash(), hash, "attract keeps advancing behind the faultedFor predicate");
});

test("1.7 the fault lands mid-seat: the Visitor is released by the stand law in the SAME tick's routing phase (saved pose, closed door, neutralized kernel input), the guarded faulted instance's attract() is a safe no-op, and E after the release only toggles the coin door (AC5, Design Notes 3)", () => {
  let broken = false;
  const v = walkToB0(() => 4242, (gameId) => broken && gameId === "moon-patrol");
  const preSit = v.player.snapshot();
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit (healthy)
  assert.equal(v.instance.mode(), "play", "sits normally while healthy (through the guard: play is wrapped too)");
  assert.ok(v.seat.state().seated, "the chair is taken before the fault");
  v.key("KeyD", true);
  v.tick();
  const idleButtons = {
    start: { down: false, pressed: false },
    jump: { down: false, pressed: false },
    fire: { down: false, pressed: false },
  };
  assert.deepEqual(
    v.tickInput.controls,
    { axes: { move: 1 }, buttons: idleButtons },
    "the seated mapping is live on the kernel input before the fault",
  );
  // The fault lands through the REAL chain: guard.injectFault records one
  // supervisor fault and quarantines; `broken` mirrors the guard's state,
  // exactly as containment.faultedFor reads the guard in main.ts.
  v.guard!.injectFault("mid-seat boom");
  broken = true;
  v.tick(); // systems run after the instance phase — the seat's release leg lands THIS tick
  assert.equal(v.seat.state().seated, false, "the fault is that machine's last break: released without an E press");
  assert.deepEqual(v.player.snapshot(), preSit, "the stand law restored the saved standing pose exactly");
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], false, "the stand law closed the coin door");
  assert.deepEqual(
    v.tickInput.controls,
    { axes: { move: 0 }, buttons: idleButtons },
    "the kernel input is neutralized — the 1.5 stand law skips nothing on a fault release",
  );
  assert.equal(
    v.instance.mode(),
    "play",
    "the guarded faulted attract() is a SAFE NO-OP: the quarantined machine never relaunches — the fallback face carries the fiction (AD-24)",
  );
  // E after the release follows the faulted law: plain coin-door toggle.
  v.key("KeyE", true); v.tick(); v.key("KeyE", false);
  assert.equal(v.cabinets.coinDoors["cabinet-B0"], true, "E opens the door again (the fallback law)");
  assert.equal(v.seat.state().seated, false, "E never re-sits while the fault stands");
  assert.equal(v.loop.supervisor.faults.length, 1, "exactly one fault record for one injection");
  assert.equal(v.loop.supervisor.faults[0]?.errorId, "moon-patrol.inject#1", "attributable under hook 'inject' (AD-26 shape)");
});

// --- Story 3.6: the shell-keyed pose law and the play-view zoom (DW-77) ---

const fakeSu = { slotId: "B0", cabinetType: "stand-up" } as CabinetPlacement;
const fakeSd = { slotId: "B1", cabinetType: "sit-down" } as CabinetPlacement;

test("playPoseForPlacement keys the pose to the shell (Story 3.6): the stand-up fake deep-equals playPoseFor('cabinet-B0') — the census path and the placement path are one law — and the sit-down fake poses at ITS shell's standoff 0.25 / eye 1.6 (DW-96) / pitch DOWN from that eye to the shell's 1.04 screen centre off B1's front plane; an unmodelled cabinetType dies with a throw naming it (mutation: drop \"sit-down\" from SHELL_BY_TYPE — shellForType throws and this leg plus every sit-down consumer reddens; nudge SITDOWN frontOffset 0.05 -> 0.30 — B1's front plane and the pose x/z shift together, red on the geometry cross-check)", () => {
  assert.deepEqual(playPoseForPlacement(fakeSu), playPoseFor("cabinet-B0"), "placement path == census path for stand-up, byte-for-byte (mutation: make the stand-up path read a different constant than the map — the 1.5 pose pins above and this equality part company)");
  const g = placementGeometry("B1", "sit-down");
  const pose = playPoseForPlacement(fakeSd);
  const s = SITDOWN_SHELL;
  assert.ok(
    Math.abs(pose.x - (g.front.x + g.facing.x * s.play.standoff)) < EPS && Math.abs(pose.z - (g.front.z + g.facing.z * s.play.standoff)) < EPS,
    "sit-down chair: 0.25 m off B1's front plane — the SITDOWN standoff, not the stand-up 0.8",
  );
  assert.equal(pose.yaw, Math.atan2(g.facing.x, g.facing.z), "the same facing->yaw law serves both shells");
  assert.ok(
    Math.abs(pose.pitch - Math.atan2(s.screen.centerY - s.play.eyeHeight, s.play.standoff)) < EPS,
    "pitch reads DOWN from the DW-96 SITDOWN eye (1.6, the room's standing eye — the face centre sits BELOW it) to the shell's 1.04 m screen centre (this leg is deliberately symbolic: it stays green under any eye row — the DW-96 continuity pin below is what reddens a revert of core/tuning.ts SITDOWN_PLAY_EYE_HEIGHT_M to the pre-3.7 1.2)",
  );
  assert.throws(
    () => playPoseForPlacement({ slotId: "B0", cabinetType: "pinball" } as CabinetPlacement),
    /pinball/,
    "the throw names the unmodelled type (mutation: let an unknown type fall through to the stand-up shell — no throw here, red)",
  );
});

test("play-view zoom is tick state, never FOV (DW-77): the sit tick starts the PLAY_ZOOM_RAMP_TICKS ramp at once, the view pose lerps linearly from the sit standoff to the shell's closeStandoff with pitch re-aimed and y at the EYE_HEIGHT mirror, caps EXACTLY at the close pose without overshoot, ramps back out one tick at a time when the machine leaves play, re-enters the ramp on an Enter-restart (mode read after the restart), and leaves with the chair; playViewPose() is a pure read and the player teleport never moves (mutation: PLAY_ZOOM_RAMP_TICKS = 0 — zoomTicks never advances under the cap test, the 'exactly the close pose after 120 play ticks' leg reddens, and the main-boot-qa pump witness reddens with it)", () => {
  const v = walkToB0();
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit — the seat system steps in the SAME tick: zoomTicks = 1
  const g = placementGeometry("B0");
  const viewAt = (k: number) => {
    const frac = k / PLAY_ZOOM_RAMP_TICKS;
    const standoff = SHELL.play.standoff + (SHELL.play.closeStandoff - SHELL.play.standoff) * frac;
    return {
      x: g.front.x + g.facing.x * standoff,
      y: SHELL.play.eyeHeight,
      z: g.front.z + g.facing.z * standoff,
      yaw: Math.atan2(g.facing.x, g.facing.z),
      pitch: Math.atan2(SHELL.screen.centerY - SHELL.play.eyeHeight, standoff),
    };
  };
  const near = (msg: string) => {
    const a = v.seat.playViewPose();
    assert.ok(a !== null, `${msg}: the zoom is engaged`);
    const b = viewAt(msgK);
    for (const k of ["x", "y", "z", "yaw", "pitch"] as const) {
      assert.ok(Math.abs(a![k] - b[k]) < EPS, `${msg}: ${k} on the tick-ramped pose`);
    }
  };
  let msgK = 1;
  assert.ok(v.seat.playViewPose() !== null, "the ramp is live on the sit tick itself (systems run player -> patrons -> seat in one tick)");
  near("sit tick");
  assert.ok(Math.abs(v.player.state.z - playPoseFor("cabinet-B0").z) < EPS, "the CHAIR stays on the sit pose — the zoom is camera-view state, the teleport never moved (the entry-dolly precedent)");
  const read = v.seat.playViewPose();
  assert.ok(read !== null);
  for (let i = 0; i < 5; i++) assert.deepEqual(v.seat.playViewPose(), read, "playViewPose is a READ: five reads never advance the ramp (frame() renders tick state; step() owns the clock)");
  for (let i = 0; i < PLAY_ZOOM_RAMP_TICKS - 1; i++) v.tick();
  msgK = PLAY_ZOOM_RAMP_TICKS;
  near("ramp cap");
  assert.ok(
    Math.abs(v.seat.playViewPose()!.x - (g.front.x + g.facing.x * SHELL.play.closeStandoff)) < EPS,
    "the capped view stands exactly at the shell's closeStandoff — the pinned close pose is reachable by tick arithmetic alone",
  );
  const capped = v.seat.playViewPose();
  assert.ok(capped !== null);
  for (let i = 0; i < 60; i++) v.tick();
  assert.deepEqual(v.seat.playViewPose(), capped, "the cap holds: play ticks past the ramp never overshoot the close pose");
  // out of play — the zoom reads the machine's mode; the drain-driven flip is pinned above, the mode here flips directly.
  v.instance.attract();
  v.tick();
  msgK = PLAY_ZOOM_RAMP_TICKS - 1;
  near("one tick out of play");
  for (let i = 0; i < PLAY_ZOOM_RAMP_TICKS - 61; i++) v.tick();
  msgK = 60;
  near("mid ramp-out");
  // Enter at attract restarts play — the mode is read AFTER the restart, so the SAME tick steps back IN.
  v.key("Enter", true); v.tick(); v.key("Enter", false);
  assert.equal(v.instance.mode(), "play", "the Enter edge restarted the seated machine");
  msgK = 61;
  near("Enter-restart re-entry");
  // stand: the zoom is chair state — it leaves with the chair, door and pose law intact.
  v.key("KeyE", true); v.tick(); v.key("KeyE", false);
  assert.equal(v.seat.playViewPose(), null, "standing drops the zoom with the chair — no stale close pose behind a standing Visitor");
  // fresh chair: open, sit again — the ramp restarts from the sit pose, not from the old 60.
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // open
  v.key("KeyE", true); v.tick(); v.key("KeyE", false); // sit
  assert.equal(v.instance.mode(), "play", "the second sit pulls play again");
  msgK = 1;
  near("fresh chair");
});

test("the pinned poses' screen dominance is computed, never rendered (DW-77 fit law, re-anchored by DW-96): the floor is the named 0.6; stand-up sits at 0.56 UNDER it (the DW-77 problem the zoom exists to fix) and reaches 0.79 at its close pose; sit-down at the DW-96 1.6 m play eye clears the floor at BOTH poses — 0.77 at rest, 0.81 at close — the 0.52 m face now FITS the frame (the projected-corner leg below), it no longer overflows it; the fraction is monotone as the standoff shrinks; and the seat.ts comment cites THESE numbers (mutation: widen PLAY_VIEW_DOMINANCE_FLOOR to 0.9 — the stand-up close pose 0.79 fails the floor; key the fraction on a fixed shell instead of shellForType(placement.cabinetType) — the sit-down legs fall onto stand-up numbers; shrink the SITDOWN screen face back to the 0.36 m draft — 0.77/0.81 collapse to 0.54/0.58, the rest-pose floor leg reddens, and the scene build would meanwhile die on drawScreen's attract-above-NEXT law)", () => {
  assert.equal(PLAY_VIEW_DOMINANCE_FLOOR, 0.6);
  assert.equal(FOV_DEFAULT, 60, "the shipped vertical FOV the fit law divides by is settings' own default (applyRows owns the camera FOV; this law reads the same number, never writes it)");
  const frac = (pl: CabinetPlacement, standoff: number) => playViewDominanceFraction(pl, standoff, FOV_DEFAULT);
  const suSit = frac(fakeSu, SHELL.play.standoff);
  const suClose = frac(fakeSu, SHELL.play.closeStandoff);
  const sdSit = frac(fakeSd, SITDOWN_SHELL.play.standoff);
  const sdClose = frac(fakeSd, SITDOWN_SHELL.play.closeStandoff);
  assert.ok(suSit < PLAY_VIEW_DOMINANCE_FLOOR, `stand-up's SIT pose sits under the floor — the DW-77 problem itself (${suSit.toFixed(3)})`);
  assert.ok(suClose > PLAY_VIEW_DOMINANCE_FLOOR, `the pinned stand-up close pose clears the floor (${suClose.toFixed(3)} >= 0.6) — mutation M3: raise the floor to 0.9 and THIS leg reddens`);
  assert.ok(sdSit > PLAY_VIEW_DOMINANCE_FLOOR, `the sit-down REST pose clears the floor on its own — DW-96's 1.6 m eye carries the face dominance from the bench (${sdSit.toFixed(3)})`);
  assert.ok(sdSit <= 1 && sdClose <= 1, `the face stays INSIDE the vertical FOV at both sit-down poses (${sdSit.toFixed(3)}, ${sdClose.toFixed(3)} <= 1) — the overflow posture belonged to the pre-3.7 1.2 m eye; what keeps it inside is the projected-corner law below, not this proxy`);
  assert.ok(sdClose > sdSit, "the sit-down close pose dominates further still (monotone as the standoff shrinks)");
  assert.ok(
    Math.abs(suSit - 0.56) < 0.01 && Math.abs(suClose - 0.79) < 0.01 && Math.abs(sdSit - 0.77) < 0.01 && Math.abs(sdClose - 0.81) < 0.01,
    "the seat.ts dominance comment cites these four — a shell-dim or eye-row edit moves the math and reddens here instead of leaving the prose stale",
  );
});

test("DW-96/97 (Story 3.7): the sit-down play eye IS the room's standing EYE_HEIGHT — the fully-ramped zoom pose and the un-zoomed first-person branch share it, so no eye-snap lands at the ramp endpoint — and the projected-corner fit law witnesses the whole attract face inside the frame at the REST pose: four corners, depth + both tangent half-planes, pitch aimed at the face centre like playViewPose aims it (mutation: revert core/tuning.ts SITDOWN_PLAY_EYE_HEIGHT_M to the pre-3.7 1.2 — the eye literal below reddens (the 82-deg face at a 1.2 eye overflows a 60-deg frame: DW-96's reason), and the audit's rendered rest-frame leg reddens with it; delete the u half-plane check in playFaceCornersInsideView — the portrait leg below goes green, red; delete the v check — a 30-deg-tall frame would pass, red)", () => {
  assert.equal(SITDOWN_SHELL.play.eyeHeight, EYE_HEIGHT, "DW-96: the sit-down play eye is the room's standing eye (1.6), not the old 1.2 bench guess — the zoom endpoint y equals the normal branch's EYE_HEIGHT camera height, and the shell-keyed zoom test's capped-eye leg rides the same row");
  // The rest-pose fit at the shipped FOV and a landscape viewport.
  assert.ok(playFaceCornersInsideView(fakeSd, FOV_DEFAULT, 16 / 9), "the whole 0.44 x 0.52 attract face projects inside the 60-deg frame at the 0.25 m rest standoff (the face spans ~46 deg vertically — inside, with the corners' horizontal spread cleared by the 16:9 aspect)");
  assert.ok(playFaceCornersInsideView(fakeSd, FOV_DEFAULT, 4 / 3), "a 4:3 landscape frame still fits (the fit law is aspect-honest, not a 16:9 artifact)");
  assert.ok(!playFaceCornersInsideView(fakeSd, FOV_DEFAULT, 0.5), "a 0.5 portrait frame FAILS the fit (the face is 40.6 deg wide against a 30-deg horizontal FOV) — the horizontal half-plane leg genuinely bites (mutation: drop the u check — this leg reddens)");
  assert.ok(!playFaceCornersInsideView(fakeSd, 30, 16 / 9), "a 30-deg frame would cut the face's top and bottom corners (the v half-plane leg bites too; the shipped FOV_MIN is 60, so this is law-shape, not a shipped setting)");
  // Stand-up rest pose: its DW-77 problem is a SMALL face, never an
  // off-frame one — the law's stand-up legs stay green (the fit function
  // witnesses the shell's rest pose; the zoom's close-pose fit rides the
  // monotone dominance numbers above).
  assert.ok(playFaceCornersInsideView(fakeSu, FOV_DEFAULT, 16 / 9) && playFaceCornersInsideView(fakeSu, FOV_DEFAULT, 4 / 3), "the stand-up rest pose keeps the face in frame at both landscape aspects");
  // The arithmetic DW-96's eye row answers: at the pre-3.7 1.2 m eye the
  // same face at the same rest standoff spans atan2 math straight past the
  // frame — this pin is why the row reads 1.6 and not 1.2.
  const oldEyeSpanDeg = (2 * Math.atan2(SITDOWN_SHELL.screen.height / 2, Math.sqrt(SITDOWN_SHELL.play.standoff ** 2 + (SITDOWN_SHELL.screen.centerY - 1.2) ** 2)) * 180) / Math.PI;
  assert.ok(oldEyeSpanDeg > FOV_DEFAULT, `the pre-3.7 1.2 m eye put the face at ${oldEyeSpanDeg.toFixed(1)} deg — outside the 60-deg frame (the 45.97-deg fit below is DW-96's, purchased by the eye row, not by shrinking the face)`);
  const restSpanDeg = (2 * Math.atan2(SITDOWN_SHELL.screen.height / 2, Math.sqrt(SITDOWN_SHELL.play.standoff ** 2 + (SITDOWN_SHELL.screen.centerY - SITDOWN_SHELL.play.eyeHeight) ** 2)) * 180) / Math.PI;
  assert.ok(restSpanDeg < FOV_DEFAULT, `the shipped rest pose spans ${restSpanDeg.toFixed(1)} deg of the 60-deg frame — the fit holds`);
});

// --- Story 3.6 (AC3 integration limb): the seam stands a sit-down cabinet --
// in the seat SERVICE. The pure pose laws above key both shells; this leg runs
// the sit/stand ladder itself through the SeatTrackEntry.placement seam the
// seam's own comment names — the scheduler's break-time handover (takeOver)
// seats the rig cabinet without a census coin door, and the exact-restore,
// zoom-to-the-sit-down-close-pose, and attract-return laws ride the seam.
// (mutation: hard-key SHELL inside playViewPose — the capped view falls onto
// the stand-up closeStandoff 0.5 and a pitch aimed at the stand-up screen's
// 1.28 centre, and this leg reddens while the B0 zoom legs above stay green
// (DW-96 put BOTH shells' play eyes at 1.6, so the eye leg no longer
// discriminates the shells — the standoff and pitch legs carry that
// mutation now); delete the seam — placementFor throws here on
// the never-registered "cabinet-SD1".)
test("the placement seam stands a sit-down cabinet through the seat service (Story 3.6 AC3): takeOver teleports to the SITDOWN play pose off B1, the view ramps to the sit-down closeStandoff 0.15 at the DW-96 1.6 m play eye with the pitch re-aimed down to the lower screen centre, and standing exact-restores the walk pose with the zoom gone and the machine back in attract", () => {
  const v = rig(() => 4242);
  const entry = gameRegistry.find((e) => e.id === "moon-patrol")!;
  const sdInstance = createGameInstance(entry.createSim, entry.seed ?? 0);
  const sdInput: TickInput = { controls: {} };
  v.seat.track({
    volumeId: "cabinet-SD1",
    gameId: "sitdown-rig-fake",
    instance: sdInstance,
    input: sdInput,
    controls: entry.controls!,
    keys: MOON_KEYS,
    placement: fakeSd,
  });
  const before = poseOf(v.player);
  assert.ok(v.seat.takeOver("cabinet-SD1"), "the handover law seats the sit-down cabinet through the seam");
  assert.equal(v.seat.state().volumeId, "cabinet-SD1", "the chair binds to the seam cabinet, not the census B0");
  const sit = playPoseForPlacement(fakeSd);
  const s = v.player.state;
  for (const k of ["x", "z", "yaw", "pitch"] as const) {
    assert.ok(Math.abs(s[k] - sit[k]) < EPS, `the sit teleport lands on the SITDOWN play pose (${k}) — the seam placement, not the B0 census lookup`);
  }
  assert.equal(sdInstance.mode(), "play", "the handover pulled play through the seed (the sit law is type-blind)");
  // takeOver does NOT burn a tick the way the E-press sit does (that one sits
  // inside a tick where seat.step already steps the ramp to 1), so the full
  // PLAY_ZOOM_RAMP_TICKS steps are owed before the cap.
  for (let i = 0; i < PLAY_ZOOM_RAMP_TICKS; i++) v.tick();
  const capped = v.seat.playViewPose();
  assert.ok(capped !== null, "the zoom engages on the seam cabinet too");
  const g = placementGeometry("B1", "sit-down");
  // B1's facing is the z axis (back row), so the standoff law must be measured
  // on z — an x-only pin would ride 0/0 and stand no matter the standoff.
  assert.ok(Math.abs(capped.x - (g.front.x + g.facing.x * SITDOWN_SHELL.play.closeStandoff)) < EPS && Math.abs(capped.z - (g.front.z + g.facing.z * SITDOWN_SHELL.play.closeStandoff)) < EPS, "the capped view stands 0.15 m off B1's SITDOWN front plane — the sit-down closeStandoff, not the stand-up 0.5 (mutation: stand-up standoff 0.5 on this shell moves z, red)");
  assert.ok(Math.abs(capped.y - SITDOWN_SHELL.play.eyeHeight) < EPS, "the capped eye rides the DW-96 row (1.6, the room's standing eye — the DW-96/97 leg above pins the row against EYE_HEIGHT; reverting it to the pre-3.7 1.2 reddens there AND here, and the un-zoomed branch's EYE_HEIGHT camera no longer matches the ramp endpoint — the eye-snap DW-96 removed)");
  assert.ok(Math.abs(capped.pitch - Math.atan2(SITDOWN_SHELL.screen.centerY - SITDOWN_SHELL.play.eyeHeight, SITDOWN_SHELL.play.closeStandoff)) < EPS, "the capped pitch re-aims DOWN from the 1.6 eye to the lower 1.04 screen centre (the DW-96 sign sits below the eye line; a hard-keyed stand-up pitch — atan2(1.28 - 1.6, 0.5) — lands at a different number, red)");
  assert.equal(v.seat.seatedAt("cabinet-B0"), false, "the chair sits at the seam cabinet only — the census B0 never gains a chair (the shipped room is untouched)");
  v.seat.handleInteract("cabinet-SD1"); // stand: the coin-door guard skips the never-registered door
  assert.equal(v.seat.state().seated, false, "standing releases the chair");
  const after = poseOf(v.player);
  for (const k of ["x", "z", "yaw", "pitch"] as const) {
    assert.ok(Math.abs(after[k] - before[k]) < EPS, `stand exact-restores the pre-sit pose (${k}) — the 1.5 law rides the seam cabinet unchanged`);
  }
  assert.equal(v.seat.playViewPose(), null, "the zoom leaves with the chair");
  assert.equal(sdInstance.mode(), "attract", "stand puts the seam machine back to attract");
});
