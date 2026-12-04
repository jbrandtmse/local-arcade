// Core run recorder (AD-26): the kernel captures every run — the recorder
// owns the open/append/seal state machine for the AD-26 recording format.
// The shape is the docs/game-authoring.md §6 promise verbatim plus the two
// story-law additions: the run-identity pair (gameId, openTick) per the
// 3.11 gate ruling 2 (a gameId alone cannot identify a run across a mode
// stretch — instances survive transitions, runs do not) and the end-marker
// fields (fault / overBudget) per gate ruling 3 (a run that ends by fault or
// by budget is still a recorded run, marked at its end).
//
// Store-blind: the recorder never touches the device. Writes ride the
// injected RecordingSink (the core/storage.ts ring service, AD-16's sole
// device-store owner); this file imports no storage module and no `node:`
// builtin — the shipped bundle stays sealed (AD-18/AD-21; the census legs in
// core/recorder.test.ts keep it that way).
//
// Tick law (AD-3): stamps come from loop.tickCount alone, delivered through
// capture(tick) — the recorder never counts its own ticks. The kernel orders
// the recorder system FIRST (core/main.ts registers it before "entry"), so
// capture(t) runs before every game's sim-tick t: a controls change is
// stamped with the tick whose sim-tick consumes it, and an open site that
// fires between capture(t) and capture(t+1) stamps openTick = t. Story
// 3.12's replay reads the same law: apply every change stamped <= s BEFORE
// sim-tick s; the openTick-stamped entry seeds the run's first sim-tick.

import type { FaultEntry, HookName } from "./supervisor.ts";
import type { GameInstance, InstanceMode, TickInput } from "./contract/index.ts";
import { RECORDING_BYTE_BUDGET_BYTES, RECORDING_HASH_CADENCE_TICKS } from "./tuning.ts";

// Tuning rows ride AD-27's one-config (the 3.7 re-export idiom): the budgets
// and cadence are core/tuning.ts numbers, never recorder-internal literals.
export { RECORDING_BYTE_BUDGET_BYTES, RECORDING_HASH_CADENCE_TICKS } from "./tuning.ts";

import { BUNDLE_REF } from "../generated/build-identity.ts";

// --- the recording shape (docs/game-authoring.md §6 + rulings 2/3) ----------

/** One controls change, stamped with the tick whose sim-tick consumes it. */
export interface InputChange {
  tick: number;
  controls: Record<string, unknown>;
}

/** One integrity sample — the wrapper's stateHash only (AD-5: no game-
 * authored hash exists or may be trusted). */
export interface HashSample {
  tick: number;
  hash: string;
}

/** The fault end-marker (AD-15/AD-26): the supervisor's deterministic
 * errorId rides verbatim so a replay can match the fault across runs. */
export interface FaultMark {
  tick: number;
  errorId: string;
  lastGoodHash: string;
}

/** One recorded run. terminalStateHash fields: finalStateHash is the state
 * hash at the run's end — live sample at a clean seal, last good hash at a
 * fault seal (the live one may be the quarantine stub), last sampled hash at
 * a truncate seal (the segment between the last sample and the cut is
 * input-only, the hash law still bounds the recorded prefix). */
export interface RunRecording {
  gameId: string;
  bundleRef: string;
  seed: number;
  mode: InstanceMode;
  openTick: number;
  /** Run identity grows to the TRIPLE (gameId, openTick, bootEpoch) — the
   * DW-106 cure (3.12 Decided 3): a per-boot nonce minted once at kernel
   * boot and injected through RecorderOptions, stamped verbatim. It never
   * crosses the sim/seed seam (the wrapper never sees it) and re-drive
   * ignores it — it only tells the ring which BOOT stamped the row, so a
   * boot-2 tick-0 row can no longer overwrite boot-1's sealed tick-0 row. */
  bootEpoch: string;
  inputChanges: InputChange[];
  stateHashes: HashSample[];
  finalStateHash: string;
  fault?: FaultMark;
  overBudget?: boolean;
}

/** The injected write channel (the core/storage.ts ring service implements
 * it; the recorder is store-blind — AD-16). flush upserts the in-progress
 * tail (device writes stay at S + ceil(N/cadence), never per tick); seal
 * closes the tail and runs the eviction law. */
export interface RecordingSink {
  flush(gameId: string, recording: RunRecording): void;
  seal(gameId: string, recording: RunRecording): void;
}

/** One run start, handed to the recorder by a kernel run-start seam (the
 * three census-pinned sites: boot attach, seat, patron scheduler). `seed`
 * is the RESOLVED seed the seam already used (AD-4: the recorded seed is
 * never the base seed a scheduler started from — it is lastSeed/kernelSeed
 * as executed); absent means the recorder falls back to the registry seed
 * through the injected seedOf (attract runs have no seed argument at their
 * call site). `input` is the instance's live TickInput handle; absent means
 * the stashed handle from this gameId's earlier open (boot attach stashes
 * every attached instance's input once — the scheduler never touches
 * TickInput itself). */
export interface RunOpen {
  gameId: string;
  mode: InstanceMode;
  seed?: number;
  instance: GameInstance;
  input?: TickInput;
}

/** The injected open/seal handles the seat and scheduler services call at
 * their run-start/run-end seams (structural, so the services never import
 * the recorder type — same seam idiom as their other opts). */
export interface RunBoundary {
  open(run: RunOpen): void;
  seal(gameId: string): void;
}

/** Debug-surface view of one open run (arcadeDebug.recorder; no test or
 * tool reads recording bytes through this — the sealed bytes live in the
 * device store, AC6's scan legs read them there). */
export interface OpenRunView {
  gameId: string;
  mode: InstanceMode;
  seed: number;
  openTick: number;
  bundleRef: string;
  changeCount: number;
  hashCount: number;
}

export interface RecorderState {
  readonly open: readonly OpenRunView[];
  /** gameIds whose run end-faulted: opens are refused for them until the
   * page reloads (a quarantined game stays dark — a reopen through seat/scheduler
   * churn would start a recording the sim can never honestly fill). */
  readonly faultClosed: readonly string[];
}

export interface RecorderOptions {
  ring: RecordingSink;
  /** Registry seed fallback for opens with no resolved seed (attract runs). */
  seedOf?: (gameId: string) => number | undefined;
  /** The per-boot nonce stamped on every recording (DW-106 triple, 3.12
   * Decided 3). Production mints it once in main.ts boot; absent means the
   * empty epoch (the test tiers' pre-3.12 rigs — the ring matches on it
   * like any other boot). */
  bootEpoch?: string;
  /** Override rows exist for the test tiers' boundary legs; production
   * always rides the tuning constants (AD-27). */
  cadenceTicks?: number;
  byteBudget?: number;
}

export interface RunRecorder extends RunBoundary {
  /** One system tick: diff the live controls, stamp periodic samples on the
   * cadence, and enforce the byte budget. Registered FIRST (main.ts) so
   * stamps mean "consumed by this tick's sim call" (file header tick law). */
  capture(tick: number): void;
  /** The supervisor's fault consumer (wired in main.ts beside the boot
   * smoke's console line): a sim-path fault seals that game's open run
   * with the fault marker. Never samples live — the last good hash is the
   * last SAMPLED one (a live stateHash after a fault re-enters the
   * supervisor and lands on the quarantine stub's empty hash). */
  onFault(entry: FaultEntry): void;
  state(): RecorderState;
}

// Hooks whose faults END a recorded run: the sim-state hooks. "boot" is
// excluded (attach faults precede any open — the boot-attach open loop only
// reaches games that attached clean); "draw" is excluded (the presentation-
// side hook never quarantines a sim and has no recorded run to seal).
const SIM_FAULT_HOOKS: ReadonlySet<HookName> = new Set<HookName>([
  "tick",
  "events",
  "snapshot",
  "stateHash",
  "attract",
  "autoplay",
  "play",
  "stall",
  "inject",
]);

interface LiveRun {
  recording: RunRecording;
  instance: GameInstance;
  /** Live TickInput handle (the seat/attach object, not a copy): capture
   * diffs ITS controls every tick — the object the sim will read. */
  input: TickInput;
  lastControlsJson: string;
  lastHash: string;
  /** Incremental serialized length of `recording` (JSON) — the budget law
   * never re-stringifies the whole recording per tick. */
  bytes: number;
}

export function createRunRecorder(opts: RecorderOptions): RunRecorder {
  const cadence = opts.cadenceTicks ?? RECORDING_HASH_CADENCE_TICKS;
  const budget = opts.byteBudget ?? RECORDING_BYTE_BUDGET_BYTES;
  const open = new Map<string, LiveRun>();
  const faultClosed = new Set<string>();
  const inputByGame = new Map<string, TickInput>();
  // Stamped by capture: every kernel open site fires between capture(t) and
  // capture(t+1) (the recorder system runs FIRST among kernel systems), so
  // this is the current tick at every open/seal call. 0 boots the clock
  // before the loop's first tick (the boot-attach opens belong to tick 0).
  let lastTick = 0;

  function addChange(run: LiveRun, tick: number, controlsJson: string): void {
    const entry: InputChange = { tick, controls: JSON.parse(controlsJson) as Record<string, unknown> };
    const len = JSON.stringify(entry).length;
    run.bytes += run.recording.inputChanges.length > 0 ? len + 1 : len;
    run.recording.inputChanges.push(entry);
  }

  function addSample(run: LiveRun, tick: number, hash: string): void {
    const entry: HashSample = { tick, hash };
    const len = JSON.stringify(entry).length;
    run.bytes += run.recording.stateHashes.length > 0 ? len + 1 : len;
    run.recording.stateHashes.push(entry);
    run.lastHash = hash;
  }

  function endRun(gameId: string, run: LiveRun): void {
    open.delete(gameId);
    opts.ring.seal(gameId, run.recording);
  }

  function truncateSeal(gameId: string, run: LiveRun): void {
    // Ruling 3: the run keeps its recorded prefix, marked overBudget, final
    // hash sampled live — the game is healthy here (a budget cut is not a
    // fault). The guarded sample may fault on the way: then the fault path
    // has already sealed the run (and closed it against reopens), so this
    // site backs off and records nothing further.
    const hash = run.instance.stateHash();
    if (!open.has(gameId)) return;
    run.recording.overBudget = true;
    run.recording.finalStateHash = hash;
    endRun(gameId, run);
  }

  return {
    open(run: RunOpen): void {
      if (faultClosed.has(run.gameId)) return; // fault-closed: the machine is dark
      if (open.has(run.gameId)) return; // one run at a time; a mode switch seals first
      const input = run.input ?? inputByGame.get(run.gameId);
      if (input === undefined) {
        // A kernel site may only open a game whose input handle the recorder
        // has seen (boot attach stashes every attached instance's input).
        // Programming error, never a silent empty recording.
        throw new Error(`recorder: no input handle for ${run.gameId} at open tick ${String(lastTick)}`);
      }
      inputByGame.set(run.gameId, input);
      const controlsJson = JSON.stringify(input.controls);
      const seed = run.seed ?? opts.seedOf?.(run.gameId) ?? 0;
      const recording: RunRecording = {
        gameId: run.gameId,
        bundleRef: BUNDLE_REF,
        seed,
        mode: run.mode,
        openTick: lastTick,
        bootEpoch: opts.bootEpoch ?? "",
        inputChanges: [],
        stateHashes: [],
        finalStateHash: "",
      };
      const live: LiveRun = { recording, instance: run.instance, input, lastControlsJson: "", lastHash: "", bytes: 0 };
      // The k=0 baseline sample (the state just entered — mode call already
      // done at every open site, healthy by construction): it anchors the
      // replay's starting hash AND guarantees a lastGoodHash for the shortest
      // possible run (a fault on the run's very first sim-tick still seals a
      // marked recording with a real last-good hash).
      const baseline = run.instance.stateHash();
      addSample(live, lastTick, baseline);
      // The openTick-stamped entry sets the controls for the run's first
      // sim-tick (openTick+1): recorded only when non-empty, because the
      // replay convention treats "no change yet" as exactly {}.
      if (controlsJson !== "{}") addChange(live, lastTick, controlsJson);
      live.lastControlsJson = controlsJson;
      live.bytes = JSON.stringify(recording).length;
      open.set(run.gameId, live);
    },

    seal(gameId: string): void {
      const run = open.get(gameId);
      if (run === undefined) return; // already closed by a fault or a budget cut
      // The final hash is sampled LIVE at the seal tick: a clean seal means
      // the sim is healthy, so this is the run's true final state (the
      // recording's final-stateHash field, the §6 shape).
      const hash = run.instance.stateHash();
      if (!open.has(gameId)) return; // the live sample faulted: the fault path sealed
      run.recording.finalStateHash = hash;
      endRun(gameId, run);
    },

    capture(tick: number): void {
      lastTick = tick;
      for (const [gameId, run] of [...open]) {
        if (!open.has(gameId)) continue; // a fault inside this loop already closed it
        const controlsJson = JSON.stringify(run.input.controls);
        if (controlsJson !== run.lastControlsJson) {
          addChange(run, tick, controlsJson);
          run.lastControlsJson = controlsJson;
        }
        const since = tick - run.recording.openTick;
        if (since > 0 && since % cadence === 0) {
          const hash = run.instance.stateHash();
          if (!open.has(gameId)) continue; // the sample call faulted: fault path took over
          addSample(run, tick, hash);
          // The only in-progress device writes: one upsert per periodic
          // sample (matrix write law — S + ceil(N/cadence) writes, never
          // per tick; unsampled input rides the next flush or the seal).
          opts.ring.flush(gameId, run.recording);
        }
        if (run.bytes > budget) truncateSeal(gameId, run);
      }
    },

    onFault(entry: FaultEntry): void {
      if (!SIM_FAULT_HOOKS.has(entry.hook)) return;
      // The supervisor's FaultEntry carries NO gameId field — supervisor.ts
      // is byte-untouched (3.11 gate ruling 8) — so the gameId is read back
      // from the deterministic errorId the supervisor builds as
      // `${gameId}.${hook}#${counter}` (1.7). Matching by OPEN-RUN id prefix
      // (never by string surgery) keeps dotted ids and hook names safe.
      let gameId: string | undefined;
      for (const candidate of open.keys()) {
        if (entry.errorId.startsWith(`${candidate}.`)) {
          gameId = candidate;
          break;
        }
      }
      if (gameId === undefined) return; // not one of ours (system fault, or already sealed)
      const run = open.get(gameId)!;
      // Entries stamped AFTER the fault tick are never legal — the fault is
      // the run's end; anything the same capture pass added later is cut.
      const keepChanges = run.recording.inputChanges.findIndex((c) => c.tick > entry.tick);
      if (keepChanges >= 0) run.recording.inputChanges.length = keepChanges;
      const keepHashes = run.recording.stateHashes.findIndex((h) => h.tick > entry.tick);
      if (keepHashes >= 0) run.recording.stateHashes.length = keepHashes;
      // AD-16/AC6: NO device read, NO identifier lookup at fault time — the
      // marker carries only the supervisor's own deterministic fields plus
      // the last SAMPLED hash (never a live sample: post-fault stateHash is
      // the quarantine stub's empty hash, and re-entering the guarded call
      // from the fault consumer re-enters the supervisor itself).
      run.recording.fault = { tick: entry.tick, errorId: entry.errorId, lastGoodHash: run.lastHash };
      run.recording.finalStateHash = run.lastHash;
      endRun(gameId, run);
      faultClosed.add(gameId);
    },

    state(): RecorderState {
      return {
        open: [...open.entries()]
          .sort((a, b) => (a[0] < b[0] ? -1 : 1))
          .map(([gameId, run]) => ({
            gameId,
            mode: run.recording.mode,
            seed: run.recording.seed,
            openTick: run.recording.openTick,
            bundleRef: run.recording.bundleRef,
            changeCount: run.recording.inputChanges.length,
            hashCount: run.recording.stateHashes.length,
          })),
        faultClosed: [...faultClosed].sort(),
      };
    },
  };
}
