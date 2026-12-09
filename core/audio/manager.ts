// Story 2.1 (AD-7/AD-15): the Core Audio Manager — the ONE supervisor-
// wrapped system that owns the WebAudio graph (the loop runs it after
// patrons/seat). Games supply attract-loop RECIPE data through the
// registry; they never build a node — this module is the only code in the
// repo that names WebAudio node factories (the L0 lint bans every
// AudioContext reference in both plugin halves).
//
// Law path (tick): listener pose -> occlusionIds (occlusion.ts) + planar
// distances to each chain's speaker + one computeBudget call (budget.ts:
// the awake set and the nearest-N selection, Story 2.2) -> mixStep (mix.ts,
// fed plain numbers/flags — the law still never sees the listener pose,
// only manager-measured distances and booleans) -> setTarget on each
// chain's gain + lowpass. Actuation stays gain + lowpass only: budget,
// ladder, and focus are gain-only — no start/stop churn, no new nodes. The
// ONE named exception is DW-69's wait-claim cue phase reset: at CLAIM (a
// boot-actuation-precedent event, never the tick law) the cue source is
// stopped and a fresh one built from the same shared buffer, so the blip
// pair lands immediately at any loop phase. The
// law path sees NO time at all: the injected AudioGraph seam hands out param
// handles whose setTarget(value) is stamped at the audio clock inside the
// labelled adapter below (AD-3 exemption, Design Notes item 8 — an audio
// clock, not a wall clock; no Date/performance anywhere in core/audio/).
//
// Autoplay law: the injected context may report "suspended" (browsers
// block un-gestured audio). While suspended the room, the beat, and the
// visuals run untouched, nothing is audible, and NO param is actuated;
// each wired gesture calls requestResume() — one attempt per gesture,
// rejections swallowed, retried by the next gesture, never a timer.

import { EYE_HEIGHT, type PlayerController } from "../player.ts";
import type { EntrySequence } from "../entry.ts";
import type { Occupancy, PatronScheduler } from "../patrons/scheduler.ts";
import { collisionVolumes, type CollisionVolume } from "../room/collision-volumes.ts";
import { cabinetPlacements, coinDoorPoseFor, placementGeometry, type CabinetPlacement } from "../room/cabinets.ts";
import type { AttractSound, GameRegistryEntry } from "../contract/wrapper.ts";
import { PANNER_TUNING, SPEAKER_HEIGHT_M as SPEAKER_HEIGHT_TUNING, SMOOTHING_S as SMOOTHING_TUNING, WAIT_CUE_GAIN as WAIT_CUE_GAIN_TUNING, WAIT_CUE_WINDOW_TICKS as WAIT_CUE_WINDOW_TUNING, BANTER_CUE_GAIN as BANTER_CUE_GAIN_TUNING, BANTER_CUE_WINDOW_TICKS as BANTER_CUE_WINDOW_TUNING } from "../tuning.ts";
import { banterSignSurfaces } from "../room/banter-signs.ts";
import { occlusionIds, type RayPoint } from "./occlusion.ts";
import { computeBudget } from "./budget.ts";
import { earOf } from "../wake.ts";
import {
  FOCUS_STRENGTH_NEUTRAL,
  INITIAL_DWELL,
  INITIAL_LADDER_DWELL,
  OPEN_PROFILE,
  mixStep,
  type DwellState,
  type FocusLayer,
  type MixTarget,
} from "./mix.ts";
import { renderAttractLoop } from "./synth.ts";

// --- The injected graph seam (scene.ts's structural-injection idiom) -------
// These interfaces name NO host type: the fake rig injects the same shape
// the browser adapter below produces from a real AudioContext. The manager
// law path never reads a clock through this seam.

export interface AudioParamHandle {
  /** Stamp-and-ramp to value; WHEN is the adapter's clock concern. */
  setTarget(value: number): void;
}
export interface AudioNodeHandle {
  connect(target: AudioNodeHandle): void;
}
export interface AudioBufferHandle {
  write(samples: Float32Array): void;
}
export interface AudioSourceHandle extends AudioNodeHandle {
  start(): void;
  /** DW-69 (3.7): the wait-claim cue's phase reset — a claim stops the
   * live cue source so a fresh one (same shared buffer) restarts at phase
   * 0 and the blip pair lands immediately. The ONLY stop in the repo:
   * the attract sources never churn (the forever-loop law). */
  stop(): void;
}
export interface AudioLowpassHandle extends AudioNodeHandle {
  frequency: AudioParamHandle;
}
export interface AudioGainHandle extends AudioNodeHandle {
  gain: AudioParamHandle;
}
export interface AudioPannerHandle extends AudioNodeHandle {
  setPosition(x: number, y: number, z: number): void;
}
export interface PannerSetup {
  panningModel: "HRTF" | "equalpower";
  distanceModel: "linear" | "inverse" | "exponential";
  refDistance: number;
  maxDistance: number;
  rolloffFactor: number;
}
// Mirrors AudioContextState ("interrupted" is the iOS interruption state:
// blocked like suspended, recoverable by a gesture like suspended).
export type GraphState = "suspended" | "running" | "closed" | "interrupted";
export interface AudioGraph {
  state(): GraphState;
  resume(): Promise<void>;
  createBuffer(sampleCount: number, sampleRate: number): AudioBufferHandle;
  createLoopSource(buffer: AudioBufferHandle): AudioSourceHandle;
  createLowpass(): AudioLowpassHandle;
  createGain(): AudioGainHandle;
  createPanner(setup: PannerSetup): AudioPannerHandle;
  /** Move the ONE listener (the visitor's ear) to this tick's listener
   * pose: HRTF and the authored distance model attenuate against THIS
   * point, so the listener carries the positional change (the sources
   * stay fixed at their speakers). */
  setListenerPosition(x: number, y: number, z: number): void;
  readonly destination: AudioNodeHandle;
}

/** Speaker mounting height, metres above the floor — tuning.ts row (3.7
 * final, law-shape): every Cabinet's attract source sits here. */
export const SPEAKER_HEIGHT_M = SPEAKER_HEIGHT_TUNING;

/** Authored panner law (AC "HRTF + authored distance model") — the 3.7
 * finals live in core/tuning.ts (PANNER_TUNING); this is the re-export the
 * fake rig deepEqual pins. */
export const PANNER_SETUP: PannerSetup = PANNER_TUNING;

/** setTargetAtTime time-constant, seconds — tuning.ts row (law-shape):
 * param moves are smoothed so occupancy re-arms and occlusion flips never
 * step-click. */
export const SMOOTHING_S = SMOOTHING_TUNING;

// --- Story 2.6 (DW-67): the wait-claim confirmation, diegetic only --------
// The E-press claim is confirmed by this cue AT THE COIN SLOT (UX-DR25:
// never a UI beep, floating text, or pose). It is authored RECIPE data —
// the same plain-data footing as every attract loop — rendered through
// the SAME renderAttractLoop synth, and it rides the SAME forever-loop
// law as every attract chain (AD-27): one looping source per Cabinet,
// always started at build, GAIN carrying the whole cue (AD-6/AD-25
// fixture→event→Manager confirmation idiom, AD-7 one graph).

/** The authored era coin-slot cue: two short square blips — the cabinet
 * accepting a wait claim. The SHAPE (recipe-rendered, one shared buffer)
 * is the law. Window shorter than the loop (0.75 s < 0.9 s) means at most
 * ONE blip pair can sound per claim; DW-69's claim-time phase reset (the
 * cue source is stopped and rebuilt from the shared buffer at every claim)
 * pins the pair's landing inside the window at any prior loop phase — the
 * immediacy witness is the late-claim pin in manager.test.ts. */
export const WAIT_CLAIM_CUE: AttractSound = {
  sampleRate: 22050,
  loopSeconds: 0.9,
  wave: "square",
  gain: 1,
  notes: [
    { start: 0.03, end: 0.1, freq: 1560, amp: 0.9 },
    { start: 0.16, end: 0.23, freq: 1180, amp: 0.8 },
  ],
};

/** The cue envelope's gain-node level (join and reaffirm render ONE
 * identical cue — kind rides the kernel record for 3.9 consumers).
 * tuning.ts row (3.7 final, law-shape; the envelope pins bind this name). */
export const WAIT_CUE_GAIN = WAIT_CUE_GAIN_TUNING;

/** Cue envelope window, kernel ticks (AD-3: tick-derived, never wall
 * clock): 45 ticks = 0.75 s at 60 Hz, shorter than the 0.9 s cue loop so
 * at most ONE blip pair can sound per claim — and with DW-69's claim-time
 * phase reset the pair always lands inside this window. The envelope DECAYS
 * on the tick even while the graph is suspended (the silent-graph law's
 * twin: nothing is audible, the param still settles to 0). tuning.ts row
 * (3.7 final, law-shape). */
export const WAIT_CUE_WINDOW_TICKS = WAIT_CUE_WINDOW_TUNING;

// --- Story 3.17 (FR-4/AD-27): the banter line cue --------------------------
// The same diegetic rule as the wait-claim cue, one rung softer: when a
// banter line STARTS painting on a Cabinet's sign, a short synthesized
// pair sounds AT THE SIGN (AD-7 one graph, AD-27 inside the awake set) —
// the "someone is talking over there" ear-hint that makes the print
// findable without looking at it. Same footing as WAIT_CLAIM_CUE: authored
// RECIPE data, the shared renderAttractLoop synth, one shared buffer per
// Manager, forever-loop source per Cabinet, GAIN carrying the cue, and the
// DW-69 phase reset landing the pair immediately at any loop phase. The
// per-LINE law (3.17 review BH1): the cue re-arms when a line STARTS
// painting — never per drained record, never once per drain. The level
// rides the banterVolume Settings row FRESH per cue (UX-DR9 live-apply,
// row 0 = silence exactly); the window row lives in tuning.ts.

/** The authored sign-side line cue: two short soft blips, a step down from
 * the coin-slot claim pair (sign print is decoration; a claim is
 * transaction). loopSeconds 0.6 s > the 30-tick (0.5 s) window, so at most
 * ONE pair can sound per painted line (the wait-cue math, kept). */
export const BANTER_CUE: AttractSound = {
  sampleRate: 22050,
  loopSeconds: 0.6,
  wave: "triangle",
  gain: 1,
  notes: [
    { start: 0.02, end: 0.08, freq: 880, amp: 0.6 },
    { start: 0.12, end: 0.17, freq: 660, amp: 0.45 },
  ],
};

/** Cue gain ceiling (the row scales it): gain-node level =
 * banterVolume(row 0..1) x THIS, so row 0 is silence and row 1 lands the
 * shipped ceiling. tuning.ts row (law-shape; gain pins bind this name). */
export const BANTER_CUE_GAIN = BANTER_CUE_GAIN_TUNING;

/** Cue envelope window, kernel ticks: shorter than the 0.6 s loop (the
 * one-pair law), tick-decayed even while the graph is suspended (the
 * silent-graph twin law, kept). tuning.ts row (law-shape). */
export const BANTER_CUE_WINDOW_TICKS = BANTER_CUE_WINDOW_TUNING;

// --- The browser adapter: the ONLY repo code touching node factories ------
// Raw structural shape (no host interface named); a real AudioContext
// satisfies it as-is, and core/main.ts injects `new AudioContext()` here
// at the single construction site.

export interface RawParam {
  setTargetAtTime(target: number, startTime: number, timeConstant: number): unknown;
  value: number;
}
export interface RawNode {
  connect(destination: RawNode): unknown;
}
export interface RawAudioBuffer {
  getChannelData(channel: number): Float32Array;
}
export interface RawSource extends RawNode {
  buffer: RawAudioBuffer | null;
  loop: boolean;
  start(): void;
  stop(): void;
}
export interface RawFilter extends RawNode {
  frequency: RawParam;
  type: string;
}
export interface RawGain extends RawNode {
  gain: RawParam;
}
export interface RawPanner extends RawNode {
  positionX: RawParam;
  positionY: RawParam;
  positionZ: RawParam;
  panningModel: string;
  distanceModel: string;
  refDistance: number;
  maxDistance: number;
  rolloffFactor: number;
}
export interface RawParamTriple {
  positionX: RawParam;
  positionY: RawParam;
  positionZ: RawParam;
}
export interface RawContext {
  state: GraphState;
  // The audio clock (AD-3's sanctioned boundary, Design Notes item 8):
  // the sites inside this adapter are the only place WebAudio time
  // enters the graph — every param write is stamped THERE, so the law
  // path never sees time.
  currentTime: number;
  // The one real listener: the ear the panners attenuate against.
  listener: RawParamTriple;
  resume(): Promise<void>;
  destination: RawNode;
  createBuffer(numberOfChannels: number, length: number, sampleRate: number): RawAudioBuffer;
  createBufferSource(): RawSource;
  createBiquadFilter(): RawFilter;
  createGain(): RawGain;
  createPanner(): RawPanner;
}

interface WrappedNode {
  rawNode: RawNode;
}
interface WrappedBuffer {
  rawBuffer: RawAudioBuffer;
}

function rawNodeOf(handle: AudioNodeHandle): RawNode {
  const w = handle as Partial<WrappedNode>;
  if (w.rawNode === undefined) throw new TypeError("audio graph handle did not come from this adapter");
  return w.rawNode;
}

/** Wrap a real (or shadowed) AudioContext into the injected seam. */
export function createWebAudioGraph(ctx: RawContext): AudioGraph {
  const wrapParam = (p: RawParam): AudioParamHandle => ({
    // An audio-clock stamp (labelled above at the RawContext clock field):
    // setTargetAtTime needs a start time; the seam deliberately hides it
    // from the law path. The listener stamp below shares the boundary —
    // the adapter is the story's one labelled clock site.
    setTarget: (value: number) => {
      p.setTargetAtTime(value, ctx.currentTime, SMOOTHING_S);
    },
  });
  const nodeHandle = (rawNode: RawNode): AudioNodeHandle & WrappedNode => ({
    rawNode,
    connect: (target: AudioNodeHandle) => {
      rawNode.connect(rawNodeOf(target));
    },
  });
  return {
    state: () => ctx.state,
    resume: () => ctx.resume(),
    createBuffer: (sampleCount: number, sampleRate: number) => {
      const buffer = ctx.createBuffer(1, sampleCount, sampleRate);
      return {
        rawBuffer: buffer,
        write: (samples: Float32Array) => {
          buffer.getChannelData(0).set(samples);
        },
      } satisfies AudioBufferHandle & WrappedBuffer;
    },
    createLoopSource: (buffer: AudioBufferHandle) => {
      const source = ctx.createBufferSource();
      source.buffer = (buffer as Partial<WrappedBuffer>).rawBuffer ?? null;
      source.loop = true; // the attract source is a forever-loop, not a one-shot
      const handle = nodeHandle(source);
      return Object.assign(handle, { start: () => source.start(), stop: () => source.stop() }) as AudioSourceHandle & WrappedNode;
    },
    createLowpass: () => {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      const handle = nodeHandle(filter);
      return Object.assign(handle, { frequency: wrapParam(filter.frequency) }) as AudioLowpassHandle & WrappedNode;
    },
    createGain: () => {
      const gainNode = ctx.createGain();
      const handle = nodeHandle(gainNode);
      return Object.assign(handle, { gain: wrapParam(gainNode.gain) }) as AudioGainHandle & WrappedNode;
    },
    createPanner: (setup: PannerSetup) => {
      const panner = ctx.createPanner();
      panner.panningModel = setup.panningModel;
      panner.distanceModel = setup.distanceModel;
      panner.refDistance = setup.refDistance;
      panner.maxDistance = setup.maxDistance;
      panner.rolloffFactor = setup.rolloffFactor;
      const handle = nodeHandle(panner);
      return Object.assign(handle, {
        setPosition: (x: number, y: number, z: number) => {
          // Panner positions are set ONCE at chain build; the listener
          // moves (the context listener follows the ear), not the sources.
          panner.positionX.value = x;
          panner.positionY.value = y;
          panner.positionZ.value = z;
        },
      }) as AudioPannerHandle & WrappedNode;
    },
    setListenerPosition: (x: number, y: number, z: number) => {
      // The same labelled audio-clock boundary (one read, three writes):
      // the ear moves, the speakers stay put.
      const now = ctx.currentTime;
      ctx.listener.positionX.setTargetAtTime(x, now, SMOOTHING_S);
      ctx.listener.positionY.setTargetAtTime(y, now, SMOOTHING_S);
      ctx.listener.positionZ.setTargetAtTime(z, now, SMOOTHING_S);
    },
    destination: nodeHandle(ctx.destination),
  };
}

/** The blocked-audio fallback graph: an insecure origin (plain http)
 * has no AudioContext global at all, and a real construction can throw
 * (hardware, policy). Either way the room must survive with the sound
 * simply absent (AD-15 posture, the autoplay matrix row's law) — every
 * handle is inert and the state never leaves "suspended", so the law
 * path actuates nothing and no gesture can resurrect this graph. */
export function createSilentGraph(): AudioGraph {
  const noopParam: AudioParamHandle = { setTarget: () => {} };
  const noopNode: AudioNodeHandle = { connect: () => {} };
  return {
    state: () => "suspended",
    resume: () => Promise.resolve(),
    createBuffer: () => ({ write: () => {} }),
    createLoopSource: () => ({ connect: () => {}, start: () => {}, stop: () => {} }),
    createLowpass: () => ({ connect: () => {}, frequency: noopParam }),
    createGain: () => ({ connect: () => {}, gain: noopParam }),
    createPanner: () => ({ connect: () => {}, setPosition: () => {} }),
    setListenerPosition: () => {},
    destination: noopNode,
  };
}

// --- The manager -----------------------------------------------------------

export interface AudioManagerOptions {
  graph: AudioGraph;
  registry: readonly GameRegistryEntry[];
  /** The occupancy source: the scheduler's plain-data cabinet view. */
  scheduler: Pick<PatronScheduler, "state">;
  player: Pick<PlayerController, "state">;
  /** Pre-control the entry beat owns the ear; from control on, the
   * player does (same handover rule the presenter follows). */
  entry: Pick<EntrySequence, "pose" | "state">;
  placements?: readonly CabinetPlacement[];
  volumes?: readonly CollisionVolume[];
  /** Story 2.4: live getter for the focus-mix strength (settings row,
   * 0..1; core/settings.ts `focusStrength` resolves the stored 0..100).
   * Read fresh per chain-tick so a slider commit lands on the next tick;
   * absent = FOCUS_STRENGTH_NEUTRAL (2.2's exact floor). */
  focusStrength?: () => number;
  /** Story 3.17 (UX-DR9): live getter for the banter cue GAIN — the
   * settings resolver's product (banterVolume row 0..1 x tuning's
   * BANTER_CUE_GAIN ceiling, core/settings.ts `banterGain`). Read FRESH
   * per cue (live-apply: a slider commit lands on the NEXT painted line,
   * no rebuild); row 0 resolves to silence exactly. Absent (a pre-3.17
   * rig) the banter subgraph is never BUILT at all — the chain gate below
   * refuses the whole subgraph, so the in-gain fallback is defensive only. */
  banterGain?: () => number;
}

interface Chain {
  volumeId: string;
  gameId: string;
  hasRecipe: boolean;
  /** The panner-fixed source point (authored speaker position) — the
   * distance/budget target point. */
  speaker: RayPoint;
  gainNode: AudioGainHandle;
  lowpassNode: AudioLowpassHandle;
  /** Story 2.6 (DW-67): the cue subgraph's gain node — 0 at rest; the
   * waitCue() envelope raises it, the tick law returns it to 0 at window
   * expiry. The cue's panner is build-fixed (the forever-loop law: gain,
   * not start/stop, carries the STATE change). DW-69 adds the one named
   * exception: the chain carries its live cue SOURCE so a claim can reset
   * the phase — stop + rebuild from the shared buffer — and the pair
   * lands immediately at any prior loop phase. */
  cueGainNode: AudioGainHandle;
  /** The chain's live cue source (rebuilt at every waitCue, DW-69). */
  cueSource: AudioSourceHandle;
  /** Kernel ticks left in this claim's cue envelope (0 = quiet). */
  cueTicksLeft: number;
  /** Story 3.17: the banter line cue subgraph — same forever-loop shape,
   * mounted at the Cabinet's banter SIGN pose (the sound lands where the
   * print is); gain = row x BANTER_CUE_GAIN fresh per cue. NULL when the
   * placement carries no sign census entry (banterSignSurfaces join — the
   * same busy-placement rule main.ts's sheet loop reads): a Cabinet with
   * no sign has no sign-side cue. */
  banterGainNode: AudioGainHandle | null;
  banterSource: AudioSourceHandle | null;
  banterCueTicksLeft: number;
  dwell: DwellState;
  /** The proximity-ladder hysteresis memory (Story 2.2): the same
   * advanceDwell machine keyed on "clear"/"low". */
  ladderDwell: DwellState;
  target: MixTarget;
  lastOccluderIds: string[];
  lastOccupancy: Occupancy;
  /** This tick's measured planar distance + budget verdict (debug + the
   * arcadeDebug record; the law gets them as fresh numbers each tick). */
  distanceM: number;
  audible: boolean;
  /** This tick's seated-focus side (debug + the arcadeDebug record; the law
   * gets the same string fresh each tick). The record carries the applied
   * tier of every mix layer: occlusion (appliedId), the ladder
   * (ladderApplied), and the focus layer (focus). */
  focus: FocusLayer;
}

export interface ChainDebug {
  volumeId: string;
  gameId: string;
  hasRecipe: boolean;
  occupancy: Occupancy;
  occluderIds: string[];
  appliedId: string;
  gain: number;
  lowpassHz: number;
  /** Planar distance ear -> speaker this tick, metres (manager-measured). */
  distanceM: number;
  /** The APPLIED ladder tier: "clear" | "low" (dwell-hysteresis-bounded). */
  ladderApplied: string;
  /** awake && inBudget this tick — false means gain-only silence. */
  audible: boolean;
  /** This tick's seated-focus side: "self" | "other" | "none" — the
   * manager's seated-volume -> focus wiring, made observable (the seated
   * chain's gain is gate-zeroed for any focus value, so the param targets
   * alone cannot see this wiring). */
  focus: FocusLayer;
}

export interface AudioManagerDebug {
  graphState: GraphState;
  chains: ChainDebug[];
  /** Story 2.4: the master gain the glue last set (device-layer row
   * 100 -> 1.0 = shipped). Read of the SET value — on a silent/suspended
   * graph this is still what the one master node will carry. */
  masterGain: number;
}

/** Story 2.4 (AC2): the master-gain range and default. 1.0 = byte-identity
 * with 2.1's graph (master between the chains and destination is a
 * multiply-by-1 no-op at the default row). */
export const MASTER_GAIN_DEFAULT = 1;
export const MASTER_GAIN_MIN = 0;
export const MASTER_GAIN_MAX = 1;

export interface AudioManager {
  /** The loop system body (registered after patrons/seat, AD-15). */
  tick(): void;
  /** Story 2.6 (DW-67): a wait-claim cue arrived (main.ts drains the
   * scheduler's plain-data queue in the audio system slot). Arms this
   * Cabinet's cue envelope: the gain jumps to WAIT_CUE_GAIN now and the
   * tick law returns it to 0 after WAIT_CUE_WINDOW_TICKS — the counter
   * decays on the kernel tick regardless of graph state (an envelope
   * still tick-decays while the graph is silent). */
  waitCue(volumeId: string): void;
  /** Story 3.17 (FR-4/AD-27): the banter line cue — fired by main.ts when
   * a line STARTS painting on this Cabinet's sign (the per-line law; never
   * per drained record). Phase-resets the shared-buffer source (DW-69) and
   * raises the cue gain to the banterGain getter's FRESH product (settings
   * row x ceiling; row 0 = silence); the tick law returns it to 0 after
   * BANTER_CUE_WINDOW_TICKS. */
  banterCue(volumeId: string): void;
  /** One resume attempt per wired gesture while suspended. */
  requestResume(): void;
  /** Story 2.4: set the ONE master gain (the settings master-volume row's
   * v/100), clamped to [MIN,MAX]. The live setter — a slider commit lands
   * on the node immediately, no reload (AD-7: the node is the Manager's,
   * the settings tier only supplies the number). */
  setMasterGain(value: number): void;
  /** Plain-data debug view (the arcadeDebug.audio record). */
  state(): AudioManagerDebug;
}

export function createAudioManager(opts: AudioManagerOptions): AudioManager {
  const { graph } = opts;
  const placements = opts.placements ?? cabinetPlacements;
  const volumes = opts.volumes ?? collisionVolumes;
  const chains: Chain[] = [];
  const chainPanners: AudioPannerHandle[] = [];
  /** Story 2.6: the ONE rendered cue buffer for this Manager — every
   * Cabinet's cue source reads the same buffer (no per-cabinet re-render;
   * the fake rig pins the buffer count). */
  let cueBuffer: AudioBufferHandle | null = null;
  /** Story 3.17: the ONE rendered banter-cue buffer (same shared-buffer
   * law as the claim cue). */
  let banterBuffer: AudioBufferHandle | null = null;

  for (const placement of placements) {
    const game = placement.gameId === undefined ? undefined : opts.registry.find((e) => e.id === placement.gameId);
    // Story 3.6: the geometry (and with it the cue panner's coin-slot pose)
    // is keyed off the placement's shell — stand-up placements (the shipped
    // census, every manager.test rig) produce byte-identical positions.
    const geom = placementGeometry(placement.slotId, placement.cabinetType);
    const speaker: RayPoint = { x: geom.center.x, y: SPEAKER_HEIGHT_M, z: geom.center.z };

    // One owned chain per placed Cabinet (AD-7): looping source -> lowpass
    // -> gain -> panner -> (master gain, 2.4) -> destination. A cabinet
    // with no recipe keeps its chain (the room services stay uniform) but
    // starts no source — that Cabinet's attract is simply silent.
    const lowpassNode = graph.createLowpass();
    const gainNode = graph.createGain();
    const panner = graph.createPanner(PANNER_SETUP);
    panner.setPosition(speaker.x, speaker.y, speaker.z);

    let hasRecipe = false;
    if (game?.attractSound !== undefined) {
      hasRecipe = true;
      const samples = renderAttractLoop(game.attractSound);
      const buffer = graph.createBuffer(samples.length, game.attractSound.sampleRate);
      buffer.write(samples);
      const source = graph.createLoopSource(buffer);
      // start() while suspended is legal: context time is frozen, nothing
      // is audible until a gesture runs the context — the loop is the
      // forever-law, gain (not start/stop) carries every state change.
      source.start();
      source.connect(lowpassNode);
    }
    lowpassNode.connect(gainNode);
    gainNode.connect(panner);
    // Story 2.4: the chain's destination leg now lands on the ONE master
    // gain (created after every chain, connected once below) — the panner
    // never connects to `graph.destination` directly anymore (falsifiabil-
    // ity: a master built but never wired before destination reddens the
    // fake-graph settle pin).
    chainPanners.push(panner);

    // Story 2.6 (DW-67): the wait-claim cue subgraph — the SAME forever-
    // loop law on the SAME graph (AD-7/AD-27): looping source -> cue gain
    // (0 at rest) -> panner at the CLOSED coin-slot pose -> master. The
    // cue's PCM is the authored WAIT_CLAIM_CUE recipe through the shared
    // renderAttractLoop synth, rendered ONCE per Manager; every Cabinet's
    // cue source reads that one buffer (no per-cabinet re-render). start()
    // at build like the attract source (suspended-legal); waitCue() moves
    // only the gain. The cue exists even for a recipe-less Cabinet — the
    // confirmation is Core-owned room fact, not game content.
    const cueGainNode = graph.createGain();
    const cuePanner = graph.createPanner(PANNER_SETUP);
    const slotPose = coinDoorPoseFor(geom, false, placement.cabinetType).slot;
    cuePanner.setPosition(slotPose.x, slotPose.y, slotPose.z);
    if (cueBuffer == null) {
      const cueSamples = renderAttractLoop(WAIT_CLAIM_CUE);
      cueBuffer = graph.createBuffer(cueSamples.length, WAIT_CLAIM_CUE.sampleRate);
      cueBuffer.write(cueSamples);
    }
    const cueSource = graph.createLoopSource(cueBuffer);
    cueSource.start();
    cueSource.connect(cueGainNode);
    cueGainNode.connect(cuePanner);
    chainPanners.push(cuePanner);

    gainNode.gain.setTarget(0);
    lowpassNode.frequency.setTarget(OPEN_PROFILE.lowpassHz);
    cueGainNode.gain.setTarget(0);

    // Story 3.17 (FR-4/AD-27): the banter line cue subgraph — the SAME
    // forever-loop law one rung over: looping source (shared banterBuffer)
    // -> banter gain (0 at rest) -> panner at the banter SIGN's pose (the
    // cue sounds where the print is) -> master. Built for every Cabinet
    // with a sign census entry (every busy placement), like the sign mesh
    // loop in core/main.ts reads the same census.
    const sign = banterSignSurfaces.find((s) => s.volumeId === placement.volumeId);
    let banterGainNode: AudioGainHandle | null = null;
    let banterSource: AudioSourceHandle | null = null;
    // Built when the placement carries a sign census entry AND the caller
    // wired the banter level getter (the focusStrength option precedent):
    // the shipped room always does; a pre-3.17 rig that never cues banter
    // keeps its graph shape (the option-gated subgraph idiom).
    if (sign != null && opts.banterGain != null) {
      banterGainNode = graph.createGain();
      const banterPanner = graph.createPanner(PANNER_SETUP);
      banterPanner.setPosition(sign.position.x, sign.position.y, sign.position.z);
      if (banterBuffer == null) {
        const banterSamples = renderAttractLoop(BANTER_CUE);
        banterBuffer = graph.createBuffer(banterSamples.length, BANTER_CUE.sampleRate);
        banterBuffer.write(banterSamples);
      }
      const source = graph.createLoopSource(banterBuffer);
      source.start();
      source.connect(banterGainNode);
      banterGainNode.connect(banterPanner);
      chainPanners.push(banterPanner);
      banterGainNode.gain.setTarget(0);
      banterSource = source;
    }

    chains.push({
      volumeId: placement.volumeId,
      gameId: game?.id ?? "",
      hasRecipe,
      speaker,
      gainNode,
      lowpassNode,
      cueGainNode,
      cueSource,
      cueTicksLeft: 0,
      banterGainNode,
      banterSource,
      banterCueTicksLeft: 0,
      dwell: INITIAL_DWELL,
      ladderDwell: INITIAL_LADDER_DWELL,
      target: { gain: 0, lowpassHz: OPEN_PROFILE.lowpassHz },
      lastOccluderIds: [],
      lastOccupancy: "attract",
      distanceM: 0,
      audible: false,
      focus: "none",
    });
  }

  // Story 2.4: THE master gain — one node on the one graph (AD-7), created
  // after every chain and wired between every panner and the destination:
  // source -> lowpass -> gain -> panner -> master -> destination. Created
  // last so the fake rig's param order keeps the per-chain gains in front
  // of the master's (the moved connect-log pins read it as the LAST gain
  // node). Default 1.0 is 2.1's exact product — the node is a multiply-by-
  // one until the settings tier moves it (Code Map: "default 1.0 byte-
  // identity").
  const masterNode = graph.createGain();
  for (const panner of chainPanners) panner.connect(masterNode);
  masterNode.connect(graph.destination);
  let masterValue = MASTER_GAIN_DEFAULT;
  masterNode.gain.setTarget(masterValue);

  /** Whose ear the ray starts from, this tick — planar pose + yaw (the
   * budget's frustum leg rides the same handover as the ray origin; both
   * poses carry yaw: EntryPose and PlayerState). Story 3.14 (ruling 2):
   * the ear law is EXTRACTED into core/wake.ts's shared earOf — the wake
   * system measures the same listener; re-anchored behavior
   * byte-identical (entry pose before control, player pose at EYE_HEIGHT
   * at control/workbench). */
  function ear(): RayPoint & { yaw: number } {
    return earOf(opts.entry, opts.player, EYE_HEIGHT);
  }

  function tick(): void {
    const entryState = opts.entry.state();
    const listener = ear();
    const view = opts.scheduler.state();
    const occupancies = new Map<string, Occupancy>(
      view.cabinets.map((c) => [c.volumeId, c.occupancy]),
    );
    // The focus layer's ONLY occupancy source (AD-23): the scheduler's
    // settled cabinet view, read in the fixed in-tick order (audio runs
    // after patrons/seat). Exactly "visitor-seated" arms focus; "patron-
    // autoplay" never does. Deterministic first match if the view ever
    // lists more than one seated cabinet (the seat never does).
    const seatedVolumeId = view.cabinets.find((c) => c.occupancy === "visitor-seated")?.volumeId;
    // Measure planar (x/z) distances from the ear to each chain's speaker
    // — the law sees these numbers, never the pose itself.
    const distanceOf = new Map<string, number>();
    for (const chain of chains) {
      const dx = chain.speaker.x - listener.x;
      const dz = chain.speaker.z - listener.z;
      distanceOf.set(chain.volumeId, Math.sqrt(dx * dx + dz * dz));
    }
    // One budget call per tick over the chain candidates: the awake set
    // (visitor-seated ∪ near radius ∪ frustum cone) and the recipe-filter +
    // distance-cull + nearest-N selection inside it (AD-7/AD-27 interlock:
    // audible ⇒ awake, structural to computeBudget). DW-53 hands the
    // chain-build fact hasRecipe down; DW-54's seated priority rides the
    // same visitorOccupied truth already passed here.
    const budget = computeBudget(
      { x: listener.x, z: listener.z, yaw: listener.yaw },
      chains.map((c) => ({
        volumeId: c.volumeId,
        x: c.speaker.x,
        z: c.speaker.z,
        visitorOccupied: occupancies.get(c.volumeId) === "visitor-seated",
        hasRecipe: c.hasRecipe,
      })),
    );
    const awake = new Set(budget.awakeIds);
    const inBudget = new Set(budget.inBudgetIds);
    const silent = graph.state() !== "running";
    if (!silent) graph.setListenerPosition(listener.x, listener.y, listener.z);
    for (const chain of chains) {
      // Story 2.6 (DW-67): the cue envelope rides the kernel tick ABOVE
      // the silent-graph gate — the matrix's suspended row: an envelope
      // still tick-decays (nothing is audible on a frozen context, and
      // the expiry write lands the settle; the waitCue() raise follows
      // the same boot-actuation precedent setMasterGain documents).
      if (chain.cueTicksLeft > 0) {
        chain.cueTicksLeft -= 1;
        if (chain.cueTicksLeft === 0) chain.cueGainNode.gain.setTarget(0);
      }
      // Story 3.17: the banter cue envelope rides the same tick law above
      // the silent-graph gate (the suspended-graph twin law kept for the
      // sign cue too).
      if (chain.banterCueTicksLeft > 0) {
        chain.banterCueTicksLeft -= 1;
        if (chain.banterCueTicksLeft === 0 && chain.banterGainNode != null) {
          chain.banterGainNode.gain.setTarget(0);
        }
      }
      const ids = occlusionIds(listener, chain.speaker, volumes);
      const occupancy = occupancies.get(chain.volumeId) ?? "attract";
      const distanceM = distanceOf.get(chain.volumeId)!;
      let nearestOtherM = Infinity;
      for (const other of chains) {
        // DW-53: a recipe-less chain holds no LADDER priority either — the
        // nearest-other the ladder compares against is the nearest
        // SOUNDING candidate, not the nearest silent placeholder (the
        // recipe-less chain stays fully awake for liveness above).
        if (other === chain || !other.hasRecipe) continue;
        const d = distanceOf.get(other.volumeId)!;
        if (d < nearestOtherM) nearestOtherM = d;
      }
      const focus: FocusLayer =
        seatedVolumeId === undefined ? "none" : seatedVolumeId === chain.volumeId ? "self" : "other";
      const step = mixStep({
        entry: entryState,
        occupancy,
        sampleIds: ids,
        dwell: chain.dwell,
        volumes,
        distanceM,
        nearestOtherM,
        focus,
        ladderDwell: chain.ladderDwell,
        awake: awake.has(chain.volumeId),
        inBudget: inBudget.has(chain.volumeId),
        // Story 2.4: the live focus-mix strength from the settings tier
        // (a getter, so a slider commit lands on the NEXT tick's law —
        // no rebuild, no reload). Absent = 2.2's neutral floor.
        focusStrength: opts.focusStrength?.() ?? FOCUS_STRENGTH_NEUTRAL,
      });
      chain.dwell = step.dwell;
      chain.ladderDwell = step.ladderDwell;
      chain.target = step.target;
      chain.lastOccluderIds = ids;
      chain.lastOccupancy = occupancy;
      chain.distanceM = distanceM;
      chain.audible = step.audible;
      chain.focus = focus;
      if (silent) continue;
      chain.gainNode.gain.setTarget(step.target.gain);
      chain.lowpassNode.frequency.setTarget(step.target.lowpassHz);
    }
  }

  function setMasterGain(value: number): void {
    masterValue = value < MASTER_GAIN_MIN ? MASTER_GAIN_MIN : value > MASTER_GAIN_MAX ? MASTER_GAIN_MAX : value;
    // Actuated unconditionally (build-time setTarget precedent: the boot
    // actuation is not gated on graph state either) — a suspended context
    // simply applies the value on resume; the chain law's per-tick gating
    // is untouched.
    masterNode.gain.setTarget(masterValue);
  }

  function waitCue(volumeId: string): void {
    const chain = chains.find((c) => c.volumeId === volumeId);
    if (chain == null) return; // a Cabinet with no chain on this graph has no coin slot to sound
    if (cueBuffer == null) return; // no chains built (empty placement census) — cueBuffer never made
    // DW-69: phase reset at claim. The forever-loop law governs the TICK
    // path (gain-only); a claim is a boot-actuation-precedent EVENT: stop
    // the live cue source, build a fresh one on the SAME shared buffer, and
    // start it — the loop restarts at phase 0, so the authored blip pair
    // (0.03..0.23 s into the loop) lands immediately, at ANY prior loop
    // phase, inside the 45-tick (0.75 s) window. The late-claim pin in
    // manager.test.ts witnesses the source stop/rebuild; the attract
    // source is never touched (it stays the forever loop).
    chain.cueSource.stop();
    const fresh = graph.createLoopSource(cueBuffer);
    fresh.start();
    fresh.connect(chain.cueGainNode);
    chain.cueSource = fresh;
    chain.cueTicksLeft = WAIT_CUE_WINDOW_TICKS;
    // Raised unconditionally (boot-actuation precedent): on a suspended
    // context the value lands but nothing is audible, and the tick law
    // above still decays the window to a settle-at-0.
    chain.cueGainNode.gain.setTarget(WAIT_CUE_GAIN);
  }

  function banterCue(volumeId: string): void {
    const chain = chains.find((c) => c.volumeId === volumeId);
    if (chain == null || chain.banterGainNode == null || chain.banterSource == null) return; // no sign census entry = no sign-side cue
    if (banterBuffer == null) return; // no sign placements (banterBuffer never made)
    // The cue rides the per-LINE edge (3.17 review BH1): main.ts calls this
    // exactly when a line STARTS painting, so each painted line gets its
    // own pair and its own window — a 4-record handoff drain sounds four
    // cues as their lines reach the sheet, in drain order, never one.
    // DW-69's phase reset (the wait-cue law, reused): stop the live source,
    // rebuild on the shared buffer, restart at phase 0 — the authored pair
    // (0.02..0.17 s in) lands immediately at any prior loop phase, inside
    // the 30-tick (0.5 s) window that is shorter than the 0.6 s loop.
    chain.banterSource.stop();
    const fresh = graph.createLoopSource(banterBuffer);
    fresh.start();
    fresh.connect(chain.banterGainNode);
    chain.banterSource = fresh;
    chain.banterCueTicksLeft = BANTER_CUE_WINDOW_TICKS;
    // The LEVEL rides the Settings row FRESH per cue (UX-DR14 live-apply:
    // a slider commit lands on the NEXT painted line — no rebuild, no
    // reload; the getter is the same seam focusStrength pioneered). Row 0
    // resolves to 0 = silence exactly (UX-DR9's mute law), and the sign
    // keeps painting regardless (the rows stay independent). Raised
    // unconditionally, like waitCue: a suspended context applies the value
    // on resume, and the tick law still settles it to 0.
    const level = opts.banterGain?.() ?? BANTER_CUE_GAIN;
    chain.banterGainNode.gain.setTarget(level);
  }

  function requestResume(): void {
    if (graph.state() === "running" || graph.state() === "closed") return;
    // One attempt per gesture; a still-blocked resume rejects (or stays
    // suspended) — swallowed here, retried by the NEXT wired gesture. No
    // timer, no retry storm (the gesture glue in core/main.ts is the
    // only driver).
    void Promise.resolve(graph.resume()).catch(() => {});
  }

  function state(): AudioManagerDebug {
    return {
      graphState: graph.state(),
      chains: chains.map((c) => ({
        volumeId: c.volumeId,
        gameId: c.gameId,
        hasRecipe: c.hasRecipe,
        occupancy: c.lastOccupancy,
        occluderIds: c.lastOccluderIds,
        appliedId: c.dwell.appliedId,
        gain: c.target.gain,
        lowpassHz: c.target.lowpassHz,
        distanceM: c.distanceM,
        ladderApplied: c.ladderDwell.appliedId,
        audible: c.audible,
        focus: c.focus,
      })),
      masterGain: masterValue,
    };
  }

  return { tick, waitCue, banterCue, requestResume, setMasterGain, state };
}
