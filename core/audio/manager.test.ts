// Story 2.1 (test tier: fake-AudioContext graph rig, the fake-Three
// injection idiom): the manager's graph shape, autoplay law, and end-to-end
// law integration are pinned against a structural fake of the SAME seam the
// browser adapter feeds from a real AudioContext. One graph, one chain per
// Cabinet, HRTF + authored distance model, and the no-flap dwell all ride
// through here; the by-ear claims (does it SOUND right) are browser-tier,
// deferred to the Epic 3 harness — never claimed from this suite.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { math } from "../contract/index.ts";
import type { AttractSound, GameRegistryEntry } from "../contract/wrapper.ts";
import { ENTRY_STREET_VIEW, type EntryPhase, type EntryPose, type EntryState } from "../entry.ts";
import { ENTRY_SPAWN, collisionVolumes } from "../room/collision-volumes.ts";
import { cabinetPlacements, coinDoorPose, coinDoorPoseFor, placementGeometry, type CabinetPlacement } from "../room/cabinets.ts";
import { banterSignSurfaces } from "../room/banter-signs.ts";
import { GLOW_CYAN, GLOW_MARQUEE } from "../room/tokens.ts";
import { EYE_HEIGHT, createPlayerController, type PlayerState } from "../player.ts";
import { ATTRACT_DWELL_TICKS, createPatronScheduler, type Occupancy } from "../patrons/scheduler.ts";
import { createFigurePresenter } from "../patrons/presenter.ts";
import {
  MASTER_GAIN_DEFAULT,
  MASTER_GAIN_MAX,
  MASTER_GAIN_MIN,
  PANNER_SETUP,
  SMOOTHING_S,
  SPEAKER_HEIGHT_M,
  WAIT_CLAIM_CUE,
  WAIT_CUE_GAIN,
  WAIT_CUE_WINDOW_TICKS,
  BANTER_CUE,
  BANTER_CUE_GAIN,
  BANTER_CUE_WINDOW_TICKS,
  createAudioManager,
  createSilentGraph,
  createWebAudioGraph,
  type AudioGraph,
  type GraphState,
  type PannerSetup,
  type RawContext,
} from "./manager.ts";
import { ATTRACT_BASE_GAIN, DWELL_TICKS, FOCUS_DUCK, LADDER_DWELL_TICKS, LADDER_FAR_DUCK, OCCLUSION_PROFILES, OPEN_PROFILE } from "./mix.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");
const recipe: AttractSound = JSON.parse(
  readFileSync(path.join(REPO, "games", "moon-patrol", "assets", "attract-sound.json"), "utf8"),
);

// The registry entry's sim factory throws on call: the manager must read
// the recipe as DATA and never instantiate a game (AD-7 asset law).
const registry: GameRegistryEntry[] = [
  {
    id: "moon-patrol",
    createSim: () => {
      throw new Error("the audio manager must never instantiate a game");
    },
    attractSound: recipe,
  },
];

// --- The fake graph (injects the same seam shape the adapter produces) ----

interface FakeParam {
  label: string;
  targets: number[];
}

function createFakeGraph(initialState: GraphState) {
  const state: { value: GraphState } = { value: initialState };
  const params: FakeParam[] = [];
  const connects: string[] = [];
  const labels = { sources: [] as string[], lowpasses: [] as string[], gains: [] as string[], panners: [] as string[], destination: "" };
  const bucket: Record<string, string[]> = { source: labels.sources, lowpass: labels.lowpasses, gain: labels.gains, panner: labels.panners };
  const pannerSetups: PannerSetup[] = [];
  const pannerPositions: Array<{ x: number; y: number; z: number } | null> = [];
  const buffers: Array<{ sampleCount: number; sampleRate: number; writtenLengths: number[] }> = [];
  const sources: Array<{ bufferIndex: number | null; started: number; stopped: number }> = [];
  const listenerMoves: Array<{ x: number; y: number; z: number }> = [];
  let nodeCount = 0;
  let resumeAttempts = 0;
  let resumeBlocks = true;

  function makeNode(kind: string): { fakeLabel: string; connect: (target: { fakeLabel?: string }) => void } {
    const handle = {
      fakeLabel: `${kind}#${nodeCount++}`,
      connect: (target: { fakeLabel?: string }) => {
        connects.push(`${handle.fakeLabel}->${target.fakeLabel ?? "?"}`);
      },
    };
    bucket[kind]?.push(handle.fakeLabel);
    return handle;
  }

  const destination = makeNode("destination");
  labels.destination = destination.fakeLabel;

  const graph: AudioGraph = {
    state: () => state.value,
    resume: () => {
      resumeAttempts += 1;
      if (resumeBlocks) return Promise.reject(new Error("gesture still blocked"));
      state.value = "running";
      return Promise.resolve();
    },
    createBuffer: (sampleCount, sampleRate) => {
      const index = buffers.length;
      buffers.push({ sampleCount, sampleRate, writtenLengths: [] });
      return {
        fakeIndex: index,
        write: (samples: Float32Array) => {
          buffers[index]!.writtenLengths.push(samples.length);
        },
      };
    },
    createLoopSource: (buffer) => {
      const handle = makeNode("source");
      const index = sources.length;
      sources.push({ bufferIndex: (buffer as { fakeIndex?: number }).fakeIndex ?? null, started: 0, stopped: 0 });
      return Object.assign(handle, {
        start: () => {
          sources[index]!.started += 1;
        },
        stop: () => {
          sources[index]!.stopped += 1;
        },
      });
    },
    createLowpass: () => {
      const handle = makeNode("lowpass");
      const param: FakeParam = { label: `${handle.fakeLabel}.frequency`, targets: [] };
      params.push(param);
      return Object.assign(handle, { frequency: { setTarget: (v: number) => param.targets.push(v) } });
    },
    createGain: () => {
      const handle = makeNode("gain");
      const param: FakeParam = { label: `${handle.fakeLabel}.gain`, targets: [] };
      params.push(param);
      return Object.assign(handle, { gain: { setTarget: (v: number) => param.targets.push(v) } });
    },
    createPanner: (setup) => {
      const handle = makeNode("panner");
      pannerSetups.push(setup);
      pannerPositions.push(null);
      const slot = pannerPositions.length - 1;
      return Object.assign(handle, {
        setPosition: (x: number, y: number, z: number) => {
          assert.equal(pannerPositions[slot], null, "panner position is set exactly once per chain");
          pannerPositions[slot] = { x, y, z };
        },
      });
    },
    setListenerPosition: (x, y, z) => {
      listenerMoves.push({ x, y, z });
    },
    destination,
  };

  return {
    graph,
    params,
    connects,
    labels,
    pannerSetups,
    pannerPositions,
    buffers,
    sources,
    listenerMoves,
    resumeAttempts: () => resumeAttempts,
    allowResume: () => {
      resumeBlocks = false;
    },
    forceState: (s: GraphState) => {
      state.value = s;
    },
  };
}

// --- The fake kernel wiring ----------------------------------------------

function makeEntry(phase: EntryPhase, bleedFraction: number) {
  const st: EntryState = {
    phase,
    tick: 1,
    framesRendered: 2,
    bleedFraction,
    handleFraction: 0,
    openFraction: 0,
    open: phase === "control",
    timeToPlayableMs: 0,
  };
  let pose: EntryPose = { x: ENTRY_STREET_VIEW.x, y: EYE_HEIGHT, z: ENTRY_STREET_VIEW.z, yaw: 0, pitch: 0 };
  return {
    entry: { pose: () => pose, state: () => st },
    setPhase: (p: EntryPhase) => {
      st.phase = p;
    },
    setBleed: (b: number) => {
      st.bleedFraction = b;
    },
    setPose: (x: number, z: number) => {
      pose = { x, y: EYE_HEIGHT, z, yaw: 0, pitch: 0 };
    },
  };
}

function makeScheduler(occupancy: { value: Occupancy }) {
  return {
    state: () => ({
      tick: 0,
      cabinets: [
        {
          volumeId: "cabinet-B0",
          gameId: "moon-patrol",
          occupancy: occupancy.value,
          runCount: 1,
          lastSeed: 7,
          queue: [],
          rearmTick: 0,
        },
      ],
    }),
  };
}

function makePlayer() {
  const state: PlayerState = { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z, yaw: 0, pitch: 0, bobPhase: 0, bobAmp: 0, targetId: null };
  return { player: { state }, state };
}

function build(initialState: GraphState = "running") {
  const rig = createFakeGraph(initialState);
  const entryKit = makeEntry("control", 1);
  const occupancy = { value: "attract" as Occupancy };
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeScheduler(occupancy),
    player: playerKit.player,
    entry: entryKit.entry,
  });
  return { rig, manager, entryKit, occupancy, playerKit };
}

/** Point on the pillar-1 -> B0 axis, pushed behind the pillar (authored
 * data derived, same construction as occlusion.test.ts). */
function behindPillar1(): { x: number; z: number } {
  const b0 = placementGeometry("B0").center;
  const p1 = collisionVolumes.find((v) => v.id === "pillar-1");
  assert.ok(p1 !== undefined);
  const cx = (p1.min.x + p1.max.x) / 2;
  const cz = (p1.min.z + p1.max.z) / 2;
  return { x: cx + (cx - b0.x) * 0.25, z: cz + (cz - b0.z) * 0.25 };
}

// --- Pins ------------------------------------------------------------------

test("one owned chain per Cabinet: fake graph shows the attract chain (source/lowpass/gain/panner) plus the 2.6 cue subgraph (loop source / cue gain / coin-slot panner) plus the 2.4 master gain — both panners land on MASTER, never the destination", () => {
  const { rig } = build("suspended");
  const placements = cabinetPlacements.length; // the authored census (Story 3.9: B0 + B1)
  assert.equal(placements, 2, "Story 3.9 re-anchor: the shipped room is TWO Cabinet placements (the galaga ledger row's B1); this leg counts its graph off the census");
  assert.equal(rig.labels.sources.length, placements + 1, "ONE attract source (this rig's fixture registry recipes only B0's game — B1's attract builds recipe-less HERE; the shipped galaga attract render is witnessed at the admission/L1 tier) PLUS the per-Cabinet cue source (2.6: the cue rides every Cabinet's chain under the forever-loop law)");
  assert.equal(rig.labels.lowpasses.length, placements, "exactly ONE lowpass per Cabinet: the cue subgraph adds no filter — the confirmation is gain-only (AD-27)");
  assert.equal(rig.labels.gains.length, 2 * placements + 1, "per-chain gain + per-Cabinet cue gain (2.6) + the one master gain (Story 2.4; the master is the LAST gain node — created after every chain and cue subgraph)");
  assert.equal(rig.labels.panners.length, 2 * placements, "one speaker panner + one coin-slot cue panner per Cabinet (2.6, AD-7: the cue rides the SAME graph)");
  const master = rig.labels.gains.at(-1)!;
  // Story 3.9 census-2: legs arrive per placement in build order — placement 0
  // carries its attract leg (the rig's only recipe), placement 1 goes straight
  // to its lp->gain->panner spine; each placement's cue leg follows its own
  // spine; then EVERY panner lands on the master, in chain order, before the
  // destination. (Index law: gains[2i] chain, gains[2i+1] cue; panners match.)
  const legs: string[] = [`${rig.labels.sources[0]}->${rig.labels.lowpasses[0]}`];
  for (let i = 0; i < placements; i++) {
    legs.push(
      `${rig.labels.lowpasses[i]}->${rig.labels.gains[2 * i]}`,
      `${rig.labels.gains[2 * i]}->${rig.labels.panners[2 * i]}`,
      `${rig.labels.sources[1 + i]}->${rig.labels.gains[2 * i + 1]}`,
      `${rig.labels.gains[2 * i + 1]}->${rig.labels.panners[2 * i + 1]}`,
    );
  }
  for (const panner of rig.labels.panners) legs.push(`${panner}->${master}`);
  legs.push(`${master}->${rig.labels.destination}`);
  assert.deepEqual(rig.connects, legs, "attract chain source->lowpass->gain->panner; cue chain source->cue gain->slot panner (2.6); BOTH panners of EVERY placement land on the master — no panner reaches the destination directly (falsifiability: an unwired cue panner silences the coin slot, red here)");
});

test("Story 2.4 master gain: created once (never per chain), settled to 1.0 at build, and setMasterGain lands on the SAME node's param — out-of-range setters clamp (AC2: fake audio graph master gain settles to the slider fraction)", () => {
  const { rig, manager } = build("suspended");
  assert.equal(MASTER_GAIN_DEFAULT, 1, "default 1.0 = 2.1's byte-identical product");
  const master = rig.labels.gains.at(-1)!;
  const masterParam = rig.params.find((p) => p.label === `${master}.gain`)!;
  assert.deepEqual(masterParam.targets, [1], "the build actuation settles 1.0");
  manager.setMasterGain(0.4);
  assert.deepEqual(masterParam.targets.slice(-1), [0.4], "the SAME node's param receives the setter (mutation: setter mutates only the debug value -> red here)");
  manager.setMasterGain(-3);
  manager.setMasterGain(9);
  assert.deepEqual(masterParam.targets.slice(-2), [MASTER_GAIN_MIN, MASTER_GAIN_MAX], "clamped to [0,1] (labelled homes)");
  assert.equal(manager.state().masterGain, MASTER_GAIN_MAX, "state() reads back the clamped set value");
  manager.setMasterGain(0.4);
  assert.equal(manager.state().masterGain, 0.4);
});

test("the chain carries the recipe as PCM and the Manager renders ONE shared cue buffer through the same synth: attract buffer sized to the render written once, cue buffer rendered once per Manager (every Cabinet's cue source reads it), loop sources started once even while suspended", () => {
  const { rig } = build("suspended");
  const cueSamples = Math.round(WAIT_CLAIM_CUE.loopSeconds * WAIT_CLAIM_CUE.sampleRate);
  assert.equal(cueSamples, 19845, "the authored cue length as a LITERAL (round(0.9 s x 22050 Hz)): the window is shorter than the loop, so AT MOST one blip pair can sound per claim (the loop's phase at claim time decides which part lands inside the window — phase alignment is 3.7's authored pass)");
  // Constant-IS-the-value drift pins (the SPEAKER_HEIGHT_M idiom): every
  // cue leg reads these as constants, so a coordinated move needs the
  // literals here to go red.
  assert.equal(WAIT_CUE_GAIN, 0.5, "the cue envelope level IS 0.5 (drift pin: a coordinated gain move would otherwise pass the whole suite)");
  assert.equal(WAIT_CUE_WINDOW_TICKS, 45, "the cue window IS 45 kernel ticks = 0.75 s at 60 Hz (drift pin; shorter than the 0.9 s loop — the at-most-one-pair law above)");
  assert.deepEqual(rig.buffers, [
    { sampleCount: 35280, sampleRate: 22050, writtenLengths: [35280] },
    { sampleCount: 19845, sampleRate: 22050, writtenLengths: [19845] },
  ], "attract render first, then the WAIT_CLAIM_CUE render — the same renderAttractLoop synth, one cue buffer per Manager (mutation: per-Cabinet cue renders land a third buffer here). Story 3.9 census-2: the census's second Cabinet renders no attract buffer HERE — the fixture registry carries no galaga recipe (its shipped attract render is witnessed at the admission tier), and the cue buffer stays ONE across the grown census");
  assert.deepEqual(rig.sources, [
    { bufferIndex: 0, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
  ], "attract source, then one cue source per Cabinet — both cue sources re-read the ONE cue buffer (Story 3.9: the cue pair rides the second placement); every loop started once at build even suspended (forever-loop law: the GAIN carries the cue, start/stop never does — the sole stop is the waitCue event, witnessed in the 2.6 cue tier)");
});

test("HRTF panners with the authored distance model, each positioned exactly once: the attract panner at the Cabinet's authored speaker point, the 2.6 cue panner at the CLOSED coin-slot pose", () => {
  const { rig } = build("suspended");
  // The authored law as LITERALS (placeholder pending 3.7): drift in any
  // value reds this pin (mutation: bump SPEAKER_HEIGHT_M or swap the
  // distance model and the whole suite stays green without these lines).
  assert.deepEqual(PANNER_SETUP, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 1.5, maxDistance: 40, rolloffFactor: 1 });
  assert.equal(SPEAKER_HEIGHT_M, 1.5);
  assert.deepEqual(
    rig.pannerSetups,
    Array.from({ length: 2 * cabinetPlacements.length }, () => PANNER_SETUP),
    "speaker AND cue panner for every placement ride the SAME authored panner law — one graph, one panner vocabulary (AD-7; Story 3.9 census-2: FOUR panners over two placements)",
  );
  // Story 3.9 census-2: positions ride the whole census, per placement in
  // build order — attract speaker first, then that placement's CLOSED coin-
  // slot pose. B1's poses are the galaga placement's own, derived from the
  // authored slot — never hand-authored.
  const b0 = placementGeometry("B0").center;
  const b1 = placementGeometry("B1").center;
  const slot0 = coinDoorPose("cabinet-B0", false).slot;
  const slot1 = coinDoorPose("cabinet-B1", false).slot;
  assert.deepEqual(rig.pannerPositions, [
    { x: b0.x, y: SPEAKER_HEIGHT_M, z: b0.z },
    { x: slot0.x, y: slot0.y, z: slot0.z },
    { x: b1.x, y: SPEAKER_HEIGHT_M, z: b1.z },
    { x: slot1.x, y: slot1.y, z: slot1.z },
  ], "per placement: attract speaker first, then the CLOSED coin-slot pose — the diegetic claim lands where the coin lands (UX-DR25; the fake graph's once-per-node setPosition assert covers all four)");
});

test("the Cabinet with no recipe keeps its full chain but starts no ATTRACT source (silent attract; the debug record says so) — the 2.6 cue subgraph rides regardless: the confirmation is Core room fact, not game content (1.x pin narrowed, never deleted)", () => {
  const rig = createFakeGraph("suspended");
  const entryKit = makeEntry("control", 1);
  const occupancy = { value: "attract" as Occupancy };
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry: [], // no entry at all for the placed Cabinet (a 2.2 room service shape)
    scheduler: makeScheduler(occupancy),
    player: playerKit.player,
    entry: entryKit.entry,
  });
  assert.equal(cabinetPlacements.length, 2, "Story 3.9 re-anchor: the shipped census is TWO placements — the silent-attract law rides EVERY placement in it");
  assert.deepEqual(rig.sources, [
    { bufferIndex: 0, started: 1, stopped: 0 },
    { bufferIndex: 0, started: 1, stopped: 0 },
  ], "one Core cue source per placement, both reading the single cue buffer: an empty registry still starts NO ATTRACT source for EITHER placement (the 1.x silent-attract law intact across the grown census — mutation: starting an attract source without a recipe reds the buffer count)");
  assert.deepEqual(rig.buffers, [{ sampleCount: 19845, sampleRate: 22050, writtenLengths: [19845] }], "no attract buffer is rendered from a missing recipe, for either placement; the single buffer is the shared WAIT_CLAIM_CUE render (2.6: the cue is Core-owned, not game content)");
  assert.equal(rig.labels.lowpasses.length, 2, "one lowpass per placement (census 2 — Story 3.9)");
  assert.equal(rig.labels.gains.length, 5, "two chain gains + two cue gains (2.6) + the one master (2.4): 2*placements + 1 — recipe-less skips neither the master nor the cue, for either chain");
  assert.equal(rig.labels.panners.length, 4, "speaker panner + coin-slot cue panner per placement (census 2)");
  const master = rig.labels.gains.at(-1)!;
  assert.deepEqual(rig.connects, [
    `${rig.labels.lowpasses[0]}->${rig.labels.gains[0]}`,
    `${rig.labels.gains[0]}->${rig.labels.panners[0]}`,
    `${rig.labels.sources[0]}->${rig.labels.gains[1]}`,
    `${rig.labels.gains[1]}->${rig.labels.panners[1]}`,
    `${rig.labels.lowpasses[1]}->${rig.labels.gains[2]}`,
    `${rig.labels.gains[2]}->${rig.labels.panners[2]}`,
    `${rig.labels.sources[1]}->${rig.labels.gains[3]}`,
    `${rig.labels.gains[3]}->${rig.labels.panners[3]}`,
    `${rig.labels.panners[0]}->${master}`,
    `${rig.labels.panners[1]}->${master}`,
    `${rig.labels.panners[2]}->${master}`,
    `${rig.labels.panners[3]}->${master}`,
    `${master}->${rig.labels.destination}`,
  ], "the room services stay uniform: for BOTH chains only the ATTRACT source leg is absent — each placement's cue subgraph and the master still land, and every panner still reaches the master before the destination");
  manager.tick();
  const [chain, chain1] = manager.state().chains;
  assert.equal(chain!.hasRecipe, false, "the debug record carries the truth (mutation: drop the hasRecipe guard and renderAttractLoop(undefined) throws at boot \u2014 red here)");
  assert.equal(chain!.gameId, "");
  assert.equal(chain1!.hasRecipe, false, "the law re-witnessed on the Story 3.9 placement: an empty registry leaves even galaga's chain recipe-less in this rig");
  assert.equal(chain1!.gameId, "");
});

test("the listener follows the ear on running ticks (the panner law: positional change rides the listener, the speakers stay put); a suspended graph gets no listener writes", () => {
  const { rig, manager, entryKit, playerKit } = build("suspended");
  for (let i = 0; i < 3; i++) manager.tick();
  assert.equal(rig.listenerMoves.length, 0, "suspended: nothing is actuated, the listener included (the autoplay row)");
  rig.allowResume();
  manager.requestResume();
  manager.tick();
  const spawn = { x: playerKit.state.x, z: playerKit.state.z };
  assert.deepEqual(rig.listenerMoves.at(-1), { x: spawn.x, y: EYE_HEIGHT, z: spawn.z }, "in control the ear is the player pose at eye height");
  playerKit.state.x = spawn.x + 2;
  manager.tick();
  assert.deepEqual(rig.listenerMoves.at(-1), { x: spawn.x + 2, y: EYE_HEIGHT, z: spawn.z }, "the ear moved, the write moved: HRTF + the authored distance model attenuate against THIS point (mutation: drop the setListenerPosition call in tick \u2014 red here)");
  entryKit.setPhase("door");
  manager.tick();
  assert.deepEqual(rig.listenerMoves.at(-1), { x: ENTRY_STREET_VIEW.x, y: EYE_HEIGHT, z: ENTRY_STREET_VIEW.z }, "pre-control the entry beat owns the ear (the same handover rule as the ray origin)");
  entryKit.setPhase("workbench");
  manager.tick();
  assert.deepEqual(rig.listenerMoves.at(-1), { x: spawn.x + 2, y: EYE_HEIGHT, z: spawn.z }, "the workbench page keeps the PLAYER ear: entry.pose() freezes at the last street pose there, so an ear that fell back to it would localize the attract from the street while the visitor stands elsewhere (mutation: drop the workbench leg in ear() and every other phase pin stays green \u2014 red here)");
});

test("the browser adapter maps a shadowed raw context onto the seam: looped source, lowpass type, panner law on the real node, stamped params, copied samples", () => {
  interface ShadowParam {
    value: number;
    calls: Array<[number, number, number]>;
    setTargetAtTime(target: number, start: number, timeConstant: number): ShadowParam;
  }
  const rawParam = (): ShadowParam => {
    const p: ShadowParam = {
      value: 0,
      calls: [],
      setTargetAtTime(target, start, timeConstant) {
        p.calls.push([target, start, timeConstant]);
        return p;
      },
    };
    return p;
  };
  const connects: string[] = [];
  const rawNode = (label: string) => ({
    label,
    connect: (dest: { label?: string }) => {
      connects.push(`${label}->${dest.label ?? "?"}`);
    },
  });
  let started = 0;
  let stopped = 0;
  const source = Object.assign(rawNode("source"), {
    buffer: null,
    loop: false,
    start: () => { started += 1; },
    stop: () => { stopped += 1; },
  });
  const chanData = new Float32Array(4);
  let rawBuffer: { getChannelData(channel: number): Float32Array } | null = null;
  const filter = Object.assign(rawNode("filter"), { frequency: rawParam(), type: "bandpass" });
  const gainNode = Object.assign(rawNode("gain"), { gain: rawParam() });
  const panner = Object.assign(rawNode("panner"), {
    positionX: rawParam(), positionY: rawParam(), positionZ: rawParam(),
    panningModel: "equalpower", distanceModel: "linear", refDistance: 0, maxDistance: 0, rolloffFactor: 0,
  });
  const listener = { positionX: rawParam(), positionY: rawParam(), positionZ: rawParam() };
  const ctx: RawContext = {
    state: "running",
    currentTime: 7.5,
    listener,
    resume: () => Promise.resolve(),
    destination: rawNode("destination"),
    createBuffer: (numberOfChannels, length, sampleRate) => {
      assert.deepEqual([numberOfChannels, length, sampleRate], [1, 4, 8000], "mono buffer, the render's length and rate");
      rawBuffer = { getChannelData: () => chanData };
      return rawBuffer;
    },
    createBufferSource: () => source,
    createBiquadFilter: () => filter,
    createGain: () => gainNode,
    createPanner: () => panner,
  };
  const graph = createWebAudioGraph(ctx);
  // The authored smoothing constant as a LITERAL (placeholder pending 3.7):
  // every param glide rides this number; changing it must red here even
  // though every other assertion quotes the symbol (mutation: 0.15 -> 0.2).
  assert.equal(SMOOTHING_S, 0.15);
  const buffer = graph.createBuffer(4, 8000);
  buffer.write(new Float32Array([1, -1, 0.5, -0.5]));
  assert.deepEqual(Array.from(chanData), [1, -1, 0.5, -0.5], "write() copies the rendered samples into channel 0");
  const srcHandle = graph.createLoopSource(buffer);
  assert.equal(source.loop, true, "the attract source is a forever-loop (mutation: flip to false: one pass then silence forever, red here only)");
  assert.equal(source.buffer, rawBuffer, "the source carries the wrapped buffer itself");
  srcHandle.start();
  assert.equal(started, 1, "start() reaches the raw source");
  srcHandle.stop();
  assert.equal(stopped, 1, "DW-69: stop() reaches the raw source too (AudioBufferSourceNode stop is one-way — the manager rebuilds a fresh source at the next claim, it never restarts a stopped one)");
  const lpHandle = graph.createLowpass();
  assert.equal(filter.type, "lowpass", "the adapter SETS the colouration type (the contract spelling, not a node default)");
  lpHandle.frequency.setTarget(1500);
  assert.deepEqual(filter.frequency.calls, [[1500, 7.5, SMOOTHING_S]], "param moves are stamped at the audio clock with the authored smoothing constant (mutation: stamp 0 instead of ctx.currentTime)");
  const gainHandle = graph.createGain();
  gainHandle.gain.setTarget(0.25);
  assert.deepEqual(gainNode.gain.calls, [[0.25, 7.5, SMOOTHING_S]]);
  const pannerHandle = graph.createPanner(PANNER_SETUP);
  assert.deepEqual(
    [panner.panningModel, panner.distanceModel, panner.refDistance, panner.maxDistance, panner.rolloffFactor],
    ["HRTF", "inverse", 1.5, 40, 1],
    "the authored panner law lands on the real node (mutation: drop one assignment: the panner answers with node defaults \u2014 red here)",
  );
  pannerHandle.setPosition(2.5, 1.5, -3);
  assert.deepEqual([panner.positionX.value, panner.positionY.value, panner.positionZ.value], [2.5, 1.5, -3], "the speaker point is written once as values");
  graph.setListenerPosition(1, 1.6, 2);
  assert.deepEqual(
    [listener.positionX.calls, listener.positionY.calls, listener.positionZ.calls],
    [[[1, 7.5, SMOOTHING_S]], [[1.6, 7.5, SMOOTHING_S]], [[2, 7.5, SMOOTHING_S]]],
    "the ear rides the same stamped clock: three writes off one audio-clock read",
  );
  srcHandle.connect(lpHandle);
  gainHandle.connect(pannerHandle);
  pannerHandle.connect(graph.destination);
  assert.deepEqual(connects, ["source->filter", "gain->panner", "panner->destination"], "connect unwraps the raw nodes leg by leg (mutation: break rawNodeOf and the legs stop reaching the raw graph)");
});

test("the silent fallback graph is inert forever: suspended state, no-op handles, and the manager runs over it actuating nothing", async () => {
  const graph = createSilentGraph();
  assert.equal(graph.state(), "suspended");
  const buffer = graph.createBuffer(10, 8000);
  buffer.write(new Float32Array(10));
  const src = graph.createLoopSource(buffer);
  src.start();
  const lp = graph.createLowpass();
  const gainHandle = graph.createGain();
  const panner = graph.createPanner(PANNER_SETUP);
  src.connect(lp);
  lp.connect(gainHandle);
  gainHandle.connect(panner);
  panner.connect(graph.destination);
  lp.frequency.setTarget(1);
  gainHandle.gain.setTarget(1);
  panner.setPosition(0, 0, 0);
  graph.setListenerPosition(0, 0, 0);
  await graph.resume();
  assert.equal(graph.state(), "suspended", "no gesture can resurrect the blocked fallback (mutation: make resume flip to running: the law would actuate on a non-existent graph)");
  const entryKit = makeEntry("control", 1);
  const manager = createAudioManager({
    graph,
    registry,
    scheduler: makeScheduler({ value: "attract" as Occupancy }),
    player: makePlayer().player,
    entry: entryKit.entry,
  });
  manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.graphState, "suspended", "the debug view reports the fallback (mutation: delete the typeof-undefined leg in main.ts and an insecure-origin boot reaches the workbench instead of this silent path \u2014 the glue pin reds there)");
  assert.equal(dbg.chains[0]!.gain, 0.5 * 1, "the law still derives (the silent graph just never actuates it)");
});

test("autoplay-blocked context: ticks actuate no params; each gesture attempts exactly one resume; a rejected resume survives silently", () => {
  const { rig, manager } = build("suspended");
  // Chain-build writes (silent start) are the only entries so far.
  const gainParam = rig.params.find((p) => p.label.endsWith(".gain"));
  const freqParam = rig.params.find((p) => p.label.endsWith(".frequency"));
  assert.ok(gainParam !== undefined && freqParam !== undefined);
  assert.deepEqual(gainParam.targets, [0]);
  assert.deepEqual(freqParam.targets, [OPEN_PROFILE.lowpassHz]);

  for (let i = 0; i < 5; i++) manager.tick();
  assert.deepEqual(gainParam.targets, [0], "nothing is actuated while suspended");
  assert.deepEqual(freqParam.targets, [OPEN_PROFILE.lowpassHz]);

  manager.requestResume();
  manager.requestResume();
  assert.equal(rig.resumeAttempts(), 2, "one attempt per gesture, retried by the next");
  for (let i = 0; i < 5; i++) manager.tick();
  assert.deepEqual(gainParam.targets, [0], "still blocked: still silent");

  rig.allowResume();
  manager.requestResume();
  assert.equal(rig.resumeAttempts(), 3);
  manager.tick();
  assert.equal(gainParam.targets.length, 2, "running at last: the law actuates");
  manager.requestResume();
  assert.equal(rig.resumeAttempts(), 3, "a running context gets no further resume attempts");
});

test("interrupted and closed states hold the autoplay posture: interrupted is silent but gesture-recoverable, closed is terminal (the GraphState mirror's iOS/closed legs)", () => {
  const { rig, manager } = build("suspended");
  const gainParam = rig.params.find((p) => p.label.endsWith(".gain"))!;
  rig.allowResume();
  manager.requestResume();
  manager.tick();
  assert.equal(gainParam.targets.length, 2, "running: the chain-build write plus one actuation");
  rig.forceState("interrupted");
  for (let i = 0; i < 5; i++) manager.tick();
  assert.equal(gainParam.targets.length, 2, "interrupted blocks actuation exactly like suspended (mutation: silent = state() === \"suspended\" \u2014 the interrupted ticks actuate, red here)");
  manager.requestResume();
  assert.equal(rig.resumeAttempts(), 2, "interrupted is recoverable: the gesture still attempts resume (mutation: add interrupted to requestResume's terminal early-return \u2014 red here)");
  manager.tick();
  assert.equal(gainParam.targets.length, 3, "the gesture resurrected the graph: the law actuates again");
  rig.forceState("closed");
  manager.tick();
  assert.equal(gainParam.targets.length, 3, "closed blocks actuation too");
  manager.requestResume();
  assert.equal(rig.resumeAttempts(), 2, "closed is terminal: no resume attempt against a dead graph (mutation: drop the closed early-return \u2014 red here)");
});

test("law end-to-end + dwell: line-of-sound from the spawn reads base gain; a pillar applies only after DWELL_TICKS", () => {
  const { rig, manager, playerKit } = build("running");
  const gainParam = rig.params.find((p) => p.label.endsWith(".gain"))!;
  const freqParam = rig.params.find((p) => p.label.endsWith(".frequency"))!;

  manager.tick();
  const first = manager.state().chains[0];
  assert.deepEqual(first.occluderIds, [], "the spawn->B0 ray is clear");
  assert.equal(first.gain, ATTRACT_BASE_GAIN);

  playerKit.state.x = behindPillar1().x;
  playerKit.state.z = behindPillar1().z;
  for (let i = 0; i < DWELL_TICKS - 1; i++) manager.tick();
  assert.equal(manager.state().chains[0]!.appliedId, "", "29 pillar samples have not applied");
  assert.equal(gainParam.targets.at(-1), ATTRACT_BASE_GAIN);

  manager.tick(); // the DWELL-th consecutive sample flips it
  assert.equal(manager.state().chains[0]!.appliedId, "pillar-1");
  assert.equal(gainParam.targets.at(-1), ATTRACT_BASE_GAIN * OCCLUSION_PROFILES.pillar.gain);
  assert.equal(freqParam.targets.at(-1), OCCLUSION_PROFILES.pillar.lowpassHz);
});

test("occupancy through the manager: seated ducks the gain to zero law-only (no start/stop churn); a busy cabinet keeps sounding", () => {
  const { rig, manager, occupancy } = build("running");
  const gainParam = rig.params.find((p) => p.label.endsWith(".gain"))!;
  const freqParam = rig.params.find((p) => p.label.endsWith(".frequency"))!;

  occupancy.value = "visitor-seated";
  manager.tick();
  assert.equal(gainParam.targets.at(-1), 0);
  assert.equal(freqParam.targets.at(-1), OPEN_PROFILE.lowpassHz, "gate is gain-only: colour stays open");
  assert.deepEqual(rig.sources, [
    { bufferIndex: 0, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
  ], "the looping sources are never started/stopped by occupancy (2.6 widened + Story 3.9 census-2: the attract and BOTH cue loops ride the same forever-loop law; DW-69's stop belongs to the claim event, not to any tick path — stopped stays 0 here)");

  occupancy.value = "patron-autoplay";
  manager.tick();
  assert.equal(gainParam.targets.at(-1), ATTRACT_BASE_GAIN, "the busy cabinet's attract keeps sounding");
});

test("street listener during the door beat: door-front occlusion + bleed swell compose to the door profile's number", () => {
  const { manager, entryKit } = build("running");
  entryKit.setPhase("door");
  entryKit.setBleed(0.5);
  for (let i = 0; i < DWELL_TICKS; i++) manager.tick();
  const chain = manager.state().chains[0]!;
  assert.deepEqual(chain.occluderIds, ["door-front"]);
  assert.equal(chain.appliedId, "door-front");
  assert.equal(chain.gain, ATTRACT_BASE_GAIN * OCCLUSION_PROFILES.door.gain * 0.5, "base x door x bleed");
  assert.equal(chain.lowpassHz, OCCLUSION_PROFILES.door.lowpassHz);
});

test("determinism twin: two identical rigs over a scripted listener walk record identical param sequences", () => {
  const a = build("running");
  const b = build("running");
  for (let tick = 0; tick < 60; tick++) {
    const spot = tick < 30 ? { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z } : behindPillar1();
    for (const kit of [a, b]) {
      kit.playerKit.state.x = spot.x;
      kit.playerKit.state.z = spot.z;
      kit.manager.tick();
    }
  }
  const sequences = (kit: typeof a) => kit.rig.params.map((p) => [p.label, p.targets.slice()] as const);
  assert.deepEqual(sequences(a), sequences(b));
  assert.deepEqual(a.rig.connects, b.rig.connects);
});

// QA (Story 2.1 gap): AD-23's consumption law + the 2.0 continuity line.
// Every other rig above feeds the manager fresh per-call objects, so a
// manager that wrote back into kernel state or the authored volume list
// was invisible. This pin hands STABLE state objects, snapshots them,
// runs ticks across the occlusion/actuation paths, and proves the manager
// left every input byte-identical (occupancy, player pose, entry state,
// the recipe, and collisionVolumes - the list is read, never edited).
test("the manager mutates no kernel state (AD-23: occupancy is scheduler-owned; the volume list and every input stay read-only)", () => {
  const stableScheduler = {
    state: () => ({
      tick: 0,
      cabinets: [
        { volumeId: "cabinet-B0", gameId: "moon-patrol", occupancy: "patron-autoplay" as Occupancy, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 },
      ],
    }),
  };
  const rig = createFakeGraph("running");
  const entryKit = makeEntry("control", 1);
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: stableScheduler,
    player: playerKit.player,
    entry: entryKit.entry,
  });
  // Park the listener behind pillar-1 so the ticks exercise the raycast,
  // the dwell, the profile apply, and the param actuation - every path
  // where a stray write-back could live. The last write before the
  // snapshot is the RIG's; from here on only the manager runs.
  const spot = behindPillar1();
  playerKit.state.x = spot.x;
  playerKit.state.z = spot.z;
  const before = {
    scheduler: JSON.stringify(stableScheduler.state()),
    player: JSON.stringify(playerKit.state),
    entryState: JSON.stringify(entryKit.entry.state()),
    entryPose: JSON.stringify(entryKit.entry.pose()),
    volumes: JSON.stringify(collisionVolumes),
    recipe: JSON.stringify(registry[0]!.attractSound),
  };
  for (let i = 0; i < DWELL_TICKS + 5; i++) manager.tick();
  assert.equal(JSON.stringify(stableScheduler.state()), before.scheduler, "occupancy is scheduler-owned: the manager reads state() and writes nothing back (AD-23)");
  assert.equal(JSON.stringify(playerKit.state), before.player, "the listener pose is player-owned: the manager never touches it");
  assert.equal(JSON.stringify(entryKit.entry.state()), before.entryState, "the beat state is entry-owned");
  assert.equal(JSON.stringify(entryKit.entry.pose()), before.entryPose, "the beat pose is entry-owned");
  assert.equal(JSON.stringify(collisionVolumes), before.volumes, "the authored volume list is read, never edited (the 2.0 continuity line)");
  assert.equal(JSON.stringify(registry[0]!.attractSound), before.recipe, "the registry recipe is data: the synth renders it, nothing writes into it");
});

// --- Story 2.2: the proximity ladder + the seated focus mix, manager tier ---
// Two INJECTED placements on the authored back-row slots (B0/B1: the test's
// room shape is synthetic, the slot geometry is authored data), so every
// 2.2 law rides the real chain machinery: distances measured by the
// manager, the budget decided by budget.ts, focus read off the scheduler's
// SETTLED view (AD-23). The by-ear claim ("it sounds tuned in") stays
// browser-tier — deferred to the Epic 3 harness plus the lead's smoke walk
// (spec frontmatter); these pins are the law-shape tier.

const twoPlacements: readonly CabinetPlacement[] = [
  { volumeId: "cabinet-B0", slotId: "B0", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
  { volumeId: "cabinet-B1", slotId: "B1", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
];

function makeSchedulerTwo(occupancy: { B0: Occupancy; B1: Occupancy }) {
  return {
    state: () => ({
      tick: 0,
      cabinets: [
        { volumeId: "cabinet-B0", gameId: "moon-patrol", occupancy: occupancy.B0, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 },
        { volumeId: "cabinet-B1", gameId: "moon-patrol", occupancy: occupancy.B1, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 },
      ],
    }),
  };
}

function buildTwo(initialState: GraphState = "running") {
  const rig = createFakeGraph(initialState);
  const entryKit = makeEntry("control", 1);
  const occupancy: { B0: Occupancy; B1: Occupancy } = { B0: "attract", B1: "attract" };
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeSchedulerTwo(occupancy),
    player: playerKit.player,
    entry: entryKit.entry,
    placements: twoPlacements,
  });
  return { rig, manager, entryKit, occupancy, playerKit };
}

/** The ATTRACT-chain gain params in placement order (params push
 * lowpass-then-gain per chain; the filter keeps placement order). 2.6
 * widened the graph: every chain now also owns a cue gain created right
 * after its chain gain, and the master is the LAST gain param — so the
 * attract chain gains are the even-positioned entries minus the master.
 * Call sites read attract levels from here; the cue params are read by
 * label index in the 2.6 cue legs. */
function gainParamsOf(rig: ReturnType<typeof createFakeGraph>): FakeParam[] {
  const gains = rig.params.filter((p) => p.label.endsWith(".gain"));
  return gains.slice(0, gains.length - 1).filter((_, i) => i % 2 === 0);
}

/** Mirror of the manager's OWN planar-distance form (same operands, same
 * order) so strictEqual compares bit-for-bit, never within a tolerance. */
function spawnDistTo(slotId: string): number {
  const c = placementGeometry(slotId).center;
  const dx = c.x - ENTRY_SPAWN.x;
  const dz = c.z - ENTRY_SPAWN.z;
  return Math.sqrt(dx * dx + dz * dz);
}

test("Story 2.2 doorway ordering at the manager tier: at the spawn pose exactly the nearest chain reads full, the next-back chain lands its LADDER_FAR_DUCK rung (FR-3)", () => {
  const { rig, manager } = buildTwo("running");
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.chains[1]!.ladderApplied, "clear", "B1 is the nearest chain to the spawn ear: the clear rung, held through the dwell (mutation: PROXIMITY_BAND_M -> 1.5 swallows the gap: red at the b0 literals below)");
  assert.equal(dbg.chains[0]!.ladderApplied, "low", "B0 sits outside the band around the nearest distance, so it applied the low rung (mutation: LADDER_DWELL_TICKS -> 1 still lands here; the flap/mid-dwell legs live at the law tier in mix.test.ts)");
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "at the doorway exactly the nearest machine reads full level");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN * LADDER_FAR_DUCK, "the next-back machine lands its ladder rung: 0.125 (mutation: LADDER_FAR_DUCK -> 1 reds this literal and the ordering collapses)");
  assert.equal(b0Gain!.targets.at(-1), 0.125, "the far-rung product as a literal, so the rung level itself is pinned: LADDER_FAR_DUCK -> 1 reads 0.5 here (mutation: LADDER_FAR_DUCK -> 1 — red here)");
  assert.equal(dbg.chains[0]!.distanceM, spawnDistTo("B0"), "the debug record carries the manager's measured PLANAR distance, bit-for-bit (mutation: fold y into the distance and the strict equality reds)");
  assert.equal(dbg.chains[1]!.distanceM, spawnDistTo("B1"));
  assert.equal(dbg.chains[0]!.audible, true, "both chains are awake and in budget at the shipped placeholders (the no-cull-today row: CULL_RADIUS_M sits past the room diagonal, NEAREST_N above the two)");
  assert.equal(dbg.chains[1]!.audible, true);
});

test("DW-53's manager-tier half: the NEARER recipe-less chain holds no ladder priority and no budget seat — the sounding chain keeps the clear rung at full level and the silent machine reads gain 0 (mutation: drop the !other.hasRecipe skip in manager.ts's ladder loop and B0 lands the low rung here — red; force hasRecipe true into the budget call and the ghost takes a budget seat, b1Gain leaves 0 — red)", () => {
  const rig = createFakeGraph("running");
  const entryKit = makeEntry("control", 1);
  const occupancy: { B0: Occupancy; B1: Occupancy } = { B0: "attract", B1: "attract" };
  const playerKit = makePlayer();
  const ghostPlacements: readonly CabinetPlacement[] = [
    twoPlacements[0]!,
    { ...twoPlacements[1]!, gameId: "ghost-attract" }, // no registry entry: the chain builds recipe-less
  ];
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeSchedulerTwo(occupancy),
    player: playerKit.player,
    entry: entryKit.entry,
    placements: ghostPlacements,
  });
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  // The doorway test's geometry stands: B1's speaker is the NEAREST to the
  // spawn ear — a recipe-less nearest machine must never duck the sounding
  // one nor take a channel seat (Story 2.2's DW-53 law, manager wiring).
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.chains[1]!.hasRecipe, false, "the ghost placement built a recipe-less chain: the DW-53 subject exists in the rig");
  assert.equal(dbg.chains[0]!.ladderApplied, "clear", "B0's nearest-other skips the silent machine — no nearer SOUNDING candidate, so the clear rung (mutation: drop the ladder-loop skip -> B0 'low' — red)");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "the sounding chain keeps full attract level beside a silent nearer neighbour (mutation: drop the skip -> 0.125 — red)");
  assert.equal(dbg.chains[1]!.audible, false, "the recipe-less chain holds no budget seat (DW-53's budget filter, fed by the manager's hasRecipe wiring)");
  assert.equal(b1Gain!.targets.at(-1), 0, "budget silence is gain-only: the ghost reads 0 and its loop source never started (mutation: force hasRecipe true into the budget call -> the ghost lands a rung level — red)");
  assert.equal(dbg.chains[0]!.audible, true, "the sounding chain stays awake and in budget beside the ghost");
});

test("the seated focus mix at the manager tier: sitting at B0 collapses every OTHER chain to the FOCUS_DUCK floor while 2.1's seated gate keeps B0's own attract silent (Design Notes 1's composition)", () => {
  const { rig, manager, occupancy } = buildTwo("running");
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  occupancy.B0 = "visitor-seated";
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN * FOCUS_DUCK, "0.03125: the room collapses around the machine the visitor sits at \u2014 the non-focus chain sits at base x clear-rung x FOCUS_DUCK (mutation: focus never arming, e.g. seatedVolumeId mis-read as undefined: B1 stays at 0.5 \u2014 red here)");
  assert.equal(b1Gain!.targets.at(-1), 0.03125, "the floor product as a literal, so the level itself is pinned: FOCUS_DUCK -> 1 reads 0.5 here (mutation: FOCUS_DUCK -> 1 \u2014 red here)");
  assert.equal(b0Gain!.targets.at(-1), 0, "the seated Cabinet's own attract stays silent: that is 2.1's occupancyGate, byte-preserved. Its focus multiplier reads FULL (1) \u2014 observable at the law tier (mix.test.ts's composition pin), because at this tier the gate zeroes the gain for any focus value");
  assert.deepEqual(rig.sources.map((s) => s.started), [1, 1, 1, 1], "the collapse is gain-only: both attract forever-loops AND both 2.6 cue loops started exactly once at build and never restart (mutation: start/stop the source on focus and the count reds)");
  const dbg = manager.state();
  assert.equal(dbg.chains[0]!.occupancy, "visitor-seated", "focus follows the scheduler's settled occupancy record \u2014 exactly this value arms it (the busy pin below proves nothing else does)");
  assert.equal(dbg.chains[1]!.audible, true, "near-silent is not budget-silent: the ducked chain stays awake and in budget");
});

test("Story 2.4 strength-getter wiring at the manager tier: the settings focusStrength getter rides into the law FRESH per tick — getter 0 keeps the un-seated chain at its rung FULL while a visitor sits, getter 1 lands the exact 2.2 floor on the NEXT tick, and flipping back recovers — no rebuild, no reload (matrix 'Slider commit' live leg)", () => {
  const rig = createFakeGraph("running");
  const entryKit = makeEntry("control", 1);
  const occupancy: { B0: Occupancy; B1: Occupancy } = { B0: "attract", B1: "attract" };
  const playerKit = makePlayer();
  let strength = 0;
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeSchedulerTwo(occupancy),
    player: playerKit.player,
    entry: entryKit.entry,
    placements: twoPlacements,
    focusStrength: () => strength,
  });
  occupancy.B0 = "visitor-seated";
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "strength 0: no collapse — the far machine keeps its clear rung (mutation: manager ignores the getter -> 0.03125 here, red)");
  strength = 1;
  manager.tick();
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN * FOCUS_DUCK, "strength 1 lands the 2.2 floor on the very next tick (live apply)");
  strength = 0;
  manager.tick();
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "back again — the getter is read fresh every tick, the graph untouched");
});

// QA (Story 2.4 gap hunt — Story 3.9: the REOPEN PROBE FIRED): this leg
// predicted that Epic 3's second busy placement would redden its census
// pins, and Story 3.9's galaga ledger row shipped exactly that — cabinet-B1
// is real content now. The pins below are re-anchored to the two-chain
// census, recorded, not deleted. What the probe now measures: the shipped
// composition arms focus "other" on the second chain (visible in the debug
// record — the arm that had "no chain to land on" in 2.4 exists), while the
// strength row still writes NO graph value on THIS rig: the fixture
// registry carries no galaga attract recipe, so B1's chain is recipe-less
// and DW-53 keeps a recipe-less chain out of the budget seat — its gain is
// 0 at any strength. The sounding-rig strength law (getter honored fresh
// per tick) rides the synthetic two-placement leg above, and with two
// placements the boot-tier seat-cycle composition leg is now WRITABLE —
// but it stays deferred: the room-voice/boot-tier unit is Story 3.17's per
// the Story 3.9 spec's Provenance paragraph. The getter-honored leg itself
// rides the synthetic two-placement rig above.
test("QA (Story 2.4 probe, fired by Story 3.9): the shipped TWO-chain room arms focus 'other' on the second chain — while the strength row writes no graph value on this rig, because the fixture registry leaves the galaga placement recipe-less (the census pins are the reopen witness; the boot-tier seat-cycle leg is writable now but stays 3.17's)", () => {
  const rig = createFakeGraph("running");
  const entryKit = makeEntry("control", 1);
  const occupancy: { B0: Occupancy } = { B0: "visitor-seated" };
  const playerKit = makePlayer();
  let strength = 1;
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: {
      state: () => ({
        tick: 0,
        cabinets: [{ volumeId: "cabinet-B0", gameId: "moon-patrol", occupancy: occupancy.B0, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 }],
      }),
    },
    player: playerKit.player,
    entry: entryKit.entry,
    // NO placements injected: the SHIPPED cabinetPlacements — the exact chain
    // census main.ts's createAudioManager call builds.
    focusStrength: () => strength,
  });
  assert.equal(cabinetPlacements.length, 2, "REOPEN WITNESS (Story 3.9): the shipped room is now TWO Cabinet placements — the galaga row landed exactly the second busy placement this probe predicted, so the pin is re-anchored to the new census (recorded, not deleted)");
  assert.equal(manager.state().chains.length, 2, "the shipped composition is TWO chains — the mutation this leg once predicted ('a second placement in cabinetPlacements'); main.ts injects no placements, so this IS the boot composition");
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  const seated = manager.state().chains[0]!;
  assert.equal(seated.occupancy, "visitor-seated", "the visitor is seated at B0 (the scheduler stub's one seated record)");
  assert.equal(seated.focus, "self", "the seated chain arms 'self' (mutation: swap the self/other arms of the manager's focus derivation -> red here)");
  assert.equal(seated.gain, 0, "'self' multiplies at FULL and 2.1's gate zeroes the seated chain's gain anyway — no strength arm reaches this chain");
  const ducked = manager.state().chains[1]!;
  assert.equal(ducked.volumeId, "cabinet-B1", "the second chain is the Story 3.9 placement's shell");
  assert.equal(ducked.focus, "other", "'other' — the arm 2.4 measured as having no chain to land on — NOW EXISTS on the shipped census (the reopen's substantive half)");
  const atFullStrength = manager.state().chains;
  strength = 0;
  manager.tick();
  assert.deepEqual(
    manager.state().chains,
    atFullStrength,
    "strength 100 -> 0 still moves NOTHING observable on THIS rig's census: B1's chain is recipe-less HERE (the fixture registry has no galaga attractSound — DW-53 keeps a recipe-less chain out of the budget seat), so its gain is 0 at any strength. That is the rig-shaped residue of the 2.4 measurement, not the shipped law: once the registry's galaga recipe rides (the admission tier witnesses it land), the strength row moves B1 exactly as the Story 2.4 getter leg shows on the synthetic sounding rig.",
  );
  const actedGains = rig.params.filter((p) => p.label.endsWith(".gain"));
  assert.equal(actedGains.length, 5, "two chain gains + two 2.6 cue gains (never actuated without a claim) + the one master gain: 2N+1 at N=2 — the census grew and with it the actuated set; no hidden THIRD chain exists to actuate");
  assert.ok(
    actedGains.every((p) => p.targets.every((t) => t === 0 || t === MASTER_GAIN_DEFAULT)),
    "every actuated param is the gate-zero (0) or the master default (1) — the strength never touches a graph write on this census",
  );
});

// QA (Story 2.2 gap): the seated-volume -> focus WIRING. Every pre-QA
// seated fixture seats at the FIRST placement, so a manager that resolves
// the seated volume to the wrong cabinet (e.g. always the first cabinet of
// the view) behaves identically for them. This pin seats the SECOND
// placement (B1): focus resolution must follow the occupancy, not the
// placement order \u2014 B0 rides the focus floor ON ITS OWN LOW RUNG, and the
// debug record carries each chain's focus side (the seated chain's gain is
// gate-zeroed for any focus value, so the record is the only manager-tier
// window on the "self" leg of the wiring; the multiplier value itself stays
// the law-tier contract in mix.test.ts).
test("QA: seated at the SECOND placement \u2014 seatedVolumeId resolves to the seated cabinet itself: B0 lands the focus floor on its low rung, and the record shows self/other per chain", () => {
  const { rig, manager, occupancy } = buildTwo("running");
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  occupancy.B1 = "visitor-seated";
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.chains[1]!.occupancy, "visitor-seated", "the seat sits on the second placement (the mirror of the B0 collapse pin above)");
  assert.equal(dbg.chains[1]!.focus, "self", "the manager's focus wiring arms on the SEATED chain's own volumeId, not the first placement's (mutation: seatedVolumeId resolved to view.cabinets[0].volumeId \u2014 this reads 'other', the b0 floor below reads 0.125, and the record legs both flip \u2014 red here, every pre-QA pin stays green)");
  assert.equal(dbg.chains[0]!.focus, "other", "the unoccupied chain sits on the ducked side of the layer");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN * LADDER_FAR_DUCK * FOCUS_DUCK, "the collapse composes on top of the ladder rung: base x low rung x focus floor");
  assert.equal(b0Gain!.targets.at(-1), 0.0078125, "the composed product as a literal (mutation: FOCUS_DUCK -> 1 reads 0.125; the wrong-cabinet resolution above lands 0.125 here too \u2014 red)");
  assert.equal(b1Gain!.targets.at(-1), 0, "the seated chain's attract stays gate-silent: its FULL multiplier is observable at this tier ONLY through the record's focus leg (the gate zeroes the gain for any focus value \u2014 the multiplier contract itself is pinned in mix.test.ts)");
  assert.deepEqual(rig.sources.map((s) => s.started), [1, 1, 1, 1], "gain-only at the mirror seat too: both attract forever-loops and both 2.6 cue loops stay untouched");
  occupancy.B1 = "attract";
  manager.tick();
  assert.equal(manager.state().chains[0]!.focus, "none", "standing up disarms the layer one tick later: nobody seated, nobody 'self' (mutation: seatedVolumeId armed from the view even with no seat in it \u2014 the layer never lifts \u2014 red here)");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN * LADDER_FAR_DUCK, "and B0's gain lifts off the floor to its own rung on the same tick");
});

test("busy is not focus: \"patron-autoplay\" arms nothing \u2014 no chain touches the FOCUS_DUCK floor anywhere in its sequence, and the busy cabinet keeps sounding", () => {
  const { rig, manager, occupancy } = buildTwo("running");
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  occupancy.B0 = "patron-autoplay";
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "no seated visitor: focus neutral, B1 keeps its clear-rung full level");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN * LADDER_FAR_DUCK, "the busy cabinet still sits on its ladder rung and STILL SOUNDS (2.1's busy law, now riding the ladder)");
  const floor = ATTRACT_BASE_GAIN * FOCUS_DUCK;
  assert.ok(!b0Gain!.targets.includes(floor) && !b1Gain!.targets.includes(floor), "the focus floor appears NOWHERE in either sequence (mutation: arming focus on patron-autoplay makes B0 the seated chain, so 0.03125 lands in b1's targets \u2014 red here)");
});

test("stand-up lifts the focus floor on the SAME tick (no dwell, no timer on focus): every chain returns to its own ladder rung; the stood-from Cabinet's attract return stays the scheduler's re-arm law", () => {
  const { rig, manager, occupancy } = buildTwo("running");
  const [b0Gain, b1Gain] = gainParamsOf(rig);
  assert.ok(b0Gain !== undefined && b1Gain !== undefined);
  occupancy.B0 = "visitor-seated";
  for (let i = 0; i < LADDER_DWELL_TICKS + 5; i++) manager.tick();
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN * FOCUS_DUCK, "first prove the collapse, then stand up");
  occupancy.B0 = "attract";
  manager.tick(); // ONE tick after standing
  assert.equal(b1Gain!.targets.at(-1), ATTRACT_BASE_GAIN, "the floor is gone one tick later: focus has no hysteresis of its own (only the ladder's dwell, which B1 never left) (mutation: gating focus through advanceDwell keeps 0.03125 here \u2014 red)");
  assert.equal(b0Gain!.targets.at(-1), ATTRACT_BASE_GAIN * LADDER_FAR_DUCK, "the stood-from cabinet resumes its own rung at the audio tier; WHEN it shows attract again is the scheduler's 600-tick ATTRACT_DWELL re-arm \u2014 untouched by this story");
});

test("the manager's own occupancy-to-budget wire: a seated chain stays audible when ONLY the seated leg can wake it (AD-27's interlock over the settled view)", () => {
  const { manager, occupancy, playerKit } = buildTwo("running");
  occupancy.B0 = "visitor-seated";
  playerKit.state.yaw = math.PI; // face away: B0's cone leg fails (cos ~-0.94) and the near leg fails (dist ~12.2 > NEAR_RADIUS_M)
  manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.chains[0]!.audible, true, "awake on the seated leg alone \u2014 the manager passes the settled visitor-seated truth into computeBudget (mutation: visitorOccupied wired false in manager.ts \u2014 red here)");
  assert.equal(dbg.chains[1]!.audible, false, "the unoccupied neighbour fails all three legs at this pose: the seated flag, not the pose, is the discriminator");
});

// Code review (Story 2.2 pass 2): the rank >= NEAREST_N cut never reached
// the manager tier. Every pre-review fixture is one or two chains while
// NEAREST_N = 4, so the cut was pinned only inside budget.ts — projecting
// the AWAKE set instead of the BUDGET set into each chain (manager.ts:499
// inBudget.has -> awake.has) kept the whole suite green. Five injected
// placements on the authored back-row slots B0..B4 (authored slot
// geometry, synthetic room — the twoPlacements idiom widened): from
// ENTRY_SPAWN at yaw 0 all five are cone-awake and inside CULL_RADIUS_M,
// but the ear-distance order is B3 < B2 = B4 < B1 < B0 — exactly four
// seats, so the widest back-row machine (B0) is rank 5: awake,
// budget-silent at gain 0, its loop and colour untouched (AD-27).
const fivePlacements: readonly CabinetPlacement[] = [
  { volumeId: "cabinet-B0", slotId: "B0", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
  { volumeId: "cabinet-B1", slotId: "B1", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
  { volumeId: "cabinet-B2", slotId: "B2", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
  { volumeId: "cabinet-B3", slotId: "B3", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
  { volumeId: "cabinet-B4", slotId: "B4", title: "MOON PATROL", screenZones: { attract: "MOON PATROL", next: "NEXT", score: [] }, hue: GLOW_CYAN, marqueeHue: GLOW_MARQUEE, gameId: "moon-patrol", busy: true },
];

function buildFive(initialState: GraphState = "running") {
  const rig = createFakeGraph(initialState);
  const entryKit = makeEntry("control", 1);
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: {
      state: () => ({
        tick: 0,
        cabinets: fivePlacements.map((p) => ({ volumeId: p.volumeId, gameId: "moon-patrol", occupancy: "attract" as Occupancy, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 })),
      }),
    },
    player: playerKit.player,
    entry: entryKit.entry,
    placements: fivePlacements,
  });
  return { rig, manager, entryKit, playerKit };
}

test("the NEAREST_N rank cut through the manager's own projection: at the spawn pose with five cone-awake chains, exactly the four nearest read audible; the rank-5 chain (B0) is budget-silent at gain 0 with its loop and colour untouched (AD-27)", () => {
  const { rig, manager } = buildFive("running");
  for (let i = 0; i < 3; i++) manager.tick();
  const dbg = manager.state();
  assert.equal(dbg.chains.length, 5, "five chains from five injected placements");
  assert.ok(dbg.chains[0]!.distanceM > spawnDistTo("B1"), "fixture sanity: B0 sits FARTHEST from the spawn ear, so rank 5 comes from the authored geometry, not the cull (CULL_RADIUS_M = 25 keeps all five inside)");
  assert.equal(dbg.chains[0]!.audible, false, "rank 5 of 5: the four NEAREST_N seats go to B3/B2/B4/B1 and B0 falls out of the manager's inBudget projection while staying AWAKE (mutation: inBudget := awake.has at manager.ts:499 — B0 reads audible true and gain 0.125, red here; every earlier fixture is 1-2 chains, the cut never bit, so no other pin separates the sets)");
  for (const i of [1, 2, 3, 4]) {
    assert.equal(dbg.chains[i]!.audible, true, "the four nearer chains hold their seats (chain index " + i + ")");
  }
  const b0Gain = gainParamsOf(rig)[0]!;
  assert.ok(b0Gain.targets.every((t) => t === 0), "rank-silent is a constant gain 0 — no rung leaks through (mutation above reads 0.125 here too)");
  const b0Lowpass = rig.params.filter((p) => p.label.endsWith(".frequency"))[0]!;
  assert.ok(b0Lowpass.targets.every((t) => t === OPEN_PROFILE.lowpassHz), "the rank cut never re-colours: the lowpass never moved");
  assert.deepEqual(rig.sources.map((s) => s.started), [1, 1, 1, 1, 1, 1, 1, 1, 1, 1], "all five attract forever-loops AND five 2.6 cue loops started exactly once at build: the cut is gain-only, never a start/stop (AD-27; the scale-law census doubles at the cue subgraph, not at the actuation)");
});

test("no-cull-today on the authored room (Story 3.9 census-2): the shipped placeholders leave the SOUNDING chain audible at the full base gain, ladder clear (Design Notes 5)", () => {
  const { manager } = build("running");
  manager.tick();
  const chain = manager.state().chains[0]!;
  assert.equal(chain.audible, true, "awake (the frustum leg fires at the spawn facing) and in budget (CULL_RADIUS_M past the room diagonal, NEAREST_N above the room's chains) (mutation: CULL_RADIUS_M -> 0 or AWAKE_FRUSTUM_COS_MIN -> 1 reds here \u2014 this is the manager-tier budget pin the budget.test.ts row points at)");
  assert.equal(chain.ladderApplied, "clear", "the only SOUNDING chain samples clear: the census's second placement (galaga) builds recipe-less in this rig's fixture registry, and DW-53 keeps a recipe-less chain out of the ladder candidacy \u2014 nearestOtherM = Infinity (its shipped rung lives in the synthetic two-placement legs above)");
  assert.equal(chain.gain, ATTRACT_BASE_GAIN, "2.1's numbers stay byte-identical for the census's SOUNDING chain: the ladder and focus layers multiply by 1");
  assert.equal(chain.distanceM, spawnDistTo("B0"));
});

test("budget silence at the manager tier is gain-only: turned away past the near radius the chain reads gain 0 while its loop keeps running and its colour stays open (AD-27)", () => {
  const { rig, manager, playerKit } = build("running");
  const gainParam = rig.params.find((p) => p.label.endsWith(".gain"))!;
  const freqParam = rig.params.find((p) => p.label.endsWith(".frequency"))!;
  manager.tick();
  assert.equal(manager.state().chains[0]!.audible, true, "at spawn the ear faces the Cabinet: audible");
  playerKit.state.yaw = math.PI; // the visitor turns around: cone leg fails, near leg fails (dist ~12.2 > NEAR_RADIUS_M), nobody sits
  for (let i = 0; i < 5; i++) manager.tick();
  const chain = manager.state().chains[0]!;
  assert.equal(chain.audible, false, "no awake leg fires: asleep (mutation: NEAR_RADIUS_M -> 15 keeps it awake \u2014 red here)");
  assert.equal(chain.gain, 0, "silence is the gain multiplier, computed in the law");
  assert.equal(gainParam.targets.at(-1), 0, "and it reaches the param as a setTarget value, never as a stop");
  assert.ok(freqParam.targets.every((t) => t === OPEN_PROFILE.lowpassHz), "the lowpass never moved: budget silence never re-colours a chain");
  assert.deepEqual(rig.sources, [
    { bufferIndex: 0, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
    { bufferIndex: 1, started: 1, stopped: 0 },
  ], "the looping sources (the attract loop + one cue loop per Cabinet — Story 3.9 census-2) are neither started nor stopped by the budget (gain-only law, widened; DW-69's stop belongs to the waitCue EVENT, never a tick path)");
});

test("two Placements, one graph, still exactly one looping chain each: no new node kind anywhere (AD-7's one-graph law widened to the Story 2.2 room, and the 2.6 cue subgraph rides per-Cabinet on the SAME kinds)", () => {
  const { rig } = buildTwo("suspended");
  const placements = 2;
  assert.equal(rig.labels.sources.length, 2 * placements, "attract source + cue source per Cabinet (2.6) — and the cue BUFFER stays one per Manager (the buffers pin above)");
  assert.equal(rig.labels.lowpasses.length, placements, "still exactly one lowpass per Cabinet: the cue adds no filter kind");
  assert.equal(rig.labels.gains.length, 2 * placements + 1, "chain gain + cue gain per Cabinet PLUS exactly ONE master gain (Story 2.4) — the master is graph-wide, never per-chain");
  assert.equal(rig.labels.panners.length, 2 * placements, "speaker panner + coin-slot cue panner per Cabinet");
  assert.equal(rig.buffers.length, placements + 1, "THREE renders for two Cabinets, not four: one attract render each PLUS the ONE shared cue render — B1's cue source re-reads the same cue buffer (no per-Cabinet cue re-render; the sharing law, widened)");
  assert.equal(rig.connects.length, 7 * placements + 1, "per Cabinet: attract legs (source->lowpass, lowpass->gain, gain->panner) + cue legs (source->cue-gain, cue-gain->slot-panner) + two master legs, plus the one master->destination leg: the ladder, the focus layer, the budget, the cue, and the master add NO fifth node kind (mutation: a per-chain duck node or a cue master bypass lands here)");
});

// --- Story 2.6 (DW-67): the wait-claim cue, real kernel -> fake graph ------
// The spec's named integration tier: the REAL PatronScheduler (its own
// queue + cue law, driven straight through claimWait/drainWaitCues) feeds
// the manager through the same scheduler seam main.ts wires; the fake
// graph records the actuations. Hermetic: no wall clock, no browser.

function cueRig(initialState: GraphState) {
  const rig = createFakeGraph(initialState);
  const entryKit = makeEntry("control", 1);
  const player = createPlayerController(collisionVolumes, ENTRY_SPAWN);
  const sched = createPatronScheduler({
    seat: { takeOver: () => false, seatedAt: () => false },
    player,
    presenter: createFigurePresenter(),
  });
  sched.track({
    volumeId: "cabinet-B0",
    gameId: "moon-patrol",
    instance: { autoplay() {}, attract() {} },
    seed: 7,
    impulses: {},
  });
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: sched,
    player: { state: player.state },
    entry: entryKit.entry,
    placements: twoPlacements, // B0 tracked, B1 untracked: "moves ONLY that cabinet" needs a second chain
  });
  const gains = rig.params.filter((p) => p.label.endsWith(".gain"));
  return { rig, manager, sched, chainB0: gains[0]!, cueB0: gains[1]!, chainB1: gains[2]!, cueB1: gains[3]! };
}

test("2.6 integration (real scheduler + fake graph): a join claim moves ONLY that Cabinet's cue gain — join raises, reaffirm re-raises — and the envelope decays to 0 after exactly WAIT_CUE_WINDOW_TICKS; the attract chain and the other Cabinet's cue gain never move (AC1: diegetic coin-slot confirmation on the ONE graph, never a UI beep)", () => {
  const r = cueRig("running");
  assert.deepEqual(r.cueB0.targets, [0], "the cue gain boots silent (the cue subgraph exists at rest; gain carries the cue)");
  for (let t = 1; t <= ATTRACT_DWELL_TICKS; t++) r.sched.dispatch([], t);
  assert.equal(r.sched.playingFor("cabinet-B0"), true, "the real scheduler put a Patron on the machine (the claim's kernel context)");

  r.sched.claimWait("cabinet-B0");
  const joinCues = r.sched.drainWaitCues();
  assert.deepEqual(joinCues, [{ volumeId: "cabinet-B0", kind: "join" }], "the join rides the plain-data record to the audio slot (AD-6, main.ts glue tier)");
  for (const cue of joinCues) r.manager.waitCue(cue.volumeId);
  assert.deepEqual(r.cueB0.targets, [0, WAIT_CUE_GAIN], "the claim lands on ITS Cabinet's cue gain — the coin slot, not a UI node (this graph owns no UI surface at all)");
  assert.deepEqual(r.cueB1.targets, [0], "the other Cabinet's cue gain never moves (per-Cabinet confirmation; mutation: broadcast waitCue to every chain reds here)");
  assert.deepEqual(r.chainB0.targets, [0], "the attract chain's gain is untouched by the cue — one envelope never writes the other's param");

  r.sched.claimWait("cabinet-B0"); // sticky re-affirm (queue law pinned scheduler-side)
  const reaffirmCues = r.sched.drainWaitCues();
  assert.deepEqual(reaffirmCues, [{ volumeId: "cabinet-B0", kind: "reaffirm" }], "the repeat press re-affirms kernel-side and re-fires the confirmation");
  for (const cue of reaffirmCues) r.manager.waitCue(cue.volumeId);
  assert.deepEqual(r.cueB0.targets, [0, WAIT_CUE_GAIN, WAIT_CUE_GAIN], "join and reaffirm render the ONE identical cue — kind rides the record for 3.9, the sound never forks (Design Notes 5)");

  for (let i = 0; i < WAIT_CUE_WINDOW_TICKS - 1; i++) r.manager.tick();
  assert.equal(r.cueB0.targets.at(-1), WAIT_CUE_GAIN, "the envelope holds its window on the kernel tick");
  r.manager.tick();
  assert.deepEqual(r.cueB0.targets, [0, WAIT_CUE_GAIN, WAIT_CUE_GAIN, 0], "and decays to 0 after exactly the authored window — raise, re-raise, settle, nothing in between (gain-only forever-loop law; mutation: WAIT_CUE_WINDOW_TICKS -> huge leaves the slot stuck loud, red here)");
  assert.deepEqual(r.cueB1.targets, [0], "and the other Cabinet stayed silent through the whole window");
  // The documented no-op leg: a volume with no chain on this graph has no
  // coin slot to sound — the guard returns before touching any param.
  r.manager.waitCue("cabinet-BZ");
  assert.deepEqual(r.cueB0.targets.at(-1), 0, "waitCue on an unchained volume is the documented no-op: no chain, no actuation (mutation: dropping the chain==null guard throws here, red)");
});

test("2.6 cue while the graph is suspended (autoplay-blocked boot): nothing is audible — no listener move, no attract-chain actuation beyond the build settle — yet the envelope still TICK-decays to a quiet settle (I/O matrix suspended row; AD-3: the counter rides the kernel tick, never the audio clock)", () => {
  const r = cueRig("suspended");
  r.sched.claimWait("cabinet-B0");
  for (const cue of r.sched.drainWaitCues()) r.manager.waitCue(cue.volumeId);
  assert.deepEqual(r.cueB0.targets, [0, WAIT_CUE_GAIN], "the raise is an unconditional actuation (setMasterGain's boot-actuation precedent): the value lands on the node, the frozen context never sounds it");
  for (let i = 0; i < WAIT_CUE_WINDOW_TICKS; i++) r.manager.tick();
  assert.deepEqual(r.cueB0.targets, [0, WAIT_CUE_GAIN, 0], "the envelope still tick-decays on a silent graph — by resume time the slot is settled quiet, so a late resume never double-blips");
  assert.deepEqual(r.chainB0.targets, [0], "the mix law actuated nothing on the suspended ticks (2.1's autoplay posture byte-unchanged)");
  assert.equal(r.rig.listenerMoves.length, 0, "nothing audible: no listener move either");
});

// Story 3.7 (DW-69): the forever-loop law keeps governing the TICK path,
// but a claim is a boot-actuation-precedent EVENT — waitCue resets the cue
// loop's PHASE (stop the live source, start a fresh one on the same shared
// buffer, same cue gain) so the authored blip pair lands immediately at
// ANY prior loop phase: a late claim (after the window ran out) and a
// mid-window reaffirm both hear the whole pair, not a fragment of it.
test("DW-69: the claim resets the cue PHASE — waitCue stops the chain's live cue source and rebuilds one on the SAME shared buffer into the SAME cue gain; the attract forever-loops and the other Cabinet's cue source are never stopped, and no PCM is re-rendered (the one named exception to the forever-loop law is the claim event)", () => {
  const r = cueRig("running");
  const census = () => r.rig.sources.map((s) => [s.bufferIndex, s.started, s.stopped]);
  // Boot census (build order per chain: attract source, then cue source):
  // B0 attract (buffer 0), B0 cue (shared buffer 1), B1 attract (buffer 2),
  // B1 cue (buffer 1 again — the shared render).
  assert.deepEqual(census(), [[0, 1, 0], [1, 1, 0], [2, 1, 0], [1, 1, 0]], "boot: four forever-loop sources, nothing stopped");
  for (let t = 1; t <= ATTRACT_DWELL_TICKS; t++) r.sched.dispatch([], t);
  r.sched.claimWait("cabinet-B0");
  for (const cue of r.sched.drainWaitCues()) r.manager.waitCue(cue.volumeId);
  assert.deepEqual(
    census(),
    [[0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 1, 0], [1, 1, 0]],
    "the claim STOPS B0's live cue source (the build one, now stopped:1) and starts a FRESH one on the shared cue buffer (index 1) — the loop restarts at phase 0 so the blip pair lands immediately (mutation: drop the stop/rebuild pair in waitCue — the census stays at four rows, red here, and a claim landing mid-cycle would hear a blip fragment: no unit tier but this pin sees DW-69)",
  );
  // Late-claim leg: run the window out to the quiet settle, then claim
  // again — the previous fresh source is stopped and replaced, and the
  // envelope re-raises on the SAME cue gain.
  for (let i = 0; i < WAIT_CUE_WINDOW_TICKS; i++) r.manager.tick();
  assert.equal(r.cueB0.targets.at(-1), 0, "the window ran out: the cue gain settled to 0 (2.6's law intact)");
  r.sched.claimWait("cabinet-B0");
  for (const cue of r.sched.drainWaitCues()) r.manager.waitCue(cue.volumeId);
  assert.deepEqual(census().slice(0, 4), [[0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 1, 0]], "the attract forever-loops never stop and B1's cue source stays untouched (the exception is per-chain, per-claim)");
  assert.deepEqual(census().slice(4), [[1, 1, 1], [1, 1, 0]], "the late claim stops the previous fresh source and starts a third — every rebuild starts exactly once, always on buffer index 1 (ONE shared cue render, never re-buffered at claim)");
  assert.equal(r.rig.buffers.length, 3, "still three buffers: two attract renders + the ONE cue render — the rebuild re-reads the cue buffer, it never re-renders PCM");
  const cueGainLabel = r.cueB0.label.slice(0, -".gain".length);
  assert.equal(r.rig.connects.filter((l) => l.endsWith(`->${cueGainLabel}`)).length, 3, "boot source + both claim rebuilds connect into the SAME cue gain node — the GAIN is never rebuilt (no new node kind, no new param)");
  assert.equal(r.rig.labels.gains.length, 5, "still 2 chain gains + 2 cue gains + 1 master: the exception rebuilds a SOURCE only (the param-order census pins above stay byte-true)");
});

test("determinism twin over the two-chain walk: identical rigs with a scripted pose walk and a mid-walk seat record identical param sequences and identical debug records", () => {
  const a = buildTwo("running");
  const b = buildTwo("running");
  for (let tick = 0; tick < 40; tick++) {
    const spot = tick < 20 ? { x: ENTRY_SPAWN.x, z: ENTRY_SPAWN.z } : behindPillar1();
    if (tick === 25) {
      a.occupancy.B0 = "visitor-seated";
      b.occupancy.B0 = "visitor-seated";
    }
    for (const kit of [a, b]) {
      kit.playerKit.state.x = spot.x;
      kit.playerKit.state.z = spot.z;
      kit.manager.tick();
    }
  }
  const sequences = (kit: ReturnType<typeof buildTwo>) => kit.rig.params.map((p) => [p.label, p.targets.slice()] as const);
  assert.deepEqual(sequences(a), sequences(b), "budget + ladder + focus + occlusion compose to the same numbers twice (no clock, no hidden order)");
  assert.deepEqual(a.rig.connects, b.rig.connects);
  assert.deepEqual(JSON.stringify(a.manager.state()), JSON.stringify(b.manager.state()), "the debug records (distances, tiers, audible flags) replay identically too");
});

test("the manager mutates no kernel state on the two-chain budget path either (AD-23: placements, occupancy, pose, volumes, recipe all stay read-only)", () => {
  const stableScheduler = {
    state: () => ({
      tick: 0,
      cabinets: [
        { volumeId: "cabinet-B0", gameId: "moon-patrol", occupancy: "patron-autoplay" as Occupancy, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 },
        { volumeId: "cabinet-B1", gameId: "moon-patrol", occupancy: "attract" as Occupancy, runCount: 1, lastSeed: 7, queue: [], rearmTick: 0 },
      ],
    }),
  };
  const rig = createFakeGraph("running");
  const entryKit = makeEntry("control", 1);
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: stableScheduler,
    player: playerKit.player,
    entry: entryKit.entry,
    placements: twoPlacements,
  });
  // Behind pillar-1: the ticks ride the raycast, the occlusion dwell, the
  // budget, both ladder chains, and the actuation path in one sweep.
  const spot = behindPillar1();
  playerKit.state.x = spot.x;
  playerKit.state.z = spot.z;
  const before = {
    scheduler: JSON.stringify(stableScheduler.state()),
    player: JSON.stringify(playerKit.state),
    entryState: JSON.stringify(entryKit.entry.state()),
    entryPose: JSON.stringify(entryKit.entry.pose()),
    volumes: JSON.stringify(collisionVolumes),
    placements: JSON.stringify(twoPlacements),
    recipe: JSON.stringify(registry[0]!.attractSound),
  };
  for (let i = 0; i < DWELL_TICKS + 5; i++) manager.tick();
  assert.equal(JSON.stringify(stableScheduler.state()), before.scheduler, "occupancy is scheduler-owned: the manager reads state() and writes nothing back (AD-23)");
  assert.equal(JSON.stringify(playerKit.state), before.player, "the listener pose is player-owned: the budget measures it, never touches it");
  assert.equal(JSON.stringify(entryKit.entry.state()), before.entryState, "the beat state is entry-owned");
  assert.equal(JSON.stringify(entryKit.entry.pose()), before.entryPose, "the beat pose is entry-owned");
  assert.equal(JSON.stringify(collisionVolumes), before.volumes, "the authored volume list is read, never edited");
  assert.equal(JSON.stringify(twoPlacements), before.placements, "the injected placement list is read, never edited (the 2.0 continuity line, widened)");
  assert.equal(JSON.stringify(registry[0]!.attractSound), before.recipe, "the registry recipe is data: the synth renders it, nothing writes into it");
});

test("AD-3: no wall-clock identifiers in core/audio; the audio clock stays confined to the labelled adapter", () => {
  // READDIR, not a hand-list: a hand-picked four files would silently stop
  // covering the scan the moment a fifth lands under core/audio/ (Story
  // 2.2's focus-mix does). The pin enumerates the live source set and
  // pins it non-empty; new sources join the wall-clock scan for free.
  const files = readdirSync(path.join(REPO, "core", "audio"))
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
    .sort();
  assert.ok(files.includes("manager.ts") && files.includes("budget.ts") && files.length >= 5, "the enumeration sees the real sources, Story 2.2's budget.ts enrolled automatically (AD-3 scan covers the new pure module for free)");
  for (const file of files) {
    const src = readFileSync(path.join(REPO, "core", "audio", file), "utf8")
      .replace(/\/\/[^\n]*/g, "")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    for (const banned of [/\bDate\b/, /\bperformance\b/, /Math\.random/]) {
      assert.ok(!banned.test(src), `${file} carries no wall-clock identifier ${String(banned)}`);
    }
    for (const host of [/AudioContext/, /webkitAudioContext/, /OfflineAudioContext/, /\bdocument\b/, /\bwindow\b/]) {
      assert.ok(!host.test(src), `${file} names no host interface/DOM surface ${String(host)}`);
    }
    const clockReads = src.match(/currentTime/g) ?? [];
    if (file === "manager.ts") {
      // Exactly the labelled adapter trio: the RawContext clock field, the
      // param-wrapper stamp, and the listener stamp. Anywhere else (or a
      // fourth read) would widen the clock's reach past the one boundary
      // Design Notes item 8 labels.
      assert.equal(clockReads.length, 3, `${file}: the audio clock appears only at its three labelled adapter sites`);
    } else {
      assert.equal(clockReads.length, 0, `${file}: the law path never sees time`);
    }
  }
});

// --- Story 3.6 (the one-geometry-source law reaches the audio tier) ---------
// The shell-keyed cue-panner pose has no stand-up sibling that could catch a
// sit-down regression: every other rig in this suite omits cabinetType (the
// stand-up default). This leg injects a B1 sit-down placement and pins the
// panner positions to the SITDOWN shell's own geometry.
test("Story 3.6: an injected sit-down placement's cue panner sits at the SITDOWN shell's closed coin-slot pose, not the stand-up one — the one-geometry-source law reaches the audio tier (mutation: drop the cabinetType argument from manager.ts's placementGeometry/coinDoorPoseFor calls — B1's pair lands on the stand-up front plane/slot pose and the deepEqual reddens while every stand-up rig stays green)", () => {
  const placements: readonly CabinetPlacement[] = [
    twoPlacements[0]!,
    { ...twoPlacements[1]!, cabinetType: "sit-down" },
  ];
  const rig = createFakeGraph("suspended");
  const entryKit = makeEntry("control", 1);
  const playerKit = makePlayer();
  createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeSchedulerTwo({ B0: "attract", B1: "attract" }),
    player: playerKit.player,
    entry: entryKit.entry,
    placements,
  });
  const b0c = placementGeometry("B0").center;
  const b0Slot = coinDoorPoseFor(placementGeometry("B0"), false).slot;
  const b1g = placementGeometry("B1", "sit-down");
  const b1Slot = coinDoorPoseFor(b1g, false, "sit-down").slot;
  const b1StandupSlot = coinDoorPoseFor(placementGeometry("B1"), false).slot;
  assert.notDeepEqual(b1Slot, b1StandupSlot, "the two shells' closed-slot poses genuinely differ (frontOffset 0.05 vs 0.30 moves the front plane, the sit-down slot rides centerY 0.54 not 0.58) — the pin below can only land on the sit-down one");
  assert.deepEqual(rig.pannerPositions, [
    { x: b0c.x, y: SPEAKER_HEIGHT_M, z: b0c.z },
    { x: b0Slot.x, y: b0Slot.y, z: b0Slot.z },
    { x: b1g.center.x, y: SPEAKER_HEIGHT_M, z: b1g.center.z },
    { x: b1Slot.x, y: b1Slot.y, z: b1Slot.z },
  ], "panner creation order: B0's attract+cue pair byte-identical to the 2.6 law, B1's pair keyed off its shell — the claim confirmation lands at the sit-down coin slot (UX-DR25, per shell)");
});

// --- Story 3.17 (FR-4/AD-27): the banter line cue ---------------------------
// The third rung of the same forever-loop law: a painted dialogue line
// sounds a short synthesized pair AT THE SIGN's pose (AD-27: the cue is
// inside the awake set's graph, positioned where the print is). The
// subgraph is option-gated on the banterGain getter (the focusStrength
// precedent) — every rig above omits it and keeps its pre-3.17 graph
// shape byte-unchanged; these legs wire it and pin the cue law.

function banterRig(initialState: GraphState, banterGain: () => number) {
  const rig = createFakeGraph(initialState);
  const entryKit = makeEntry("control", 1);
  const playerKit = makePlayer();
  const manager = createAudioManager({
    graph: rig.graph,
    registry,
    scheduler: makeSchedulerTwo({ B0: "patron-autoplay", B1: "attract" }),
    player: playerKit.player,
    entry: entryKit.entry,
    placements: twoPlacements,
    banterGain,
  });
  const gains = rig.params.filter((p) => p.label.endsWith(".gain"));
  // Per-chain build order widened by 3.17: chain gain, cue gain, BANTER
  // gain — then the master last (the param-order census law holds).
  return {
    rig,
    manager,
    chainB0: gains[0]!,
    cueB0: gains[1]!,
    banterB0: gains[2]!,
    chainB1: gains[3]!,
    cueB1: gains[4]!,
    banterB1: gains[5]!,
  };
}

test("3.17 graph shape: wiring banterGain adds ONE banter subgraph per Cabinet (loop source / sign-gain / sign-panner) on ONE shared rendered buffer — the panner lands on the banter SIGN's census pose (AD-27: the cue sounds where the print is) — and the SAME rig without the getter keeps its pre-3.17 graph byte-unchanged (option-gated idiom)", () => {
  const plain = buildTwo("suspended");
  const wired = banterRig("suspended", () => 0.7 * BANTER_CUE_GAIN);
  assert.equal(plain.rig.labels.gains.length, 5, "pre-3.17 rig (no banterGain getter): 2 chain + 2 cue + 1 master — every rig above in this file keeps its exact shape");
  assert.equal(wired.rig.labels.gains.length, 7, "wired rig adds exactly ONE gain per Cabinet (no fourth envelope kind, no per-line node)");
  assert.equal(plain.rig.labels.sources.length, 4, "pre-3.17 sources: attract + cue per Cabinet");
  assert.equal(wired.rig.labels.sources.length, 6, "+1 forever-loop banter source per Cabinet (the same forever-loop law one rung over)");
  assert.equal(plain.rig.buffers.length, 3, "pre-3.17 renders: 2 attract + 1 shared cue");
  assert.equal(wired.rig.buffers.length, 4, "exactly ONE extra render for BOTH banter sources: the shared banter buffer (mutation: per-Cabinet banter renders red here)");
  const banterBuffer = wired.rig.buffers[2]!;
  assert.equal(banterBuffer.sampleRate, BANTER_CUE.sampleRate, "the banter buffer is the authored BANTER_CUE recipe rendered at its own rate");
  const census = () => wired.rig.sources.map((s) => [s.bufferIndex, s.started, s.stopped]);
  assert.deepEqual(
    census(),
    [[0, 1, 0], [1, 1, 0], [2, 1, 0], [3, 1, 0], [1, 1, 0], [2, 1, 0]],
    "build order per chain: attract, cue, banter — both banter sources read buffer index 2 (ONE shared render, created in the FIRST sign-bearing chain; B1's own attract render lands at index 3)",
  );
  // AD-27: the sign-side panner at the sign census pose (the same
  // banterSignSurfaces list main.ts's mesh loop reads).
  const signB0 = banterSignSurfaces.find((s) => s.volumeId === "cabinet-B0")!;
  const signB1 = banterSignSurfaces.find((s) => s.volumeId === "cabinet-B1")!;
  assert.deepEqual(wired.rig.pannerPositions[2], signB0.position, "B0's banter panner sits AT THE SIGN (position taken from the census, not re-derived at the audio tier)");
  assert.deepEqual(wired.rig.pannerPositions[5], signB1.position, "B1's banter panner likewise (the census join, not the coin slot — the cue is where the words are)");
  assert.deepEqual(wired.banterB0.targets, [0], "the banter gain boots silent: the subgraph exists at rest, the cue carries the level");
});

test("3.17 the cue LEVEL rides the banterGain getter FRESH per cue (UX-DR14 live-apply): gain = row x BANTER_CUE_GAIN read at fire time (a row commit lands on the NEXT painted line with no rebuild), row 0 lands silence EXACTLY (the mute law), the envelope holds BANTER_CUE_WINDOW_TICKS then settles to 0 on the kernel tick — and the cue never leaves its Cabinet", () => {
  let row = 0.5;
  const r = banterRig("running", () => row * BANTER_CUE_GAIN);
  r.manager.banterCue("cabinet-B0");
  assert.deepEqual(r.banterB0.targets, [0, 0.5 * BANTER_CUE_GAIN], "the cue raises to the getter's product at fire time (the settings resolver's row x ceiling — the manager holds no policy of its own)");
  assert.deepEqual(r.banterB1.targets, [0], "the other Cabinet's sign stays silent (per-Cabinet cue; mutation: broadcast reds here)");
  assert.deepEqual(r.cueB0.targets, [0], "the wait-cue envelope is a different param — one cue never writes the other's gain");
  row = 0.25;
  r.manager.banterCue("cabinet-B0"); // mid-window re-fire (the per-line edge fires per PAINTED line)
  assert.deepEqual(r.banterB0.targets, [0, 0.5 * BANTER_CUE_GAIN, 0.25 * BANTER_CUE_GAIN], "getter read FRESH at every cue — the value changed mid-window with no graph rebuild (live-apply: a slider commit lands on the next line, no reload)");
  const gainLabel = r.banterB0.label.slice(0, -".gain".length);
  assert.equal(r.rig.connects.filter((l) => l.endsWith(`->${gainLabel}`)).length, 3, "boot source + both cue rebuilds connect into the SAME gain node (the gain is never rebuilt — the param census above stays true)");
  row = 0;
  r.manager.banterCue("cabinet-B0");
  assert.equal(r.banterB0.targets.at(-1), 0, "row 0 = silence EXACTLY (UX-DR9 mute law — and the banter SIGN keeps painting; the paint law lives at the surfaces tier and never consults audio)");
  const settled = r.banterB0.targets.length;
  for (let i = 0; i < BANTER_CUE_WINDOW_TICKS - 1; i++) r.manager.tick();
  assert.equal(r.banterB0.targets.length, settled, "the envelope holds its authored window (30 ticks = 0.5 s, shorter than the 0.6 s loop so the whole pair fits) on the kernel tick");
  r.manager.tick();
  assert.deepEqual(r.banterB0.targets.slice(-2), [0, 0], "and the window-expiry write settles the gain to 0 exactly once (mutation: no expiry write leaves the sign side loud forever, red here)");
  for (let i = 0; i < 10; i++) r.manager.tick();
  assert.equal(r.banterB0.targets.length, settled + 1, "settled means SETTLED: further ticks actuate nothing");
  r.manager.banterCue("cabinet-BZ"); // unchained volume: documented no-op
  assert.equal(r.banterB0.targets.length, settled + 1, "no chain, no actuation");
});

test("3.17 DW-69 twin for the banter cue: banterCue stops the live banter source and rebuilds on the SHARED banter buffer into the SAME gain (the blip pair lands at phase 0 inside the 30-tick window), the attract loops and the cue sources are never touched, no PCM re-renders — and on a suspended graph the raise still lands while the envelope still tick-decays to a quiet settle (AD-3: kernel tick, not the audio clock)", () => {
  const r = banterRig("running", () => BANTER_CUE_GAIN);
  const census = () => r.rig.sources.map((s) => [s.bufferIndex, s.started, s.stopped]);
  r.manager.banterCue("cabinet-B0");
  assert.deepEqual(
    census(),
    [[0, 1, 0], [1, 1, 0], [2, 1, 1], [3, 1, 0], [1, 1, 0], [2, 1, 0], [2, 1, 0]],
    "B0's boot banter source stopped:1, a FRESH one started on shared buffer 2 — the phase reset (an old loop mid-cycle would play a fragment of the pair; mutation: drop stop/rebuild and this census stays 6 rows, red here)",
  );
  assert.equal(r.rig.buffers.length, 4, "still ONE banter render — the rebuild re-reads the buffer, it never re-renders PCM (AD-7 asset law)");
  assert.deepEqual(census().slice(0, 2), [[0, 1, 0], [1, 1, 0]], "the attract forever-loop and the cue source are untouched (the DW-69 exception is per-subgraph, per-cue)");
  // Suspended twin: raise lands (boot-actuation precedent), nothing is
  // audible, the envelope still decays on the kernel tick.
  const s = banterRig("suspended", () => BANTER_CUE_GAIN);
  s.manager.banterCue("cabinet-B0");
  assert.deepEqual(s.banterB0.targets, [0, BANTER_CUE_GAIN], "the raise actuates unconditionally on a frozen context");
  for (let i = 0; i < BANTER_CUE_WINDOW_TICKS; i++) s.manager.tick();
  assert.deepEqual(s.banterB0.targets, [0, BANTER_CUE_GAIN, 0], "the envelope still tick-decays to a quiet settle (a late resume never double-blips)");
  assert.equal(s.rig.listenerMoves.length, 0, "nothing audible on the suspended graph");
});
