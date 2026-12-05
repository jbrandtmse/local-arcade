// Story 3.14 (AD-27) unit tier: the wake core's laws, executed. The
// predicate boundaries ARE the budget's (AC1 witnesses ride the shared
// awakeIdsOf pass), the pulse cadence runs through the real loop latch,
// purity/closure/literal scans ride the manager.test.ts readdir idiom, and
// the sleeper-vs-stall-watcher law runs the REAL containment guard.
// The room tier (tools/wake-room-qa.test.ts) and the boot tier
// (main-boot-qa.test.ts) execute the shipped wiring; DW-35's behavioral
// plant is there too.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripComments } from "../ci/scan-support.mjs";
import {
  advanceDecision,
  computeWake,
  createWakeSystem,
  earOf,
  pulse,
  type WakePlacement,
} from "./wake.ts";
import { computeBudget } from "./audio/budget.ts";
import { createKernelLoop, MS_PER_TICK } from "./loop.ts";
import { guardInstance, MAX_STALL_CYCLES } from "./containment.ts";
import { CABINET_PHASE_CYCLE_TICKS } from "./room/cabinets.ts";
import { AWAKE_FRUSTUM_COS_MIN, IDLE_PULSE_PERIOD_TICKS, NEAR_RADIUS_M } from "./tuning.ts";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const REPO = join(HERE, "..");

function coreSources(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...coreSources(p));
    else if (e.name.endsWith(".ts") && !e.name.endsWith(".test.ts")) out.push(p);
  }
  return out;
}

function fakeSim(counter: { ticks: number; events: number; hash: string }) {
  return {
    tick() {
      counter.ticks += 1;
      // A sleeper that IS advanced keeps its hash moving — the stall
      // watcher would never fire for it (the AC6 leg needs the opposite).
      counter.hash = `h${String(counter.ticks)}`;
    },
    events() {
      counter.events += 1;
      return [];
    },
    snapshot: () => ({}),
    stateHash: () => counter.hash,
    attract() {},
    autoplay() {},
    play() {},
    mode: () => "attract" as const,
  };
}

// --- AC1: the ONE awake predicate, boundaries and legs ---------------------

test("AC1(i)/(iii) the shared awake pass: planar boundary 6.000 awake / 6.001 asleep behind the ear; dist-0 awake; the seated leg forces far+blind awake — computeWake IS the budget's pass", () => {
  const listener = { x: 0, z: 0, yaw: 0 }; // yaw 0 faces -Z (player.ts basis)
  const at = (x: number, z: number, visitorOccupied = false) => ({ volumeId: "cabinet-B0", x, z, visitorOccupied });
  // NEAR_RADIUS_M re-export pins live in budget.test.ts; this leg reads the
  // SAME tuning row so the boundary numbers can never fork (mutation: edit
  // the tuning row and BOTH suites move together).
  assert.equal(NEAR_RADIUS_M, 6, "the near radius is the tuning row this leg stands on");
  assert.deepEqual(computeWake(listener, [at(0, 6)]), ["cabinet-B0"], "exactly 6.000 m behind the listener is INSIDE (dist <= is the budget's own boundary)");
  assert.deepEqual(computeWake(listener, [at(0, 6.001)]), [], "6.001 m behind is OUT — the wake tier sleeps it (mutation: reuse the 25 m CULL_RADIUS here and this leg wakes it — AC1 boundary red)");
  assert.deepEqual(computeWake(listener, [at(0, 0)]), ["cabinet-B0"], "dist 0 sits at the ear — awake (bearing undefined, the near leg fires too)");
  assert.deepEqual(computeWake(listener, [at(0, 50, true)]), ["cabinet-B0"], "visitor-Occupied FORCES awake at 50 m behind the back (Decided 1's chair truth wins over both geometric legs)");
  assert.deepEqual(computeWake(listener, [at(0, 50, false)]), [], "far AND behind AND unseated: asleep");
});

test("AC1(i) the cone leg is the budget's own: cosBearing 0.500 awake, 0.499 asleep, at a distance past the near radius", () => {
  const listener = { x: 0, z: 0, yaw: 0 };
  const d = 20; // past NEAR_RADIUS_M — only the cone leg can save these
  // cos(bearing) = 0.500 exactly: dz = -10, dx = sqrt(d^2 - 10^2).
  const edge = Math.sqrt(d * d - 10 * 10);
  assert.deepEqual(computeWake(listener, [{ volumeId: "cabinet-B0", x: edge, z: -10 }]), ["cabinet-B0"], "cosBearing exactly AWAKE_FRUSTUM_COS_MIN is INSIDE (>= is the budget's boundary)");
  const dz = -d * 0.499;
  const dx = Math.sqrt(d * d - dz * dz);
  assert.deepEqual(computeWake(listener, [{ volumeId: "cabinet-B0", x: dx, z: dz }]), [], "cosBearing 0.499 is OUT — the cone closes at the tuning row, not wider (mutation: copy the 0.5 as a literal and the AC9 scan reds; edit the row and this leg moves with it)");
  assert.equal(AWAKE_FRUSTUM_COS_MIN, 0.5, "the cone threshold is the tuning row this leg stands on");
});

test("AC1(ii) ONE shared ear: earOf hands the entry pose before control and the player pose at eyeHeight at control/workbench — and the Audio Manager's ear() is THIS call (ruling 2 extraction pin)", () => {
  const entryPose = { x: 1, y: 2, z: 3, yaw: 0.4 };
  const playerState = { x: 10, z: 20, yaw: 1.2 };
  const entry = (phase: string) => ({ state: () => ({ phase }), pose: () => entryPose });
  const player = { state: playerState };
  assert.deepEqual(earOf(entry("door"), player, 1.6), entryPose, "street/entry beat: the ear is the entry pose (byte-identical to the pre-3.14 manager ear())");
  assert.deepEqual(earOf(entry("handle"), player, 1.6), entryPose, "handle phase: still the entry pose");
  assert.deepEqual(earOf(entry("control"), player, 1.6), { x: 10, y: 1.6, z: 20, yaw: 1.2 }, "control: the player's planar pose at the injected eye height");
  assert.deepEqual(earOf(entry("workbench"), player, 1.6), { x: 10, y: 1.6, z: 20, yaw: 1.2 }, "workbench: the player pose too (the manager's pre-3.14 phase test, verbatim)");
  // The extraction pair: the Manager re-anchored, and no second ear law
  // survives in core/audio/.
  const MANAGER = stripComments(readFileSync(join(HERE, "audio", "manager.ts"), "utf8"));
  assert.ok(MANAGER.includes("return earOf(opts.entry, opts.player, EYE_HEIGHT);"), "the Audio Manager's ear() calls THIS earOf (one listener measurement, AC1(ii); mutation: restore the inline branch and the wake tier silently forks the ear — red here)");
  const audited = coreSources(join(HERE, "audio"));
  for (const f of audited) {
    if (f.endsWith("manager.ts")) continue;
    assert.ok(!stripComments(readFileSync(f, "utf8")).includes("control\" || entryState.phase"), `no other core/audio source re-derives the ear phase branch (${f})`);
  }
});

test("AC1(iv) the authored cone CONTAINS the camera's 60°-vertical frustum at every aspect below the 3:1 bound — and stops containing it at 3:1+ (the bound NAMED)", () => {
  // half-angle(aspect) = atan(tan(30°) * aspect) (60° VERTICAL FOV at the
  // widest horizontal diagonal); contained iff cos(half-angle) >=
  // AWAKE_FRUSTUM_COS_MIN. The bound: atan(tan30 * a) <= 60° <=> a <= 3.
  for (const aspect of [1, 4 / 3, 16 / 9, 2, 2.5, 2.99]) {
    const half = Math.atan(Math.tan(Math.PI / 6) * aspect);
    assert.ok(Math.cos(half) >= AWAKE_FRUSTUM_COS_MIN, `aspect ${String(aspect)}: the frustum's widest ray sits INSIDE the wake cone (a visible Cabinet never sleeps — AC1(iv)); planted-shrink witness: drop AWAKE_FRUSTUM_COS_MIN below cos(half) at any listed aspect and this leg reds`);
  }
  const over = Math.atan(Math.tan(Math.PI / 6) * 3.0001);
  assert.ok(Math.cos(over) < AWAKE_FRUSTUM_COS_MIN, "the containment law is honestly bounded AT 3:1 (aspect 3.0001 escapes the cone) — the suite names the bound the spec names, no wider claim");
});

test("AC1(v) one awake predicate, ONE home: exactly one core source carries the three legs (budget.ts), and wake.ts never writes cosBearing at all", () => {
  const re = /dist <= NEAR_RADIUS_M \|\| cosBearing >= AWAKE_FRUSTUM_COS_MIN/;
  const carriers = coreSources(HERE).filter((f) => re.test(stripComments(readFileSync(f, "utf8"))));
  const rel = (f: string) => f.replace(HERE, "").replace(/\\/g, "/");
  assert.deepEqual(carriers.map(rel), ["audio/budget.ts"], "the predicate lives in budget.ts's awakeIdsOf EXACTLY once (mutation: paste the three legs into wake.ts and a second carrier appears — red here, AC1(v) verbatim)");
  const wakeCode = stripComments(readFileSync(join(HERE, "wake.ts"), "utf8"));
  assert.ok(!wakeCode.includes("cosBearing"), "wake.ts holds no copy of the cone leg — it IMPORTS the pass");
  assert.ok(wakeCode.includes("awakeIdsOf("), "wake.ts calls the shared pass (the AC1 witness chain: computeWake -> awakeIdsOf)");
});

// --- AC2: the advance schedule, the shared pulse, the latch ----------------

test("AC2(i) advanceDecision is the Decided-2 law: awake every tick; a sleeper advances exactly on the pulse ticks of the SHARED phase", () => {
  const awakeSet = new Set(["cabinet-B0"]);
  for (const t of [1, 59, 119, 121, 239, 241]) {
    assert.equal(advanceDecision(t, awakeSet, "cabinet-B0"), true, `an AWAKE instance advances at every tick (${String(t)})`);
    assert.equal(advanceDecision(t, new Set<string>(), "cabinet-B0"), false, `a sleeper at non-pulse tick ${String(t)} does NOT advance`);
  }
  assert.equal(pulse(120), true, "tick 120 is the shared pulse");
  assert.equal(pulse(119), false, "119 is not");
  assert.equal(pulse(121), false, "121 is not");
  assert.equal(pulse(240), true, "240 pulses (the phase repeats on the tuning row, no accumulator)");
  assert.equal(pulse(239), false, "239 does not");
  assert.equal(pulse(360), true, "360 pulses (3 full periods)");
  assert.equal(IDLE_PULSE_PERIOD_TICKS, 120, "the period is the tuning row this leg stands on (AC9: no literal here or in wake.ts)");
});

test("AC2(ii)/(iii) through the REAL loop latch: a sleeper accrues exactly one tick()+events() per pulse window, on one shared phase for all sleepers; systems keep every tick", () => {
  const a = { ticks: 0, events: 0, hash: "h0" };
  const b = { ticks: 0, events: 0, hash: "h0" };
  let wall = 0;
  const loop = createKernelLoop({ now: () => wall });
  loop.addInstance("cabinet-B0", fakeSim(a) as never);
  loop.addInstance("cabinet-B1", fakeSim(b) as never);
  // A system runs EVERY tick no matter what the wake core decides (AC7(v)
  // executed: the recorder/replay/scheduler tiers ride this same block).
  let systemSteps = 0;
  loop.addSystem("watcher", () => {
    systemSteps += 1;
  });
  const entry = { state: () => ({ phase: "control" }), pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }) };
  const player = { state: { x: 0, z: 0, yaw: 0 } };
  const far = (id: string) => ({ volumeId: id, gameId: id, x: 0, z: 60 }); // behind + far: asleep
  const wake = createWakeSystem({
    placements: [far("cabinet-B0"), far("cabinet-B1")],
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: () => false,
    audit: false,
    onAdvance: (gameId, advance) => loop.setAdvance(gameId, advance),
  });
  loop.addSystem("wake", () => wake.step(loop.tickCount));
  loop.setAdvance("cabinet-B0", false);
  loop.setAdvance("cabinet-B1", false);
  const N = 300;
  const sleepersAdvanced: number[] = [];
  for (let t = 0; t < N; t += 1) {
    wall += MS_PER_TICK;
    loop.step();
    const st = wake.state();
    sleepersAdvanced.push(st.advance["cabinet-B0"] ? 1 : 0);
    assert.equal(st.advance["cabinet-B0"], st.advance["cabinet-B1"], "TWO sleepers share ONE pulse phase (AC2(iii): a planted per-instance phase would desync here)");
  }
  assert.equal(a.ticks, 2, "exactly TWO sim ticks in 300 ticks — one per pulse window (the flags written at the tail of tick t gate tick t+1, so the pulses land at 120 and 240; mutation: remove the loop latch and every tick lands — red)");
  assert.equal(a.events, 2, "and exactly one events() drain per pulse (the loop gates BOTH legs — a half-gated sim would leak its queue)");
  assert.equal(b.ticks, 2, "the second sleeper keeps the identical count (shared cadence)");
  assert.equal(systemSteps, N, "the systems block ran EVERY tick — wake never gates systems (AC7(v))");
  const advancedTicks = sleepersAdvanced.filter((v) => v === 1).length;
  assert.equal(advancedTicks, 2, "the state() read-back agrees: advance TRUE exactly on the two pulse tails");
});

test("Decided 3 multi-placement honesty: a game advances if ANY of its placements advances — the OR is in the shape (the v1 room realizes one placement per game)", () => {
  const seen: Array<[string, boolean]> = [];
  const entry = { state: () => ({ phase: "control" }), pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }) };
  const player = { state: { x: 0, z: 0, yaw: 0 } };
  const wake = createWakeSystem({
    placements: [
      { volumeId: "cabinet-B0", gameId: "moon-patrol", x: 0, z: -2 }, // NEAR: always awake
      { volumeId: "cabinet-B1", gameId: "moon-patrol", x: 0, z: 60 }, // asleep
    ],
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: () => false,
    audit: false,
    onAdvance: (gameId, advance) => seen.push([gameId, advance]),
  });
  wake.step(59);
  assert.deepEqual(seen, [["moon-patrol", true]], "one placement near => the GAME advances every tick (the far placement's sleep cannot gate it)");
  const wake2calls: Array<[string, boolean]> = [];
  const wake2 = createWakeSystem({
    placements: [
      { volumeId: "cabinet-B0", gameId: "moon-patrol", x: 0, z: 60 },
      { volumeId: "cabinet-B1", gameId: "moon-patrol", x: -60, z: 0 },
    ],
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: () => false,
    audit: false,
    onAdvance: (gameId, advance) => wake2calls.push([gameId, advance]),
  });
  wake2.step(59);
  assert.deepEqual(wake2calls, [["moon-patrol", false]], "both placements asleep => the game sleeps (non-pulse tick)");
  wake2.step(119);
  assert.deepEqual(wake2calls.at(-1), ["moon-patrol", true], "at the pulse the game advances ONCE for the game (one onAdvance per gameId per step, the two placements collapsed by the OR)");
});

test("Decided 1 the chair law: occupiedAt alone forces a far+blind Cabinet awake — no scheduler row, no row NEEDED (the seat-side cabinet the scheduler never lists)", () => {
  const entry = { state: () => ({ phase: "control" }), pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }) };
  const player = { state: { x: 0, z: 0, yaw: 0 } };
  const seen: boolean[] = [];
  const wake = createWakeSystem({
    placements: [{ volumeId: "cabinet-S9", gameId: null, x: 0, z: 60 }], // never a scheduler row: gameId null
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: (volumeId) => volumeId === "cabinet-S9",
    audit: false,
    onAdvance: () => {},
  });
  wake.step(59);
  seen.push(wake.state().advance["cabinet-S9"] === true);
  assert.ok(seen[0], "occupied at a seat-side Cabinet: awake at a non-pulse tick (the CHAIR truth, seat.seatedAt — Decided 1)");
  assert.ok(wake.state().awakeIds.includes("cabinet-S9"), "and in the awake set read-back");
  // ... while the same pose leaves an unseated far Cabinet asleep.
  const wake2 = createWakeSystem({
    placements: [{ volumeId: "cabinet-S9", gameId: null, x: 0, z: 60 }],
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: () => false,
    audit: false,
    onAdvance: () => {},
  });
  wake2.step(59);
  assert.equal(wake2.state().advance["cabinet-S9"], false, "the same Cabinet, unseated, sleeps at tick 59");
});

test("ruling 5 the audit posture: forced awake for EVERY placement at every tick — while the wake system still RUNS (state() stays a live, open read-back, Decided 5 non-vacuity)", () => {
  let entryStateCalls = 0;
  const entry = {
    state: () => {
      entryStateCalls += 1;
      return { phase: "control" };
    },
    pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }),
  };
  const player = { state: { x: 0, z: 0, yaw: 0 } };
  const wake = createWakeSystem({
    placements: [
      { volumeId: "cabinet-B0", gameId: "moon-patrol", x: 0, z: 60 },
      { volumeId: "cabinet-B1", gameId: "pinball-X", x: -60, z: -40 },
    ],
    entry,
    player,
    eyeHeight: 1.6,
    occupiedAt: () => false,
    audit: true,
    onAdvance: () => {},
  });
  wake.step(59);
  const st = wake.state();
  assert.equal(st.audit, true, "the state() read-back REPORTS the posture (the l2 liveness leg reads it back)");
  assert.deepEqual([...st.awakeIds].sort(), ["cabinet-B0", "cabinet-B1"], "audit forces the awake set constant-true: every placement, computed or not");
  assert.deepEqual(st.advance, { "cabinet-B0": true, "cabinet-B1": true }, "every placement advances at a NON-pulse tick");
  assert.ok(entryStateCalls >= 1, "the wake pass STILL measured the ear under audit (the system runs; the forcing changes only the reported set — Decided 5: the read-back is the leg's evidence it is live-and-open)");
  wake.step(120);
  assert.equal(wake.state().tick, 120, "the reported tick moves (the audit read-back is not a frozen constant)");
});

// --- AC3: purity, closure, determinism -------------------------------------

test("AC3(i) purity scan on core/wake.ts: no clock, no host surface, no random, no node: import (the manager.test.ts:1223-1253 readdir idiom enrolled on this file; scanned on the COMMENT-STRIPPED code, the census idiom — this file's law comments MAY name the banned words)", () => {
  const code = stripComments(readFileSync(join(HERE, "wake.ts"), "utf8"));
  const banned = [/\bDate\b/, /\bperformance\b/, /Math\.random/, /\bwindow\b/, /\bdocument\b/, /requestAnimationFrame/, /setTimeout/, /setInterval/, /\blocalStorage\b/, /AudioContext/];
  for (const re of banned) {
    assert.ok(!re.test(code), `wake.ts's code must name no ${String(re)} (the tick path keeps the loop's accumulator as its only wall-time)`);
  }
  assert.ok(!/from "node:/.test(code), "no node: import in the wake core (AC3's census leg over core sources stays green)");
  assert.ok(!/\blocation\b/.test(code), "wake.ts reads no URL — the ?audit=1 flag is read in the DEVICE glue (main.ts), not in the law");
});

test("AC3(ii)/(iii) closure: wake.ts's imports stay inside {budget, tuning}; NO ci/ gate and NO core/contract module imports wake (AC7(iv))", () => {
  const code = stripComments(readFileSync(join(HERE, "wake.ts"), "utf8"));
  const specs = [...code.matchAll(/from "([^"]+)"/g)].map((m) => m[1]!);
  assert.deepEqual([...new Set(specs)].sort(), ["./audio/budget.ts", "./tuning.ts"], "the wake core sees exactly the budget pass and the tuning rows — no entry/player/seat imports (the ear and chair laws arrive structurally, injected by the wiring; mutation: import core/entry.ts and the closure reds — the sealed-replay law can never grow a wake dependency)");
  // AC7(iv): the wake module sits in NO gate/contract import closure.
  const gateDir = join(REPO, "ci");
  for (const f of readdirSync(gateDir)) {
    if (!f.endsWith(".mjs")) continue;
    assert.ok(!/from "[^"]*wake/.test(readFileSync(join(gateDir, f), "utf8")), `ci/${f} must never import core/wake.ts (AC7(iv))`);
  }
  for (const f of readdirSync(join(HERE, "contract"))) {
    if (!f.endsWith(".ts") || f.endsWith(".test.ts")) continue;
    assert.ok(!/from "[^"]*wake/.test(readFileSync(join(HERE, "contract", f), "utf8")), `core/contract/${f} must never import core/wake.ts (AC7(iv))`);
  }
});

test("AC3(iv) loop.ts keeps the accumulator as the sole wall-time: no Date/performance/random anywhere in the tick path (the 3.14 latch changed only the per-instance gate)", () => {
  const code = stripComments(readFileSync(join(HERE, "loop.ts"), "utf8"));
  assert.ok(!/\bperformance\b/.test(code), "loop.ts names no performance (wall time enters ONLY through config.now)");
  assert.ok(!/\bDate\b/.test(code), "loop.ts names no Date");
  assert.ok(!/Math\.random/.test(code), "loop.ts names no random");
  assert.ok(code.includes("const wall = config.now();"), "the accumulator leg stands byte-where it was (mutation: read performance.now() in the loop and AC3(iv) reds here first)");
});

test("AC3(ii) scripted-path wake determinism x2 + the 50-target synthetic pass: identical scripts, identical advance schedules", () => {
  // Scripted pose path: walk in, stand behind, turn, walk out — 400 ticks
  // of (x, z, yaw, occupiedForB0). The SAME script drives TWO rigs; the
  // per-tick advance schedules must be byte-identical.
  const script: Array<{ x: number; z: number; yaw: number; occ: boolean }> = [];
  for (let t = 1; t <= 400; t += 1) {
    const u = t / 400;
    script.push({
      x: 4 * Math.sin(t * 0.11),
      z: 18 - 24 * u,
      yaw: (t % 97) * 0.37,
      occ: t > 180 && t < 240,
    });
  }
  const schedule = () => {
    const out: string[] = [];
    const entry = { state: () => ({ phase: "control" }), pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }) };
    const player = { state: { x: 0, z: 0, yaw: 0 } };
    let occ = false;
    const wake = createWakeSystem({
      placements: [
        { volumeId: "cabinet-B0", gameId: "moon-patrol", x: 0, z: 0 },
        { volumeId: "cabinet-B1", gameId: "pinball", x: 0, z: 30 },
      ],
      entry,
      player,
      eyeHeight: 1.6,
      occupiedAt: (volumeId) => volumeId === "cabinet-B0" && occ,
      audit: false,
      onAdvance: () => {},
    });
    for (let t = 1; t <= script.length; t += 1) {
      const s = script[t - 1]!;
      (player.state as { x: number; z: number; yaw: number }).x = s.x;
      (player.state as { x: number; z: number; yaw: number }).z = s.z;
      (player.state as { x: number; z: number; yaw: number }).yaw = s.yaw;
      occ = s.occ;
      wake.step(t);
      out.push(`${String(t)}:${String(wake.state().awakeIds.join(","))}:${String(wake.state().advance["cabinet-B0"] ? 1 : 0)}${String(wake.state().advance["cabinet-B1"] ? 1 : 0)}`);
    }
    return out;
  };
  const runA = schedule();
  const runB = schedule();
  assert.deepEqual(runA, runB, "two runs of the SAME scripted pose/occupancy path yield byte-identical wake schedules (the predeterminism AC4's hash-currency legs stand on)");
  assert.ok(runA.some((r) => r.endsWith(":11")) && runA.some((r) => r.endsWith(":00")), "the script actually spans awake AND asleep stretches for B1 (a vacuous schedule would not prove determinism of the SLEEP path)");
  // 50-target synthetic pass (the scale row): 50 placements, 300 ticks.
  const many: WakePlacement[] = [];
  for (let i = 0; i < 50; i += 1) {
    many.push({ volumeId: `cabinet-X${String(i)}`, gameId: `game-${String(i)}`, x: Math.sin(i) * 30, z: Math.cos(i) * 30 });
  }
  const run = () => {
    const entry = { state: () => ({ phase: "control" }), pose: () => ({ x: 0, y: 1.6, z: 0, yaw: 0 }) };
    const player = { state: { x: 0, z: 0, yaw: 0 } };
    const wake = createWakeSystem({
      placements: many,
      entry,
      player,
      eyeHeight: 1.6,
      occupiedAt: () => false,
      audit: false,
      onAdvance: () => {},
    });
    const snaps: string[] = [];
    for (let t = 1; t <= 300; t += 1) {
      wake.step(t);
      const st = wake.state();
      snaps.push(`${String(st.awakeIds.length)}:${Object.values(st.advance).filter(Boolean).length}`);
    }
    return snaps;
  };
  assert.deepEqual(run(), run(), "50 targets x 300 ticks: identical schedules across runs (the room can grow; the pass is deterministic at scale)");
});

// --- AC6/AC7: the sleeper and the watchers ---------------------------------

test("AC6(ii) a GATED sleeper accrues ZERO stall samples over 10x the full stall window: the watcher counts GUARDED ticks, and a gated instance never reaches one (no quarantine, no fault record)", () => {
  const window = 10 * MAX_STALL_CYCLES * CABINET_PHASE_CYCLE_TICKS;
  const sim = {
    tick() {}, // a FROZEN sim: if it were ticked, the watcher would fire
    events: () => [],
    snapshot: () => ({}),
    stateHash: () => "constant-hash",
    attract() {},
    autoplay() {},
    play() {},
    mode: () => "attract" as const,
  };
  let wall = 0;
  const loop = createKernelLoop({ now: () => wall });
  const guard = guardInstance(sim as never, loop.supervisor, "sleepy-game", { tickCount: () => loop.tickCount });
  loop.addInstance("sleepy-game", guard.instance);
  loop.setAdvance("sleepy-game", false);
  for (let t = 0; t < window; t += 1) {
    wall += MS_PER_TICK;
    loop.step();
  }
  assert.equal(loop.tickCount, window, `${String(window)} kernel ticks ran`);
  assert.equal(loop.supervisor.faults.length, 0, "ZERO fault records over ten full stall windows (AC6(ii) verbatim: no stall, no quarantine, no ring entry — the watcher's guardedTicks never moved; containment.ts:129-147 byte-untouched)");
  assert.equal(guard.faulted(), false, "the Cabinet stays unquarantined while it sleeps");
  loop.setAdvance("sleepy-game", true);
  wall += MS_PER_TICK;
  loop.step();
  assert.ok(loop.supervisor.faults.length === 0, "waking it resumes guarded ticking WITHOUT a retroactive stall fault (the samples accrue from the wake forward only)");
});

// --- AC4/AC5/AC9: the sealed shape, the interlock, the literals -------------

test("AC4(iv) the sealed RunRecording field-set carries NO wake-set material: no camera/occupancy/yaw/cull/awake/frustum token in the row shape (planted cameraYaw REDs)", () => {
  const src = readFileSync(join(HERE, "recorder.ts"), "utf8");
  const m = /export interface RunRecording \{([\s\S]*?)\n\}/.exec(src);
  assert.ok(m != null, "the RunRecording interface is found (mutation: plant `cameraYaw: number;` inside this interface and this scan reds — AC4(iv) verbatim)");
  const body = stripComments(m![1]!);
  for (const token of [/camera/i, /occupancy/i, /yaw/i, /cull/i, /awake/i, /frustum/i, /wake/i]) {
    assert.ok(!token.test(body), `the sealed row shape carries no ${String(token)} field — the wake decision NEVER joins the deterministic recording bytes (CAP-18's replay promise: the row holds seed, inputs, hashes — nothing the sleep tier could fork)`);
  }
});

test("AC5(i) the interlock at the wake tier: over IDENTICAL listener/target inputs, computeBudget's inBudgetIds stays inside computeWake's awakeIds (auditable ⇒ awake, one pass)", () => {
  const listener = { x: 2, z: -3, yaw: 0.8 };
  const wakeTargets = [
    { volumeId: "cabinet-B0", x: 1, z: -1, visitorOccupied: false },
    { volumeId: "cabinet-B1", x: 20, z: 5, visitorOccupied: false },
    { volumeId: "cabinet-B2", x: 12, z: -12, visitorOccupied: true },
    { volumeId: "cabinet-B3", x: -40, z: 40, visitorOccupied: false },
  ];
  const budgetTargets = wakeTargets.map((t) => ({ ...t, hasRecipe: true }));
  const awake = new Set(computeWake(listener, wakeTargets));
  const decision = computeBudget(listener, budgetTargets);
  for (const id of decision.inBudgetIds) {
    assert.ok(awake.has(id), `${id} holds a budget seat but is not in the kernel wake set — the interlock broke (both consumers call the SAME awakeIdsOf pass; a fork here means somebody grew their own predicate)`);
  }
  assert.ok([...decision.awakeIds].sort().join(",") === [...awake].sort().join(","), "computeWake and computeBudget's awake lists are the SAME set on identical inputs (one predicate, one result)");
});

test("AC9(iii) no threshold literal in wake.ts: the stripped code names NO 6 / 0.5 / 120 / 4 — the tuning.ts rows are the only source (planted literal-120 REDs)", () => {
  const code = stripComments(readFileSync(join(HERE, "wake.ts"), "utf8"));
  for (const re of [/\b6\b/, /0\.5/, /\b120\b/, /\b4\b/]) {
    assert.ok(!re.test(code), `wake.ts holds no ${String(re)} literal — thresholds are the tuning.ts rows, read through the budget re-exports and the IDLE_PULSE_PERIOD_TICKS import (mutation: write tick % 120 in wake.ts and this scan reds, AC9(iii))`);
  }
  assert.ok(code.includes("IDLE_PULSE_PERIOD_TICKS"), "the pulse period IS read from the tuning row (the positive half of the AC9 pair)");
  assert.ok(code.includes("awakeIdsOf"), "the predicate is read from budget.ts (the positive half of the AC1 pair)");
});
