// Story 3.10 (AC2 course law): (courseIndex, seed) -> layout as plain data.
// Pins: the A-Z span law and gate geometry, the obstacle spacing law, the
// never-empty letter law, minefields/boulders/tanks/plants from their
// letters on, spawn-event families, determinism (same input -> identical
// build, different seed -> divergence), champion density, and bounds.

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, courseEndX, extent, gateX, letterAt } from './course.js';
import { CFG } from './config.js';

test('the course spans A-Z: 26 letters x sectionLen, gates at every boundary', () => {
  assert.equal(courseEndX(), 26 * 1800);
  assert.equal(letterAt(1799), 0);
  assert.equal(letterAt(1800), 1);
  assert.equal(gateX(25), 46800);
  const c = buildCourse(0, 1982);
  assert.equal(c.endX, 46800);
  assert.equal(c.gates.length, 26);
  assert.deepEqual(c.gates.map((g) => g.x), Array.from({ length: 26 }, (_, i) => (i + 1) * 1800));
  assert.deepEqual(c.gates.filter((g) => g.major).map((g) => g.letter), CFG.majors, 'majors at E J O T Z');
});

test('the spacing law: no two obstacles closer than minObstacleGap (both span shapes)', () => {
  for (const seed of [1, 5, 8, 42, 777]) {
    for (const ci of [0, 1]) {
      const items = buildCourse(ci, seed).ground;
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const [a1, b1] = extent(items[i]);
          const [a2, b2] = extent(items[j]);
          // overlapping spans are tolerated only for the plant-inside-crater
          // law (a plant lives inside its crater); every OTHER pair must keep
          // the full gap
          const pair = [items[i].type, items[j].type].sort().join('+');
          if (pair === 'crater+plant') continue;
          assert.ok(b1 + CFG.minObstacleGap <= a2 || b2 + CFG.minObstacleGap <= a1,
            `seed ${seed} course ${ci}: ${items[i].type}@${a1}-${b1} vs ${items[j].type}@${a2}-${b2} violate the ${CFG.minObstacleGap}px gap`);
        }
      }
    }
  }
});

test('the never-empty letter law: every letter from B on carries a crater (structural), and no letter is obstacle-free (measured over the seed family)', () => {
  // Structural law in course.js: the first crater of a letter can never be
  // gap-rejected (letters keep 280 px of inter-section clearance), so every
  // letter from B on always holds a crater. Rocks are also counted >= 1 per
  // letter, but the spacing law may gap-reject a rock into the next draw —
  // so the per-letter floor over all types is what a seed sweep pins, and
  // the rock law is pinned as abundance, not a per-letter guarantee.
  for (const seed of [1, 5, 8, 42, 777]) {
    for (const ci of [0, 1]) {
      const c = buildCourse(ci, seed);
      for (let L = 1; L < 26; L++) {
        const lo = L * CFG.sectionLen;
        const hi = (L + 1) * CFG.sectionLen;
        assert.ok(c.ground.some((o) => o.type === 'crater' && o.x1 >= lo && o.x2 <= hi + 1),
          `seed ${seed} course ${ci} letter ${L}: a crater (structural never-empty)`);
        assert.ok(c.ground.some((o) => {
          const [x1, x2] = extent(o);
          return x1 >= lo && x2 <= hi + 1;
        }), `seed ${seed} course ${ci} letter ${L}: at least one obstacle`);
      }
      const rockLetters = new Set(c.ground.filter((o) => o.type === 'rock').map((o) => letterAt(o.x)));
      assert.ok(rockLetters.size >= 14, `seed ${seed} course ${ci}: rocks stay abundant (${rockLetters.size}/26 letters)`);
    }
  }
});

test('obstacle families enter at their letters (minefields J, boulders G, tanks O, plants H)', () => {
  const champ = buildCourse(1, 1982);
  const D = CFG.density;
  const before = (type, from) => {
    const lo = from * CFG.sectionLen;
    assert.ok(!champ.ground.some((o) => o.type === type && extent(o)[0] < lo), `${type} appears before letter ${from}`);
  };
  before('minefield', D.mineFrom);
  before('boulder', D.boulderFrom);
  before('tank', D.tankFrom);
  before('plant', D.plantFrom);
  assert.ok(champ.ground.some((o) => o.type === 'minefield'), 'champion has a minefield');
  const fields = champ.ground.filter((o) => o.type === 'minefield');
  for (const f of fields) {
    assert.ok(f.mines.length >= 3 && f.mines.length <= 5, 'a field carries 3-5 mines');
    assert.ok(f.x1 < f.mines[0].x || f.x1 === f.mines[0].x, 'field span covers its mines');
    assert.ok(f.x2 >= f.mines[f.mines.length - 1].x, 'field span covers its mines');
  }
  assert.ok(champ.ground.some((o) => o.type === 'tank'), 'champion has a tank');
  const plants = champ.ground.filter((o) => o.type === 'plant');
  assert.ok(plants.length > 0, 'champion has bonus plants');
  assert.ok(plants.every((p) => CFG.score.plantBonus.includes(p.bonus)), 'plant bonuses come from the authored family');
});

test('spawn events carry the authored families (ufo types, formations, landers, hovers)', () => {
  const champ = buildCourse(1, 1982);
  const types = new Set(champ.events.map((e) => e.type));
  assert.ok(types.has('ufo') && types.has('formation') && types.has('lander') && types.has('hover'),
    `the event families are all present (saw: ${[...types].join(', ')})`);
  const ufoTypes = new Set(champ.events.filter((e) => e.type === 'ufo').map((e) => e.ufoType));
  assert.ok([...ufoTypes].every((t) => ['bomber', 'rammer', 'crater'].includes(t)));
  const formations = champ.events.filter((e) => e.type === 'formation');
  assert.ok(formations.every((f) => [3, 4, 5].includes(f.n)), 'formations are 3-5 saucers');
  assert.ok(formations.length > 0, 'champion runs formations every 4th letter from D');
  const events = champ.events;
  for (let i = 1; i < events.length; i++) assert.ok(events[i - 1].x <= events[i].x, 'events are x-sorted');
  const ground = champ.ground;
  for (let i = 1; i < ground.length; i++) assert.ok(extent(ground[i - 1])[0] <= extent(ground[i])[0], 'ground is span-sorted');
});

test('determinism: the same (courseIndex, seed) rebuilds identically; a different seed diverges', () => {
  const a = buildCourse(0, 42);
  const b = buildCourse(0, 42);
  assert.deepEqual(a, b);
  const c = buildCourse(0, 43);
  assert.notDeepEqual(a, c, 'the seed reaches the layout');
  const champ = buildCourse(1, 42);
  assert.notDeepEqual(a.ground, champ.ground, 'the two courses built on one seed differ');
});

test('champion is denser than beginner on one seed, and both courses are well-bounded', () => {
  let champTotal = 0;
  let begTotal = 0;
  for (const seed of [1, 5, 8]) {
    const beg = buildCourse(0, seed);
    const champ = buildCourse(1, seed);
    begTotal += beg.ground.length;
    champTotal += champ.ground.length;
    for (const c of [beg, champ]) {
      assert.ok(c.ground.length > 40, 'the course carries a real obstacle field (>40)');
      assert.ok(c.events.length > 10, 'the course carries a real event list (>10)');
      for (const o of c.ground) {
        const [x1, x2] = extent(o);
        assert.ok(x1 >= 120 && x2 <= 46800 - 160 + CFG.minObstacleGap, 'obstacles stay inside the bounded sections');
      }
    }
  }
  assert.ok(champTotal > begTotal, 'championMult raises density');
});
