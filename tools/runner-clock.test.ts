// Story 3.9 (CI rework iteration 2): the pins behind tools/runner-clock.mjs.
// The rework law is "re-anchor the allowance to a DERIVED runner-class
// figure — name the measured rate and where it is pinned". This file is
// where it is pinned: the floor's sanity against the entry law it must
// outrun, and the Patron first-run end tick as a headless RE-MEASUREMENT,
// not prose — the sim is deterministic (AD-4), so the same derived seed
// reaches the same canonical break tick on every machine, and this leg
// re-derives it every census. Drift the sim, its registry seed, or the
// derived-seed arithmetic and this leg reddens naming PATRON_FIRST_RUN_
// END_TICKS — the wait allowances that derive from it are constants in the
// QA suites, so they re-anchor with it (mutation: edit the constant in
// tools/runner-clock.mjs and both the pin and the derived budget comments
// go red together).
import test from "node:test";
import assert from "node:assert/strict";

import { createGameInstance } from "../core/contract/index.ts";
import { ENTRY_TIMEOUT_MS, ENTRY_TIMEOUT_TICKS } from "../core/entry.ts";
import { derivedSeed } from "../core/patrons/scheduler.ts";
import { cabinetPlacements } from "../core/room/cabinets.ts";
import { gameRegistry } from "../generated/game-registry.ts";
import { PATRON_FIRST_RUN_END_TICKS, RUNNER_CLASS_MIN_TICKS_PER_SEC, runnerAllowanceMs } from "./runner-clock.mjs";

const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;
const BOUND_TICKS = 30_000; // the same honesty bound games/moon-patrol/sim/autoplay.test.js runs under

test("the runner clock is a RATE law, not a boot figure: the floor is strictly slower than the entry law's 60 Hz design rate, and at that floor the entry law's OWN tick budget needs more wall than the entry law's wall figure — the drift guard the iteration-2 re-anchor rides; mutation: raise RUNNER_CLASS_MIN_TICKS_PER_SEC to the 60 Hz design rate and the entry-law drift assert flips red, collapsing every derived wait back toward a hand-picked boot allowance)", () => {
  assert.ok(
    RUNNER_CLASS_MIN_TICKS_PER_SEC > 0 && RUNNER_CLASS_MIN_TICKS_PER_SEC < 60,
    `the floor must sit strictly under the 60 Hz the entry law budgets (ENTRY_TIMEOUT_TICKS=${String(ENTRY_TIMEOUT_TICKS)} ticks inside ENTRY_TIMEOUT_MS=${String(ENTRY_TIMEOUT_MS)} ms), got ${String(RUNNER_CLASS_MIN_TICKS_PER_SEC)} — a floor at or above 60 means it was re-typed from the boot law, not measured off the runner class`,
  );
  assert.equal(runnerAllowanceMs(0), 0, "zero observed ticks costs zero allowance");
  assert.equal(runnerAllowanceMs(240, 120), 144_000, "allowance = (ticks + margin) / floor, in ms: 360 ticks at the 2.5 t/s floor is 144 s");
  assert.ok(
    runnerAllowanceMs(ENTRY_TIMEOUT_TICKS) > ENTRY_TIMEOUT_MS,
    `at the runner-class floor the entry law's whole ${String(ENTRY_TIMEOUT_TICKS)}-tick budget needs ${String(runnerAllowanceMs(ENTRY_TIMEOUT_TICKS))} ms — strictly MORE than the ${String(ENTRY_TIMEOUT_MS)} ms the 60 Hz entry law budgets — this is the witness that a TICK-progress wait can never ride a 60 Hz wall figure on the CI class (CI run 47951715471's recorded ~2.5-3 ticks/s)`,
  );
});

test("PATRON_FIRST_RUN_END_TICKS is RE-MEAASURED every census, not prose: the shipped room's first Patron autoplay run — the seed core/patrons/scheduler.ts launch() opens at (derivedSeed(registry seed, 0)) — reaches its canonical break at exactly this tick headless (AD-4), and the break is gameEnded: the CLEAN seal the wake-room-qa purity span bar waits for (mutation: drift the constant, e.g. 9590, and this leg reddens against the re-measurement — witnessed)", () => {
  const gameId = cabinetPlacements.find((p) => p.gameId != null)?.gameId;
  assert.ok(gameId != null, "the shipped room places a game — the purity leg's GAME is this placement");
  const entry = gameRegistry.find((e) => e.id === gameId);
  assert.ok(entry != null, `the registry carries the placed game ${String(gameId)}`);
  const runSeed = derivedSeed(entry.seed, 0); // scheduler.ts launch(): runCount 0 for the Patron's first run
  const g = createGameInstance(entry.createSim, runSeed);
  g.autoplay(runSeed);
  let endTick = -1;
  let endType = "";
  for (let t = 0; t < BOUND_TICKS; t++) {
    g.tick(DT, NOIN);
    const evs = g.events();
    const gi = evs.findIndex((e) => e.type === "gameEnded" || e.type === "roundBreak");
    if (gi >= 0) {
      endTick = t;
      endType = evs[gi]!.type;
      break;
    }
  }
  assert.ok(endTick >= 0, `seed ${String(runSeed)} (derivedSeed(${String(entry.seed)}, 0)) must reach a canonical break inside ${String(BOUND_TICKS)} ticks — the honesty bound`);
  assert.equal(endType, "gameEnded", `the first Patron run ends on gameEnded (the CLEAN seal the purity offer rides), got ${endType}`);
  assert.equal(
    endTick,
    PATRON_FIRST_RUN_END_TICKS,
    `PATRON_FIRST_RUN_END_TICKS drifted: the live first-Patron-run break re-measures at ${String(endTick)} for seed ${String(runSeed)}, constant says ${String(PATRON_FIRST_RUN_END_TICKS)} — every span-bar wait that derives the boot-to-offer tick requirement from this constant (tools/wake-room-qa.test.ts) re-anchors with the fix`,
  );
});
