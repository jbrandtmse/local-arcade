// Story 3.10 (AC3 autoplay law): the authored AI drives a busy cabinet —
// the kernel supplies no controls in autoplay mode; the AI synthesizes the
// world inputs from the live world. Pins: every stub seed ends inside the
// hard bound (end tick x2 <= 30000 per the budget honesty law), twin runs
// with one seed are stateHash-identical per tick, the end drain carries the
// canonical pair in order, and the source stays inside the sandbox law:
// imports only its own sim tree, no rng read, no wall clock, no engine
// random/trig (the file is scanned directly here because ci/lint-bans.mjs
// gates the whole tree — this pin cites it per-file).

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
  const a = runToBreak(1982);
  const b = runToBreak(1982);
  assert.ok(a && b, 'both twins end');
  assert.equal(a.endTick, b.endTick);
  assert.deepEqual(a.hashes, b.hashes, 'every per-tick stateHash matches');
  assert.deepEqual(a.evs, b.evs, 'and the end drain matches whole (tick, type, payload)');
});

test('the end drain carries gameover -> scoreSubmitted -> gameEnded in order', () => {
  const run = runToBreak(1982);
  assert.ok(run, 'seed 1982 autoplay ends');
  const { evs, gi } = run;
  const end = evs[gi];
  if (end.type === 'gameEnded') {
    assert.equal(evs[gi - 1].type, 'scoreSubmitted', 'scoreSubmitted rides the same drain, right before gameEnded');
    assert.equal(evs[gi - 2].type, 'gameover', 'the raw gameover cue leads the pair');
    assert.deepEqual(end.payload, evs[gi - 1].payload, 'both pair rows carry the same score');
  } else {
    assert.equal(end.type, 'roundBreak');
  }
});

test('autoplay ignores kernel input entirely: a poisoned controls object changes nothing', () => {
  const g1 = createGameInstance(createSim, 8);
  const g2 = createGameInstance(createSim, 8);
  g1.autoplay(8);
  g2.autoplay(8);
  const POISON = {
    controls: {
      axes: { move: 1 },
      buttons: { jump: { down: true }, fire: { down: true } },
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
