// Story 3.10 (AC3 physics law): the world's motion is authored, classic-
// magnitude, and deterministic at the 1/120 substep. Pins: the jump arc
// (airtime/apex/reach from the authored constants), the speed law (slow
// floor, fast cap, accel), the fuel drain family, dry-fuel death, the
// invulnerability grace, the crater fall-overlap law, and the bullet law
// (cadence, ttl, up-clears the screen top).
// helpers.js is gone; this file inlines its own sandbox.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, jumpReach } from './world.js';
import { CFG } from './config.js';

const M = globalThis.Math;
const B = CFG.buggy;
const SUB = 1 / 120;

// the sandbox empties the authored course lists: physics legs drive long
// distances and must not trip over planted hazards or spawn events — the
// legs that need a hazard plant it themselves
const sandbox = (seed = 1) => {
  const w = createWorld({ seed, math: M });
  w.ground.length = 0;
  w.craters.length = 0;
  w.course.gates.length = 0;
  w.course.events.length = 0;
  return w;
};
const drive = (w, n, inp = {}) => { for (let i = 0; i < n; i++) step(w, SUB, inp); };

test('the jump arc: airtime and apex come from the authored constants', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  const y0 = w.buggy.y;
  drive(w, 1, { jump: true });
  assert.ok(!w.buggy.onGround, 'one substep of jump input launches the buggy');
  // the launch sets vy to -jumpV and the same substep integrates one
  // gravity increment (semi-implicit order — pinned exactly)
  assert.ok(Math.abs(w.buggy.vy - (-B.jumpV + B.grav * SUB)) < 1e-9, `vy after the launch substep: ${w.buggy.vy}`);
  let apex = y0;
  let ticks = 1;
  while (!w.buggy.onGround && ticks < 300) {
    step(w, SUB, {});
    ticks += 1;
    if (w.buggy.y < apex) apex = w.buggy.y;
  }
  const airtime = ticks * SUB;
  const expectedAir = (2 * B.jumpV) / B.grav; // 355*2/985 = 0.7208 s
  assert.ok(Math.abs(airtime - expectedAir) < 2 * SUB, `airtime ${airtime.toFixed(3)}s ~ ${expectedAir.toFixed(3)}s`);
  const expectedRise = (B.jumpV * B.jumpV) / (2 * B.grav); // ~63.9 px (continuous reference)
  // the 1/120 semi-implicit integration undershoots the continuous arc by
  // a pixel and change; 2 px is the honest pin band
  assert.ok(Math.abs(y0 - apex - expectedRise) < 2, `apex rise ${y0 - apex} ~ ${expectedRise.toFixed(1)}`);
  assert.equal(w.buggy.y, CFG.view.GROUND_Y, 'lands back on the ground plane');
});

test('jump reach is speed-scaled: 72 px at slow, 137 px at fast', () => {
  assert.ok(Math.abs(jumpReach(100) - 72.08) < 0.01);
  assert.ok(Math.abs(jumpReach(190) - 136.96) < 0.01);
  const w = sandbox();
  w.buggy.invuln = 0;
  const x0 = w.buggy.x;
  drive(w, 1, { jump: true });
  let ticks = 1;
  while (!w.buggy.onGround && ticks < 300) { step(w, SUB, {}); ticks += 1; }
  const travelled = w.buggy.x - x0;
  assert.ok(Math.abs(travelled - jumpReach(B.slow)) < 2, `ground-reach ${travelled.toFixed(1)} ~ jumpReach(slow)`);
});

test('speed law: slow is the floor, fast the cap, accel 260 px/s^2 between', () => {
  const w = sandbox();
  drive(w, 36, { right: true }); // 0.3 s of accel (still under the fast cap)
  const gained = w.buggy.speed - B.slow;
  assert.ok(Math.abs(gained - B.accel * 0.3) < 1, `accel over 0.3 s ~ ${B.accel * 0.3}`);
  drive(w, 1200, { right: true });
  assert.equal(w.buggy.speed, B.fast, 'speed caps at fast 190');
  drive(w, 1200, { left: true });
  assert.equal(w.buggy.speed, B.slow, 'speed floors at slow 100 (the buggy never stops)');
});

test('fuel drains per the authored family: 0.62/s at slow, 1.15/s at fast', () => {
  const slow = sandbox();
  drive(slow, 120, {});
  assert.ok(Math.abs(CFG.fuel.max - slow.fuel - CFG.fuel.drainSlow) < 1e-9, 'slow drain 0.62/s');
  const fast = sandbox();
  drive(fast, 1200, { right: true }); // reach the cap first
  const before = fast.fuel;
  drive(fast, 120, { right: true });
  assert.ok(Math.abs(before - fast.fuel - CFG.fuel.drainFast) < 1e-9, 'fast drain 1.15/s');
});

test('running dry is death: fuel hits zero, the buggy dies on the fuel law', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  w.fuel = 0.01;
  drive(w, 2, {});
  assert.equal(w.mode, 'dying', 'dry fuel kills');
  assert.equal(w.deathReason, 'fuel');
  assert.equal(w.lives, CFG.startLives - 1, 'a life is spent');
});

test('invulnerability grace: a hazard contact inside the window does not kill', () => {
  const w = sandbox();
  w.ground.push({ type: 'rock', size: 0, x: w.buggy.x + 10, w: 20, h: 18, hp: 1 });
  drive(w, 24, {}); // still inside the 1.0 s spawn invuln
  assert.equal(w.mode, 'running', 'no death while invulnerable');
  w.buggy.invuln = 0;
  drive(w, 2, {});
  assert.equal(w.mode, 'dying', 'the same hazard kills once the grace ends');
  assert.equal(w.deathReason, 'rock');
});

test('crater fall law: grounded overlap over 14 px kills, rim overlap survives', () => {
  const rim = sandbox();
  rim.buggy.invuln = 0;
  const holeEnd = rim.buggy.x + 10; // the hole's far lip 10 px into the buggy's footprint
  rim.craters.push({ type: 'crater', x1: holeEnd - 30, x2: holeEnd, width: 30, large: false, scored: false });
  drive(rim, 2, {});
  assert.equal(rim.mode, 'running', 'a 10 px rim clip is survivable (fallOverlap 14)');

  const deep = sandbox();
  deep.buggy.invuln = 0;
  deep.craters.push({ type: 'crater', x1: deep.buggy.x, x2: deep.buggy.x + 30, width: 30, large: false, scored: false });
  drive(deep, 2, {});
  assert.equal(deep.mode, 'dying', 'falling in (30 px overlap) kills');
  assert.equal(deep.deathReason, 'crater');
});

test('dying then respawns: the countdown is respawnDelay, then the running mode returns', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  w.fuel = 0.01;
  drive(w, 2, {});
  assert.equal(w.mode, 'dying');
  const tBefore = w.t;
  drive(w, Math.ceil((B.respawnDelay / SUB)) - 2, {});
  assert.equal(w.mode, 'dying', `still dying just before the ${B.respawnDelay} s countdown ends`);
  assert.equal(w.t, tBefore, 'a dying world freezes its clock');
  drive(w, 4, {});
  assert.equal(w.mode, 'running', 'respawn after the countdown');
  // the window was granted full at respawn; at most the handful of post-
  // respawn substeps in this leg have ticked it down (float-exact equality
  // across 190+ dt accumulations is not honest here)
  assert.ok(w.buggy.invuln <= B.invuln && w.buggy.invuln > B.invuln - 4 * SUB, 'respawn grants the full invulnerability window');
  // fuel returns to max at respawn; only the handful of post-respawn
  // running substeps in this leg may have begun draining it again
  assert.ok(w.fuel <= CFG.fuel.max && w.fuel > CFG.fuel.max - 4 * SUB * CFG.fuel.drainFast, 'respawn refuels');
});

test('bullet law: cadence 0.55 s, forward ttl 0.6 s, up clears the screen top', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  drive(w, 1, { fire: true });
  assert.ok(w.buggy.fwd && w.buggy.up, 'one volley: forward + up missiles');
  drive(w, 1, { fire: true });
  assert.ok(w.buggy.fireCd > 0, 'the volley rides the 0.55 s cadence');
  const fwd0 = w.buggy.fwd;
  drive(w, Math.ceil(0.7 / SUB), {});
  assert.notEqual(w.buggy.fwd, fwd0, 'the forward shot expires on its 0.6 s ttl');
  drive(w, 1, { fire: true });
  const up0 = w.buggy.up;
  assert.ok(up0.y > CFG.view.HUD_TOP, 'the up shot starts below the HUD band');
  drive(w, Math.ceil((up0.y - CFG.view.HUD_TOP) / 640 / SUB) + 2, {});
  assert.equal(w.buggy.up, null, 'the up shot leaves at the top of the screen');
});
