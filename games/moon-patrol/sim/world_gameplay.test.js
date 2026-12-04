// Story 3.10 (AC3 gameplay law + DW-25): the authored hazard/scoring rules.
// Pins the classic-magnitude scoring family (spec: magnitude family, no
// rescale), crater/rock/plant/tank scoring, the mine hitbox law (grounded-
// only, inset), DW-25's planted-minefield respawn pad (the pad filter must
// carry BOTH span shapes), checkpoints (minor refill, major bonus judged
// against avgTime), extra lives, the lander/hover/bomb/tank-shell enemy
// laws, and the course-finish clear bonus. helpers.js is gone; this file
// inlines its own sandbox; the sandbox empties the authored course's
// ground/gates/events lists so each leg plants exactly its own hazard.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, step, drainFx } from './world.js';
import { extent } from './course.js';
import { CFG, scoreFor } from './config.js';

const M = globalThis.Math;
const B = CFG.buggy;
const SUB = 1 / 120;
const GY = CFG.view.GROUND_Y;

const sandbox = (seed = 1) => {
  const w = createWorld({ seed, math: M });
  w.ground.length = 0;
  w.craters.length = 0;
  w.course.gates.length = 0;
  w.course.events.length = 0;
  return w;
};
const drive = (w, n, inp = {}) => { for (let i = 0; i < n; i++) step(w, SUB, inp); };

// one forward volley onto a planted ground object; returns the score delta
const shootGround = (w, o, maxSubsteps = 60) => {
  w.ground.push(o);
  w.buggy.x = o.x - 60;
  w.buggy.fireCd = 0;
  w.buggy.fwd = null;
  w.buggy.up = null;
  const before = w.score;
  drive(w, 1, { fire: true });
  let guard = 0;
  while (w.buggy.fwd !== null && guard < maxSubsteps) { drive(w, 1, {}); guard += 1; }
  return w.score - before;
};

// ---- scoring magnitudes (spec: classic magnitudes pinned, no rescale) ----

test('rock scoring pins the authored family: small 50, medium 80, double 100 hit / 200 kill', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  assert.equal(shootGround(w, { type: 'rock', size: 0, x: 5100, w: 16, h: 14, hp: 1 }), 50, 'small rock 50');
  assert.equal(shootGround(w, { type: 'rock', size: 1, x: 5100, w: 24, h: 17, hp: 1 }), 80, 'medium rock 80');

  // double: first hit scores rockBigHit 100 and leaves the half form
  const dbl = { type: 'rock', size: 2, x: 5100, w: 34, h: 22, hp: 2 };
  assert.equal(shootGround(w, dbl), 100, 'double-rock first hit 100');
  const half = w.ground.find((o) => o.type === 'rock');
  assert.ok(half && half.half === true, 'the double becomes the half-destroyed form');
  assert.equal(shootGround(w, half), 200, 'double-rock kill 200');

  // half-rock pass: driving past a half rock pays the rockHalfPassed row
  const w2 = sandbox();
  w2.buggy.x = 5100;
  w2.ground.push({ type: 'rock', size: 1, x: 5000, w: 24, h: 17, hp: 9, half: true, passScored: false });
  const before = w2.score;
  drive(w2, 30, {});
  assert.equal(w2.score - before, scoreFor(0, 'rockHalfPassed'), 'the beginner half-pass row is the table value (100; champion 180)');
});

test('crater pass scores small 50 / large 100 exactly once', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9; // never die: this leg only wants pass-scoring
  w.craters.push({ type: 'crater', x1: 200, x2: 230, width: 30, large: false, scored: false });
  w.craters.push({ type: 'crater', x1: 260, x2: 310, width: 50, large: true, scored: false });
  const before = w.score;
  drive(w, 400, {}); // drive past both (the pass law reads the x-behind rule)
  assert.equal(w.score - before, 150, '50 + 100 for one small and one large crater (beginner rows)');
  assert.ok(w.craters.every((c) => c.scored), 'each crater scores exactly once');
  drive(w, 60, {});
  assert.equal(w.score - before, 150, 'no double-score on the same crater');
});

test('plant kill pays 100 plus its authored bonus family member', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9;
  const paid = shootGround(w, { type: 'plant', x: 5100, w: 18, h: 26, hp: 1, inCrater: true, bonus: 500 });
  assert.equal(paid, 100 + 500, 'plant 100 + bonus pick (a plantBonus family member)');
  assert.ok(CFG.score.plantBonus.includes(500), 'the bonus rides the authored family');
});

test('the mine hitbox law: grounded contact on the inset box kills; mid-air survives; mines are unshootable', () => {
  const grounded = sandbox();
  grounded.buggy.invuln = 0;
  grounded.ground.push({
    type: 'minefield', x1: 120, x2: 140,
    mines: [{ type: 'mine', x: 122, w: 15, h: 12 }],
  });
  drive(grounded, 240, {}); // drive 2 s into the mine
  assert.equal(grounded.mode, 'dying', 'grounded mine contact kills');
  assert.equal(grounded.deathReason, 'mine');

  // mid-air crossing survives: the mine sits 22 px ahead of a standing
  // buggy; one slow jump (reach 72) carries the buggy over it airborne
  const air = sandbox();
  air.buggy.invuln = 0;
  air.buggy.x = 100;
  air.ground.push({
    type: 'minefield', x1: 120, x2: 140,
    mines: [{ type: 'mine', x: 122, w: 15, h: 12 }],
  });
  drive(air, 90, { jump: true });
  assert.equal(air.mode, 'running', 'the airborne crossing of a mine survives (grounded-only law)');

  // the inset law: the mine hitbox is inset +3/-6, so the buggy's edge
  // overlapping only the mine's extreme edge does not kill
  const edge = sandbox();
  edge.buggy.invuln = 0;
  edge.buggy.x = 100;
  edge.ground.push({
    type: 'minefield', x1: 133, x2: 153,
    mines: [{ type: 'mine', x: 133, w: 15, h: 12 }], // inset hitbox spans 136..145
  });
  drive(edge, 2, {}); // the buggy's right edge reaches ~135.7: inside the drawn mine, outside the inset
  assert.equal(edge.mode, 'running', 'the inset spares the extreme edge');
  drive(edge, 12, {}); // the inset is reached: the same mine now kills
  assert.equal(edge.mode, 'dying', 'once the inset box is overlapped the mine kills');
  assert.equal(edge.deathReason, 'mine');

  // mines are unshootable: the forward shot passes over the field
  const shoot = sandbox();
  shoot.buggy.invuln = 1e9;
  const field = { type: 'minefield', x1: 5100, x2: 5140, mines: [{ type: 'mine', x: 5110, w: 15, h: 12 }] };
  shoot.ground.push(field);
  shoot.buggy.x = 5040;
  shoot.buggy.fireCd = 0;
  drive(shoot, 1, { fire: true });
  let guard = 0;
  while (shoot.buggy.fwd !== null && guard < 80) { drive(shoot, 1, {}); guard += 1; }
  assert.ok(shoot.ground.includes(field), 'the forward shot passes over minefields (unshootable law)');
});

test('DW-25: the respawn pad removes every live hazard that spans it, both x/w and x1/x2 shapes', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  // park hazards across the future pad: the pad is buggy.x-80 .. buggy.x+240
  const px = w.buggy.x;
  const field = {
    type: 'minefield', x1: px - 40, x2: px + 100,
    mines: [{ type: 'mine', x: px - 40, w: 15, h: 12 }, { type: 'mine', x: px + 60, w: 15, h: 12 }],
  };
  w.ground.push(field);
  const rock = { type: 'rock', size: 0, x: px + 200, w: 16, h: 13, hp: 1 };
  w.ground.push(rock);
  const farField = { type: 'minefield', x1: px + 320, x2: px + 400, mines: [{ type: 'mine', x: px + 330, w: 15, h: 12 }] };
  w.ground.push(farField);
  const farRock = { type: 'rock', size: 0, x: px + 440, w: 16, h: 13, hp: 1 };
  w.ground.push(farRock);
  const crater = { type: 'crater', x1: px + 150, x2: px + 180, width: 30, large: false, scored: false };
  w.craters.push(crater);

  // die once on the fuel law, then respawn: the pad must clear everything it spans
  w.fuel = 0.01;
  drive(w, 2, {});
  assert.equal(w.mode, 'dying');
  assert.equal(w.deathReason, 'fuel');
  drive(w, Math.ceil(B.respawnDelay / SUB) + 4, {});
  assert.equal(w.mode, 'running', 'respawn happened');

  assert.ok(!w.ground.includes(field), 'the x1/x2-spanning minefield ON the pad is removed (DW-25)');
  assert.ok(!w.ground.includes(rock), 'the x/w-spanning rock on the pad is removed');
  assert.ok(!w.craters.includes(crater), 'the crater on the pad is removed');
  assert.ok(w.ground.includes(farField), 'the far minefield survives (pad reach is x+240)');
  assert.ok(w.ground.includes(farRock), 'the far rock survives');
  assert.equal(w.buggy.y, GY, 'the buggy stands on solid ground');
  assert.ok(w.buggy.onGround, 'grounded at respawn');
  assert.ok(w.buggy.invuln <= B.invuln && w.buggy.invuln > B.invuln - 4 * SUB, 'the full invulnerability window is granted at respawn');
  // fuel returns to max at respawn; only the few post-respawn running
  // substeps of this leg may have begun draining it again
  assert.ok(w.fuel <= CFG.fuel.max && w.fuel > CFG.fuel.max - 4 * SUB * CFG.fuel.drainFast, 'the respawn refuels');
});

// DW-25 beyond the dev tier (QA, Story 3.10): the pad filter must clear
// BOTH span shapes at BOTH pad edges. Mutations: drop 'minefield' from
// course.js extent()'s x1/x2 branch (the minefield reads NaN, NaN never
// filters) and both legs below RED — the minefield asserts; swap the x/w
// fallback to [NaN, NaN] and the leg above REDs on its rock assert.

test('DW-25 QA: a crater+minefield OVERLAP at the pad edge is cleared whole — no surviving hazard span touches the pad', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  // kill first: the buggy's x is FROZEN for the whole dying phase (step()'s
  // dying branch returns before any movement), so hazards planted now sit at
  // the exact pad the respawn filter will read (pad: px-80 .. px+240).
  // 0.001 fuel < one substep's drain (drainSlow/SUB = 0.0052) -> dies now.
  w.fuel = 0.001;
  drive(w, 1, {});
  assert.equal(w.mode, 'dying', 'the fuel kill arms the respawn');
  assert.equal(w.deathReason, 'fuel');
  const px = w.buggy.x;
  // an overlapping crater+minefield pair sitting across the pad's RIGHT edge:
  // the crater straddles it, the minefield overlaps the crater and straddles it too
  const crater = { type: 'crater', x1: px + 200, x2: px + 260, width: 60, large: false, scored: false };
  const field = {
    type: 'minefield', x1: px + 230, x2: px + 300,
    mines: [{ type: 'mine', x: px + 235, w: 15, h: 12 }, { type: 'mine', x: px + 270, w: 15, h: 12 }],
  };
  w.craters.push(crater);
  w.ground.push(field);
  // survivors: a crater TOUCHING the right edge (x1 exactly padR) and a field
  // starting beyond it — touching is not overlapping (half-open overlap law)
  const edgeCrater = { type: 'crater', x1: px + 240, x2: px + 280, width: 40, large: false, scored: false };
  const farField = { type: 'minefield', x1: px + 260, x2: px + 320, mines: [{ type: 'mine', x: px + 265, w: 15, h: 12 }] };
  w.craters.push(edgeCrater);
  w.ground.push(farField);

  drive(w, Math.ceil(B.respawnDelay / SUB) + 4, {});
  assert.equal(w.mode, 'running', 'respawn happened');

  assert.ok(!w.craters.includes(crater), 'the edge-straddling crater of the overlap pair is removed');
  assert.ok(!w.ground.includes(field), 'the x1/x2 minefield overlapping the crater is removed too (both shapes, same moment — DW-25)');
  assert.ok(w.craters.includes(edgeCrater), 'a crater merely TOUCHING the pad edge survives (x1 == padR is no overlap)');
  assert.ok(w.ground.includes(farField), 'the beyond-pad minefield survives');

  // the sweep law: NO hazard that survived the filter has an extent (the
  // shared two-shape span law from course.js) overlapping the pad the buggy
  // actually spawned into — whatever the shape, whatever the edge
  const padL = px - 80;
  const padR = px + 240;
  for (const o of [...w.ground, ...w.craters]) {
    const [s, e] = extent(o);
    assert.ok(!(e > padL && s < padR), `no surviving ${o.type} span [${s}, ${e}] may overlap the respawn pad [${padL}, ${padR}] (DW-25)`);
  }
});

test('DW-25 QA: a minefield straddling exactly ONE pad edge is cleared; edge-touching fields survive', () => {
  const w = sandbox();
  w.buggy.invuln = 0;
  w.fuel = 0.001; // < one substep's drain -> the fuel kill lands on the first substep
  drive(w, 1, {});
  assert.equal(w.mode, 'dying', 'the fuel kill fires (the mine contact law cannot pre-empt it: hazards planted while dead)');
  assert.equal(w.deathReason, 'fuel');
  const px = w.buggy.x; // pad: px-80 .. px+240, frozen all the way to respawn
  // straddling the LEFT edge (x1 behind padL, x2 inside the pad) and the
  // RIGHT edge (x1 inside, x2 beyond padR): a one-sided test or a center-in-
  // pad test keeps either one — the DW-25 NaN class is exactly that failure
  const leftField = {
    type: 'minefield', x1: px - 120, x2: px - 20,
    mines: [{ type: 'mine', x: px - 110, w: 15, h: 12 }, { type: 'mine', x: px - 60, w: 15, h: 12 }],
  };
  const rightField = {
    type: 'minefield', x1: px + 200, x2: px + 300,
    mines: [{ type: 'mine', x: px + 210, w: 15, h: 12 }, { type: 'mine', x: px + 270, w: 15, h: 12 }],
  };
  w.ground.push(leftField, rightField);
  // touch survivors: x2 exactly padL (left), x1 exactly padR (right)
  const touchLeft = { type: 'minefield', x1: px - 160, x2: px - 80, mines: [{ type: 'mine', x: px - 150, w: 15, h: 12 }] };
  const touchRight = { type: 'minefield', x1: px + 240, x2: px + 320, mines: [{ type: 'mine', x: px + 245, w: 15, h: 12 }] };
  w.ground.push(touchLeft, touchRight);

  drive(w, Math.ceil(B.respawnDelay / SUB) + 4, {});
  assert.equal(w.mode, 'running', 'respawn happened');

  assert.ok(!w.ground.includes(leftField), 'the minefield straddling the pad LEFT edge is cleared');
  assert.ok(!w.ground.includes(rightField), 'the minefield straddling the pad RIGHT edge is cleared');
  assert.ok(w.ground.includes(touchLeft), 'the field ending exactly at padL survives (touching is not overlapping)');
  assert.ok(w.ground.includes(touchRight), 'the field starting exactly at padR survives');
  assert.equal(w.ground.length, 2, 'exactly the two touching fields remain — both straddlers filtered');
});

test('checkpoints: minor gates refill fuel, major gates judge avgTime and pay segmentBase + 100/s better', () => {
  const w = sandbox();
  w.fuel = 60;
  w.course.gates.push({ letter: 0, x: 1800, major: false });
  let guard = 0;
  while (w.letter < 0 && guard < 4000) { step(w, SUB, {}); guard += 1; } // straight drive at slow into the gate
  assert.equal(w.letter, 0, 'the minor gate was crossed');
  // w.t is the exact gate-crossing clock (this is a hazard-free run)
  assert.ok(Math.abs(w.fuel - (60 - CFG.fuel.drainSlow * w.t + CFG.fuel.minorRefill)) < 1e-6, 'minor gate refills +25 (capped at max)');

  // major gate: set the segment clock so the gate moment reads ~10 s
  // elapsed against avgTime 75 -> better = 65 -> bonus 1000 + 6500
  w.segStartT = w.t - 10;
  w.course.gates.push({ letter: 4, x: 9000, major: true });
  w.buggy.x = 8995;
  const sBefore = w.score;
  let g2 = 0;
  while (w.nextGate < 2 && g2 < 600) { step(w, SUB, { right: true }); g2 += 1; }
  const paid = w.score - sBefore;
  assert.equal(paid, CFG.score.segmentBase[0] + CFG.score.perSecondBetter * (CFG.avgTime - 10), 'major bonus = segmentBase + 100/s better than avgTime');
  assert.ok(w.banner && /E CHECKPOINT\s+BONUS \+7500/.test(w.banner.text), 'the major gate banners the bonus');
  assert.equal(w.fuel, CFG.fuel.max, 'major gate refuels to full');
  assert.equal(w.stage, 1, 'major gate advances the stage');
  assert.deepEqual(w.bestTimes.map((e) => e.letter), [4], 'the segment time was recorded');
});

test('extra lives trigger at the classic thresholds, once each, and never beyond three', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9;
  const lives0 = w.lives;
  w.score = 9999;
  drive(w, 2, {});
  assert.equal(w.lives, lives0, 'no early award below 10000');
  w.score = 10000;
  drive(w, 1, {});
  assert.equal(w.lives, lives0 + 1, 'first extra life at 10000');
  assert.equal(w.extraLifeIdx, 1);
  drive(w, 2, {});
  assert.equal(w.lives, lives0 + 1, 'no re-award at the same threshold');
  w.score = 29999;
  drive(w, 1, {});
  assert.equal(w.lives, lives0 + 1, 'no award below 30000');
  w.score = 30000;
  drive(w, 1, {});
  assert.equal(w.lives, lives0 + 2, 'second extra life at 30000');
  w.score = 50000;
  drive(w, 1, {});
  assert.equal(w.lives, lives0 + 3, 'third extra life at 50000');
  w.score = 1000000;
  drive(w, 2, {});
  assert.equal(w.lives, lives0 + 3, 'exactly three extra lives, ever');
});

test('the lander law: a touchdown ends the run outright, and the up-missile kills it for 150', () => {
  const land = sandbox();
  land.enemies.push({
    kind: 'lander', oid: 900, x: land.buggy.x + 120, y: GY - CFG.lander.h / 2 - 1,
    w: CFG.lander.w, h: CFG.lander.h, hp: CFG.lander.hp, alarmT: 0,
  });
  drive(land, 12, {}); // the last sliver of the sink lands it
  assert.equal(land.enemies.length, 0, 'the touchdown removes the lander');
  assert.equal(land.lives, 0, 'the lander law zeroes the lives');
  assert.equal(land.mode, 'gameover', 'the touchdown ends the game (no respawn)');
  assert.ok(drainFx(land).includes('touchdown'), 'the touchdown rides the fx list');

  const shot = sandbox();
  const b = shot.buggy;
  shot.enemies.push({
    kind: 'lander', oid: 901, x: b.x + B.w / 2, y: b.y - B.h - 30,
    w: CFG.lander.w, h: CFG.lander.h, hp: CFG.lander.hp, alarmT: 0,
  });
  const sBefore = shot.score;
  b.fireCd = 0;
  drive(shot, 6, { fire: true });
  assert.equal(shot.score - sBefore, scoreFor(0, 'lander'), 'the up-missile kills the lander for 150');
});

test('the hover rear car: the charge runs the buggy down, and the shot pays a rearCar pick', () => {
  const hit = sandbox();
  hit.buggy.invuln = 0;
  hit.enemies.push({
    kind: 'hover', oid: 910, x: hit.buggy.x - 160, y: GY,
    w: CFG.hover.w, h: CFG.hover.h, state: 'charge', timer: 0, vx: 0, hp: CFG.hover.hp,
  });
  let guard = 0;
  while (hit.mode === 'running' && guard < 400) { drive(hit, 1, {}); guard += 1; }
  assert.equal(hit.mode, 'dying', 'the charging hover runs the buggy down');
  assert.equal(hit.deathReason, 'hover');

  const kill = sandbox();
  kill.buggy.invuln = 1e9;
  kill.enemies.push({
    kind: 'hover', oid: 911, x: kill.buggy.x + 60, y: GY,
    w: CFG.hover.w, h: CFG.hover.h, state: 'idle', timer: 9, vx: 0, hp: CFG.hover.hp,
  });
  const sBefore = kill.score;
  kill.buggy.fireCd = 0;
  drive(kill, 60, { fire: true });
  assert.equal(kill.enemies.length, 0, 'the parked hover is shootable (jump it, then shoot it law)');
  assert.ok(CFG.score.rearCar.includes(kill.score - sBefore), `the rear-car kill pays a rearCar family pick (saw ${kill.score - sBefore})`);
});

test('saucer bombers drop bombs; crater-type bombs dig craters; a bomb on the buggy kills', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9;
  w.enemies.push({
    kind: 'ufo', type: 'bomber', oid: 920, x: w.buggy.x + 200, y: 120,
    w: CFG.ufo.w, h: CFG.ufo.h, vx: 0, baseY: 120, phase: 0, bombT: 0.1, diveT: 99,
    diving: false, diveT2: 0, hp: 1, group: null, grpRef: null, spin: 0,
  });
  let guard = 0;
  while (w.bombs.length === 0 && guard < 400) { drive(w, 1, {}); guard += 1; }
  assert.ok(w.bombs.length >= 1, 'the bomber dropped a bomb');
  guard = 0;
  while (w.bombs.length > 0 && guard < 1200) { drive(w, 1, {}); guard += 1; }
  assert.equal(w.bombs.length, 0, 'a non-crater bomb lands and is consumed (no crater dug)');
  assert.equal(w.craters.length, 0, 'a plain bomb digs nothing');

  const crater = sandbox();
  crater.buggy.invuln = 1e9;
  crater.enemies.push({
    kind: 'ufo', type: 'crater', oid: 921, x: crater.buggy.x + 400, y: 120,
    w: CFG.ufo.w, h: CFG.ufo.h, vx: 0, baseY: 120, phase: 0, bombT: 0.1, diveT: 99,
    diving: false, diveT2: 0, hp: 1, group: null, grpRef: null, spin: 0,
  });
  guard = 0;
  while (crater.craters.length === 0 && guard < 1200) { drive(crater, 1, {}); guard += 1; }
  assert.ok(crater.craters.length >= 1, 'a crater-bomb digs a real crater');
  const dug = crater.craters[0];
  assert.equal(dug.x2 - dug.x1, CFG.craterMakerBomb.halfWidth * 2, 'the dug crater carries the authored width');

  const hit2 = sandbox();
  hit2.buggy.invuln = 0;
  hit2.bombs.push({ oid: 922, x: hit2.buggy.x + B.w / 2, y: GY - 20, vy: CFG.ufo.bombFallV, r: 4, crater: false });
  drive(hit2, 12, {});
  assert.equal(hit2.mode, 'dying', 'a bomb on the buggy kills');
  assert.equal(hit2.deathReason, 'bomb');
});

test('course finish: reaching endX pays courseBonus + 100/s under courseAvgTime, then the clear panel runs out', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9;
  w.t = 100;
  w.buggy.x = w.course.endX - 1;
  const sBefore = w.score;
  drive(w, 4, { right: true });
  assert.equal(w.mode, 'cleared', 'reaching endX clears the course');
  const bonus = w.score - sBefore;
  const better = CFG.courseAvgTime - Math.floor(w.t);
  assert.equal(bonus, CFG.score.courseBonus + CFG.score.perSecondBetter * better, 'courseBonus 5000 + 100/s under the 340 s course average');
  assert.ok(w.clear && w.clear.bonus === bonus, 'the clear panel carries the bonus');
  assert.ok(drainFx(w).includes('clear'), 'the clear rides the fx list');
  drive(w, Math.ceil(4.5 / SUB) + 4, {});
  assert.ok(w.done, 'after the panel ttl the run is done (the wrapper continues to champion)');
});

test('tanks: shells kill the buggy, and the shot kills the tank for the table value', () => {
  const shelled = sandbox();
  shelled.buggy.invuln = 0;
  shelled.ground.push({ type: 'tank', x: shelled.buggy.x + 250, w: CFG.tank.w, h: CFG.tank.h, hp: CFG.tank.hp });
  let guard = 0;
  while (shelled.shells.length === 0 && guard < 1200) { drive(shelled, 1, {}); guard += 1; }
  assert.ok(shelled.shells.length >= 1, 'the in-range tank fires a shell');
  guard = 0;
  while (shelled.mode === 'running' && guard < 1200) { drive(shelled, 1, {}); guard += 1; }
  assert.equal(shelled.mode, 'dying', 'the shell catches the buggy');
  assert.equal(shelled.deathReason, 'shell');

  const shot = sandbox();
  shot.buggy.invuln = 1e9; // the tank shoots back; this leg only watches the shot line
  const tank = { type: 'tank', x: 5100, w: CFG.tank.w, h: CFG.tank.h, hp: CFG.tank.hp };
  shot.ground.push(tank);
  shot.buggy.x = 5040;
  let paid = 0;
  let volleys = 0;
  while (shot.ground.includes(tank) && volleys < 6) {
    shot.buggy.fireCd = 0;
    shot.buggy.fwd = null;
    shot.buggy.up = null;
    const s0 = shot.score;
    drive(shot, 1, { fire: true });
    let g = 0;
    while (shot.buggy.fwd !== null && g < 60) { drive(shot, 1, {}); g += 1; }
    paid += shot.score - s0;
    volleys += 1;
  }
  assert.equal(volleys, CFG.tank.hp, 'the tank needs hp volleys');
  assert.equal(paid, scoreFor(0, 'tank'), 'only the killing shot pays the tank row (beginner 100); interim hits pay nothing');
  assert.ok(!shot.ground.includes(tank), 'the tank is gone after hp volleys');
});

test('formation: killing a whole saucer stack pays ufo x n plus the formation family pick', () => {
  const w = sandbox();
  w.buggy.invuln = 1e9;
  const grpRef = { id: 7, n: 3, alive: 3 };
  for (let i = 0; i < 3; i++) {
    w.enemies.push({
      kind: 'ufo', type: 'bomber', oid: 930 + i, x: w.buggy.x + 30, y: 250 - i * 60,
      w: CFG.ufo.w, h: CFG.ufo.h, vx: 0, baseY: 250 - i * 60, phase: 0, bombT: 99, diveT: 99,
      diving: false, diveT2: 0, hp: 1, group: 7, grpRef, spin: 0,
    });
  }
  const sBefore = w.score;
  // a single up-missile pierces the whole stack from below (one hit per oid)
  w.buggy.fireCd = 0;
  drive(w, 1, { fire: true });
  let guard = 0;
  while (w.buggy.up !== null && guard < 120) { drive(w, 1, {}); guard += 1; }
  assert.equal(w.enemies.length, 0, 'one volley swept the stacked formation');
  const paid = w.score - sBefore;
  assert.equal(paid, 3 * scoreFor(0, 'ufo') + CFG.score.formation[0], '3 x 100 plus the 3-saucer formation pick 500');
  assert.ok(w.banner && /FORMATION \+500/.test(w.banner.text), 'the formation bonus banners');
});
