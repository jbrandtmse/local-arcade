// Story 3.9 (Game #2 autoplay law): the authored AI drives a busy cabinet —
// the kernel supplies no controls in autoplay mode; the AI synthesizes the
// world inputs from the live world. Pins: every stub seed ends inside the
// hard bound (end tick x2 <= 30000 per the budget honesty law), twin runs
// with one seed are stateHash-identical per tick, the end drain carries the
// canonical events in order, the seeded 1981 run reaches BOTH canonical end
// events inside the bound (roundBreak first — the wave clear — then the
// gameEnded triple with the next wave's run carrying on in between), and the
// source stays inside the sandbox law: own-tree imports only, no rng read,
// no wall clock, no engine random/trig (ci/lint-bans.mjs gates the whole
// tree; this pin cites it per-file).

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createGameInstance } from '../../../core/contract/index.ts';
import { createSim } from './index.js';

const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;
const STUB_SEEDS = [1, 5, 8, 42, 777];
const BOUND_TICKS = 30000; // honesty law (ci/l1-gate.test.ts): the recorded cap is 2x the measured end, hard bound here

function runToBreak(seed) {
  const g = createGameInstance(createSim, seed);
  g.autoplay(seed);
  const hashes = [];
  for (let t = 0; t < BOUND_TICKS; t++) {
    g.tick(DT, NOIN);
    hashes.push(g.stateHash());
    const evs = g.events();
    const gi = evs.findIndex((e) => e.type === 'gameEnded' || e.type === 'roundBreak');
    if (gi >= 0) return { endTick: t, evs, gi, hashes };
  }
  return null;
}

test('every stub seed reaches a canonical end event inside the hard bound', () => {
  for (const seed of STUB_SEEDS) {
    const run = runToBreak(seed);
    assert.ok(run, `seed ${seed}: the autoplay run must end inside ${BOUND_TICKS} ticks`);
    assert.ok(run.endTick * 2 <= BOUND_TICKS,
      `seed ${seed}: end at tick ${run.endTick} must satisfy end x2 <= ${BOUND_TICKS} (cap honesty)`);
  }
});

test('twin runs on one seed are stateHash-identical per tick (AD-4 determinism)', () => {
  const a = runToBreak(1981);
  const b = runToBreak(1981);
  assert.ok(a && b, 'both twins end');
  assert.equal(a.endTick, b.endTick);
  assert.deepEqual(a.hashes, b.hashes, 'every per-tick stateHash matches');
  assert.deepEqual(a.evs, b.evs, 'and the end drain matches whole (tick, type, payload)');
});

test('the FIRST canonical end event for seed 1981 is the wave-clear roundBreak (the gameover -> scoreSubmitted -> gameEnded drain triple is pinned by the next leg, which drives to it — a leg must not name an assertion it cannot reach: for seed 1981 this run ends at the wave-1 clear, tick 1391; mutation: drop the clear -> roundBreak mapping in drainedEvents and this finder never lands a canonical end, red here)', () => {
  const run = runToBreak(1981);
  assert.ok(run, 'seed 1981 autoplay ends');
  const { evs, gi } = run;
  assert.equal(evs[gi].type, 'roundBreak', 'autoplay clears wave 1 before it can die — the first canonical end event is the wave clear, not the triple');
});

test('seed 1981 reaches BOTH canonical end events inside the bound: roundBreak (wave clear) first, then the gameEnded triple on a later wave', () => {
  const g = createGameInstance(createSim, 1981);
  g.autoplay(1981);
  let breakTick = -1;
  let end = null;
  for (let t = 0; t < BOUND_TICKS && end === null; t++) {
    g.tick(DT, NOIN);
    const evs = g.events();
    for (const e of evs) if (e.type === 'roundBreak' && breakTick < 0) breakTick = t;
    const gi = evs.findIndex((e) => e.type === 'gameEnded');
    if (gi >= 0) end = { t, evs, gi };
  }
  assert.ok(breakTick >= 0, `the wave-clear roundBreak must come inside ${BOUND_TICKS} ticks`);
  assert.ok(end, `the seeded run must reach gameEnded (lives out) inside ${BOUND_TICKS} ticks`);
  assert.ok(breakTick < end.t, 'the clear precedes the death: the run continues on the next wave');
  assert.ok(end.gi >= 2, 'the triple rides one drain');
  assert.equal(end.evs[end.gi - 1].type, 'scoreSubmitted');
  assert.equal(end.evs[end.gi - 2].type, 'gameover');
  assert.deepEqual(end.evs[end.gi].payload, end.evs[end.gi - 1].payload, 'same score on both pair rows');

  // the continuation is the same run: after the clear the next wave stands,
  // carrying score and lives (deleting the drain-site clear branch strands
  // the run in an empty field — this is witness 4's permanent leg)
  const b = createGameInstance(createSim, 1981);
  b.autoplay(1981);
  for (let t = 0; t <= breakTick; t++) {
    b.tick(DT, NOIN);
    b.events();
  }
  const afterBreak = b.snapshot().world;
  assert.equal(afterBreak.wave, 2, 'the run continues on wave 2 right after the clear');
  assert.equal(afterBreak.waveCleared, false, 'the new wave is live, not still cleared');
  assert.equal(afterBreak.done, false, 'and not dead');
  assert.ok(afterBreak.score > 0, 'the cleared wave score carries into it');
});

test('autoplay ignores kernel input entirely: a poisoned controls object changes nothing', () => {
  const g1 = createGameInstance(createSim, 8);
  const g2 = createGameInstance(createSim, 8);
  g1.autoplay(8);
  g2.autoplay(8);
  const POISON = {
    controls: {
      axes: { move: 1 },
      buttons: { start: { down: true }, fire: { down: true } },
    },
  };
  for (let t = 0; t < 600; t++) {
    g1.tick(DT, NOIN);
    g2.tick(DT, POISON);
    assert.equal(g2.stateHash(), g1.stateHash(), `tick ${t}: busy-cabinet input must not steer the sim`);
    g1.events();
    g2.events();
  }
});

test('autoplay.js is sandbox-clean: own-tree imports only, no rng/clock/engine-random read', () => {
  const src = readFileSync(path.join(import.meta.dirname, 'autoplay.js'), 'utf8');
  for (const m of src.matchAll(/from\s+'([^']+)'/g)) {
    assert.ok(m[1].startsWith('./'), `autoplay.js may import only its own sim tree, saw: ${m[1]}`);
  }
  const banned = [
    /\bMath\.random\b/, /\bMath\.(sin|cos|tan|asin|acos|atan2|atan|pow|exp|log|log2|log10|hypot|cbrt|expm1|log1p|sinh|cosh|tanh|asinh|acosh|atanh)\b/,
    /\*\*/, /\b(Date|performance)\b/, /\brequestAnimationFrame\b/, /\bfetch\b/, /\bmakeRng\b/,
  ];
  for (const re of banned) {
    assert.ok(!re.test(src), `autoplay.js must not contain ${re}`);
  }
});
