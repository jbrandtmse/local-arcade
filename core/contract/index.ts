// core/contract public surface — the harness shared by the kernel, ci/, and
// tools/ (AD-2). Import from here; never reach into individual game modules.

export { createRng, type Rng } from "./rng.ts";
export * as math from "./math.ts";
export { createGate, gateDeep, toPlain, type TickGate } from "./freeze.ts";
export { canonicalSerialize, fnv1a64, stateHashOf } from "./hash.ts";
export {
  runConformance,
  type AimValue,
  type AutoplayRunReport,
  type ButtonValue,
  type ConformanceOptions,
  type ConformanceReport,
  type ControlsValue,
} from "./conformance.ts";
export {
  createGameInstance,
  type AttractSound,
  type AttractSoundNote,
  type GameCanvasLike,
  type GameControls,
  type GameInstance,
  type GameRegistryEntry,
  type InstanceMode,
  type PresentationFactory,
  type PresentationHooks,
  type SimContext,
  type SimEvent,
  type SimFactory,
  type SimHooks,
  type TickInput,
} from "./wrapper.ts";
// Story 3.12: the record/replay core at the seam (AD-2 names this surface
// the shared harness — the CLI, the in-room service, and the test tiers all
// ride these functions, so no driver forks the re-drive law).
export {
  loadRecording,
  replayCounterStart,
  replayRecording,
  DEFAULT_END_SCAN_TICKS,
  type LoadOptions,
  type ReplayDivergence,
  type ReplayEndReason,
  type ReplayFaultReport,
  type ReplayOptions,
  type ReplayRecording,
  type ReplayResult,
} from "./replayer.ts";
