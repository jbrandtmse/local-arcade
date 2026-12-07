// Story 3.9 (Game #2 sim pins): the sim half's contract behavior — attract-
// clock liveness, the play(seed) rebuild + snapshot plainness + rng cursors,
// the fire/explode event surfacing, the gameover triple (gameover ->
// scoreSubmitted -> gameEnded, same drain) with the dead world frozen, and
// the wave-clear roundBreak + next-wave continuation observed through the
// real wrapper at a pinned deterministic tick. The align-and-sidestep planner
// below is the test's OWN policy (authored here on purpose — the pin must
// not be autoplay.js's own AI; an earlier copy of it is what the seed-1
// clear tick was measured against). The dive-double leg drives world.js
// directly with an injected math stub — the injection is exactly why the
// sim never touches the engine's Math.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameInstance } from '../../../core/contract/index.ts';
import { createSim } from './index.js';
import { createWorld, step as worldStep, drainFx, waveSize, SCORE_TYPE, DIVE_MULT, PLAY_W, SHIP_Y } from './world.js';

const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;

// The test's own planner: nearest rank as target, sidestep a diver falling
// onto the fighter, otherwise align and fire. Independent of autoplay.js —
// the clear pin must not lean on the shipped AI.
function decide(w) {
  let target = null;
  let best = -1;
  for (const e of w.enemies) {
    if (!e.alive) continue;
    const adx = Math.abs(e.x - w.ship.x);
    if (target === null || adx < best) {
      target = e;
      best = adx;
    }
  }
  if (!target) return { move: 0, fire: false };
  const dx = target.x - w.ship.x;
  if (target.diving !== null && target.diving.p < 1.2 && Math.abs(dx) < 14 && target.y < 48) {
    return { move: dx >= 0 ? -1 : 1, fire: false };
  }
  return { move: dx < -2 ? -1 : dx > 2 ? 1 : 0, fire: Math.abs(dx) <= 4 };
}
const IN = (u) => ({ controls: { axes: { move: u.move }, buttons: { fire: { down: u.fire } } } });

test('attract liveness: the attract clock advances on kernel ticks', () => {
  const g = createGameInstance(createSim, 7);
  assert.equal(g.mode(), 'attract');
  const snap0 = g.snapshot();
  assert.equal(snap0.mode, 'attract');
  assert.equal(snap0.attractT, 0);
  let prevHash = g.stateHash();
  for (let t = 0; t < 20; t++) {
    g.tick(DT, NOIN);
    const h = g.stateHash();
    assert.notEqual(h, prevHash, `tick ${t}: attract tick must advance the state hash`);
    prevHash = h;
  }
  const snap = g.snapshot();
  assert.ok(Math.abs(snap.attractT - 20 / 60) < 1e-9, 'attractT counts kernel ticks, not wall clock');

  // same length, same seed -> same attract state (liveness is deterministic)
  const g2 = createGameInstance(createSim, 7);
  for (let t = 0; t < 20; t++) g2.tick(DT, NOIN);
  assert.deepEqual(g2.snapshot(), snap);
});

test('play(seed) rebuilds from the kernel seed; same seed replays identically', () => {
  const seq = (g, seed) => {
    g.play(seed);
    for (let t = 0; t < 600; t++) {
      g.tick(DT, { controls: { axes: { move: 1 }, buttons: { fire: { down: t % 30 < 3 } } } });
      g.events(); // drain like the loop does
    }
    return g.snapshot();
  };
  const a = createGameInstance(createSim, 1);
  const b = createGameInstance(createSim, 1);
  const snapA = seq(a, 42);
  const snapB = seq(b, 42);

  assert.equal(snapA.mode, 'play');
  assert.equal(typeof snapA.world.rngCursor, 'number', 'the world rng cursor must be plain in the snapshot (AD-4)');
  assert.deepEqual(snapB, snapA, 'same seed + same inputs -> identical world state');
  assert.equal(a.stateHash(), b.stateHash());

  // the seed reaches the world generator: a different seed diverges
  const c = createGameInstance(createSim, 1);
  const snapC = seq(c, 43);
  assert.notEqual(c.stateHash(), a.stateHash(), 'the handed-over seed must reach the world rng');

  // JSON round-trip: every live snapshot field is plain data
  assert.deepEqual(JSON.parse(JSON.stringify(snapA)), snapA, 'snapshot must survive JSON round-trip (toPlain-able)');
  assert.ok(Array.isArray(snapA.kernelRng) && snapA.kernelRng.length === 4, 'the kernel rng cursor travels too');
});

test('fire and explode surface as zero-payload events through the wrapper', () => {
  const g = createGameInstance(createSim, 1);
  g.play(1);
  const seen = [];
  for (let t = 0; t < 900 && !seen.some((e) => e.type === 'explode'); t++) {
    g.tick(DT, IN(decide(g.snapshot().world)));
    seen.push(...g.events());
  }
  assert.ok(seen.some((e) => e.type === 'fire'), 'the fighter\'s shot rides as a zero-payload event (the impulse mapping and the presentation bind it)');
  assert.ok(seen.some((e) => e.type === 'explode'), 'a downed rank rides as an explode event (the flinch impulse binds it)');
});

test('gameover drains gameover, scoreSubmitted, then gameEnded, same tick', () => {
  const g = createGameInstance(createSim, 8);
  g.play(8);
  let found = null;
  for (let t = 0; t < 40000 && found === null; t++) {
    g.tick(DT, NOIN); // hands off: divers pick the stationary fighter, one life at a time
    const evs = g.events();
    const gi = evs.findIndex((e) => e.type === 'gameEnded');
    if (gi >= 0) found = { t, evs, gi };
  }
  assert.ok(found, 'the hands-off run reaches game over');
  const { evs, gi } = found;
  assert.ok(gi >= 2, 'the raw gameover cue + scoreSubmitted come out before gameEnded in the same drain');
  assert.equal(evs[gi - 1].type, 'scoreSubmitted');
  assert.equal(evs[gi - 2].type, 'gameover', 'the raw gameover cue rides the same drain (the impulse mapping binds its slam)');
  assert.equal(typeof evs[gi - 1].payload.score, 'number');
  assert.deepEqual(evs[gi].payload, evs[gi - 1].payload, 'scoreSubmitted and gameEnded carry the same score');

  // after game over the world stays frozen: no further events, no mutation
  const before = g.stateHash();
  g.tick(DT, NOIN);
  assert.deepEqual(g.events(), [], 'a dead world emits nothing');
  assert.equal(g.stateHash(), before, 'and it mutates nothing');
});

test('hit costs a life and pays the hit fx before the gameover triple — three hits, three lives, in order', () => {
  const g = createGameInstance(createSim, 8);
  g.play(8);
  const events = [];
  let livesSeen = [];
  for (let t = 0; t < 40000 && !events.some((e) => e.type === 'gameEnded'); t++) {
    g.tick(DT, NOIN);
    const evs = g.events();
    events.push(...evs);
    if (evs.some((e) => e.type === 'hit')) livesSeen.push(g.snapshot().world.lives);
  }
  const hits = events.filter((e) => e.type === 'hit').length;
  assert.equal(hits, 2, 'two paid hits on three lives — the third costs the last life and pays gameover, not hit');
  assert.deepEqual(livesSeen, [2, 1], 'each hit decrements exactly one life, in order');
});

// ---- the clear pin: the test's own deterministic policy drives the sim to
// roundBreak. Measured against this exact code (Story 3.9): seed 1 clears at
// tick 1175 with score 1850 and one life left standing. The continuation is
// the load-bearing half — the drain site rebuilds wave 2 inside the SAME
// tick, carrying score and lives (delete the clear branch and the run sits
// in an empty field: no later threat, no canonical end, l1-gate red —
// witness 4's shape).

test('wave clear pays roundBreak through the wrapper, at the pinned tick, and continues on the next wave', () => {
  const SEED = 1;
  const CLEAR_TICK = 1175; // pinned replay identity (measured on this code)
  const CLEAR_SCORE = 1850; // clear score pinned as the determinism witness
  const g = createGameInstance(createSim, SEED);
  g.play(SEED);
  let breakTick = -1;
  for (let t = 0; t < 1300 && breakTick < 0; t++) {
    g.tick(DT, IN(decide(g.snapshot().world)));
    for (const e of g.events()) {
      if (e.type === 'roundBreak') breakTick = t;
      assert.notEqual(e.type, 'gameEnded', 'the pinned policy must not die before the clear');
    }
  }
  assert.equal(breakTick, CLEAR_TICK, 'roundBreak must land on the pinned deterministic tick');
  const atBreak = g.snapshot().world;
  assert.equal(atBreak.score, CLEAR_SCORE, 'clear score pinned');
  assert.equal(atBreak.lives, 1, 'one life carried through the wave (the hits the pin survived are part of the witness)');

  // the same tick's drain site already rebuilt the next wave: the run
  // continues with score and lives on a fresh formation from the run seed
  assert.equal(atBreak.wave, 2, 'the next wave stands inside the clear tick');
  assert.equal(atBreak.t, 0, 'the new wave starts its own clock');
  assert.equal(atBreak.ship.x, PLAY_W / 2, 'the fighter respawns center-low');
  assert.equal(atBreak.enemies.length, waveSize(2), 'the next formation is authored, not leftover');
  assert.equal(atBreak.waveCleared, false, 'and it is live');

  // continuation window: the policy keeps fighting the new wave without dying
  for (let t = 0; t < 300; t++) {
    g.tick(DT, IN(decide(g.snapshot().world)));
    for (const e of g.events()) {
      assert.notEqual(e.type, 'gameEnded', 'the pinned policy survives the continuation window');
    }
  }
});

test('a diver pays double where the same formation rank pays single (the rules-card law)', () => {
  // the injected math stub pins the sway to zero — the world reads ONLY the
  // injected math, so the test controls the field without touching the engine
  const silent = { sin: () => 0 };
  const mk = (diving) => {
    const w = createWorld({ seed: 3, math: silent });
    const target = w.enemies[0];
    for (const e of w.enemies) if (e !== target) e.alive = false;
    target.hx = PLAY_W / 2;
    target.sx = PLAY_W / 2;
    target.sy = 120;
    target.tx = PLAY_W / 2;
    target.diving = diving ? { p: 0.5 } : null;
    w.diveT = 1e9; // no scheduling reads in this window
    w.ship.x = PLAY_W / 2;
    return w;
  };
  const shootDown = (w) => {
    let fire = false;
    for (let i = 0; i < 200; i++) {
      fire = !fire; // rising edge only: alternate the button
      worldStep(w, DT, { fire });
      if (drainFx(w).includes('explode')) return w.score;
    }
    return -1;
  };
  const base = shootDown(mk(false));
  const doubled = shootDown(mk(true));
  assert.ok(base > 0 && doubled > 0, 'both shot-downs land');
  assert.equal(base, SCORE_TYPE[0], 'the formation rank pays its class table');
  assert.equal(doubled, SCORE_TYPE[0] * DIVE_MULT, 'the same rank shot down mid-dive pays double (rules.txt law)');
});

test('live world stays snapshot-plain (diving objects and fx arrays clone)', () => {
  const w = createWorld({ seed: 1, math: globalThis.Math });
  let fire = false;
  for (let i = 0; i < 600; i++) {
    fire = !fire;
    worldStep(w, DT, { right: i % 97 < 40, left: i % 97 >= 60, fire });
  }
  assert.ok(w.enemies.some((e) => !e.alive), 'the volley downed ranks');
  assert.ok(w.enemies.some((e) => e.diving !== null && e.alive) || w.score > 0, 'dives or kills happened — the field is live');
  const { rng, math, ...rest } = w;
  const clone = structuredClone(rest);
  assert.deepEqual(JSON.parse(JSON.stringify(clone)), clone, 'the plain projection stays JSON-plain with live diving objects');
  assert.equal(typeof rng.getState(), 'number', 'the world cursor is readable for the snapshot');
});

test('attract() returns a LIVE wave-1 world to the attract mode (seat release; the PRD breathing formation, AD-8 Dead Machine law)', () => {
  const g = createGameInstance(createSim, 3);
  g.play(3);
  g.tick(DT, NOIN);
  assert.equal(g.mode(), 'play');
  g.attract();
  assert.equal(g.mode(), 'attract');
  assert.equal(g.snapshot().attractT, 0, 'the mode switch restarts the attract clock (no stale phase debt)');
  const atAttract = g.snapshot().world;
  assert.equal(atAttract.wave, 1, 'the attract field is a fresh wave-1 formation, not the run leftovers');
  assert.equal(atAttract.t, 0, 'the field clock restarts with the rebuild — the play world had already ticked (this is the discriminator: drop the rebuild and t carries the run clock, red here)');
  assert.equal(atAttract.enemies.length, waveSize(1), 'the full authored formation stands');
  assert.ok(atAttract.enemies.every((e) => e.alive), 'every rank lives — after a finished run the attract screen never shows a graveyard (mutation: drop the createWorld rebuild from attract() in sim/index.js and the post-play attract field carries the run wave/lives — wave 1 is the run seed rebuilt, red here)');
  assert.equal(atAttract.score, 0, 'the attract field starts at zero — a run score is state debt too');
  assert.equal(atAttract.lives, 3, 'and a full complement of lives (START_LIVES)');
  let prevHash = g.stateHash();
  g.tick(DT, NOIN);
  assert.notEqual(g.stateHash(), prevHash, 'attract liveness resumes right away');
});
