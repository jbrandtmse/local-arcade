// Story 3.9 (Game #2 presentation law, mirroring the sibling's adapter
// discipline per the galaga epic's co-located-pin acceptance): the adapter
// renders the snapshot and nothing else. Pins: drawFrame is a deterministic
// function of the snapshot sequence (op-log equality in attract AND play),
// the attract blink and star twinkle read the SNAPSHOT clocks (duplicated/
// jittered views prove no presentation-owned clock), drawAttract paints
// exactly the snapshot's ALIVE ranks (the attract field's liveness is a sim
// law pinned in sim/index.test.js — the adapter half must never resurrect
// dead ranks or invent them), the score rows ride the Core storage SERVICE
// through the injected port and stay direction-honest, gameEnded lifts the
// session hi-score, drawFrame never mutates the view, and the source carries
// no DOM/wall-clock/set-identity spellings.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createGameInstance } from '../../../core/contract/index.ts';
import { PB_KEY_PREFIX, VISITOR_KEY } from '../../../core/storage.ts';
import { createSim } from '../sim/index.js';
import { createPresentation } from './adapter.js';

const UUID = '9f2c1a44-7d3e-4c2b-8a51-0b6f2e9c4d13'; // a UUIDv4-shape id for the Map-backed device slice

const mapPort = (init = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, v); },
  };
};

// A recording fake 2D surface: every draw call folds into a rolling FNV
// digest (style + args); fillText/fillRect additionally land in inspectable
// lists. Only the calls the galaga adapter makes exist — a new draw form
// would crash the fake before it could silently escape the digest.
function fakeCanvas() {
  const texts = [];
  const rects = [];
  let digest = 0x811c9dc5;
  const mix = (s) => {
    for (let i = 0; i < s.length; i += 1) digest = (Math.imul(digest ^ s.charCodeAt(i), 0x01000193)) >>> 0;
  };
  const draw = (name, args) => mix(`${name}|${ctx.fillStyle}|${args.join(',')}`);
  const ctx = {
    fillStyle: '#000000',
    font: '',
    imageSmoothingEnabled: true,
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: ctx.fillStyle }); draw('fillRect', [x, y, w, h]); },
    fillText(t, x, y) { texts.push(String(t)); draw('fillText', [String(t), x, y]); },
    beginPath() { draw('beginPath', []); },
    moveTo(x, y) { draw('moveTo', [x, y]); },
    lineTo(x, y) { draw('lineTo', [x, y]); },
    closePath() { draw('closePath', []); },
    fill() { draw('fill', []); },
  };
  const makeCanvas = (width, height) => ({
    width,
    height,
    getContext: (kind) => {
      assert.equal(kind, '2d');
      return ctx;
    },
  });
  return {
    makeCanvas,
    texts,
    rects,
    frame(cb) { texts.length = 0; rects.length = 0; const d0 = digest; cb(); return (d0 ^ digest) >>> 0; },
  };
}

const makePres = (storagePort) => {
  const fake = fakeCanvas();
  return { fake, pres: createPresentation({ makeCanvas: fake.makeCanvas, storagePort }) };
};

const frozen = (g) => JSON.parse(JSON.stringify(g.snapshot()));

const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;

const attractView = (t, enemies) => ({ mode: 'attract', attractT: t, kernelRng: [0, 0, 0, 0], world: { t: 0, wave: 1, score: 0, lives: 3, ship: { x: 112, invuln: 0, fireCd: 0, prevFire: false }, bullets: [], enemies, fx: [], diveT: 1, hitT: 0, done: false, waveCleared: false } });

test('drawFrame is a deterministic function of the snapshot sequence - attract and play op-logs match', () => {
  const attractViews = (seed) => {
    const g = createGameInstance(createSim, seed);
    const out = [];
    for (let t = 0; t < 120; t++) { g.tick(DT, NOIN); out.push(frozen(g)); }
    return out;
  };
  const runAttract = (views) => {
    const { fake, pres } = makePres(undefined);
    return views.map((v) => fake.frame(() => pres.drawFrame(v)));
  };
  const a1 = runAttract(attractViews(7));
  const a2 = runAttract(attractViews(7));
  assert.deepEqual(a2, a1, 'identical snapshot sequence -> identical attract op-logs');
  assert.notEqual(a1[0], a1[1], 'one kernel tick of attract changes the frame (liveness)');

  const playViews = (seed) => {
    const g = createGameInstance(createSim, seed);
    g.play(seed);
    const out = [];
    for (let t = 0; t < 300; t++) {
      g.tick(DT, { controls: { axes: { move: t % 8 < 4 ? 1 : -1 }, buttons: { fire: { down: t % 30 < 3 } } } });
      out.push({ view: frozen(g), evs: g.events() });
    }
    return out;
  };
  const runPlay = (steps) => {
    const { fake, pres } = makePres(mapPort());
    return steps.map((s) => {
      for (const e of s.evs) pres.onEvent(e);
      return fake.frame(() => pres.drawFrame(s.view));
    });
  };
  const p1 = runPlay(playViews(8));
  const p2 = runPlay(playViews(8));
  assert.deepEqual(p2, p1, 'identical snapshot+event sequence -> identical play op-logs');
  assert.notEqual(p1[0], p1[1], 'the play frame changes as the world ticks');
});

test("the attract screen paints EXACTLY the snapshot's alive ranks, and the PRESS START blink rides the snapshot attractT clock (duplicated/jittered views prove no owned clock)", () => {
  const { fake, pres } = makePres(mapPort());
  const ranks = [
    { oid: 0, type: 0, row: 0, col: 0, hx: 60, x: 60, y: 150, alive: true, diving: null, sx: 0, sy: 0, tx: 0 },
    { oid: 1, type: 1, row: 1, col: 1, hx: 90, x: 90, y: 120, alive: false, diving: null, sx: 0, sy: 0, tx: 0 },
    { oid: 2, type: 2, row: 2, col: 2, hx: 120, x: 120, y: 90, alive: true, diving: null, sx: 0, sy: 0, tx: 0 },
  ];
  fake.frame(() => pres.drawFrame(attractView(0.3, ranks)));
  const rankBodies = fake.rects.filter((r) => r.w === 8 && r.h === 6);
  assert.equal(rankBodies.length, 2, 'exactly the alive ranks are painted (mutation: drop the !e.alive skip in drawAttract and the dead rank is resurrected on the attract screen, red here; liveness of the field itself is a sim law pinned in sim/index.test.js)');
  assert.ok(fake.texts.includes('GALAGA'), 'the attract face carries the title');
  assert.ok(fake.texts.includes('HIGH SCORES'), 'and the score-table header');

  // blink law: duplicated and jittered attractT values — a presentation-
  // owned clock would desynchronize from the handed view.
  const seq = [0, 0, 0.25, 0.49, 0.5, 0.5, 0.51, 1.0, 0.6, 0.6];
  for (const t of seq) {
    fake.frame(() => pres.drawFrame(attractView(t, ranks)));
    const on = fake.texts.includes('PRESS START');
    assert.equal(on, Math.floor(t * 2) % 2 === 0, `attractT ${t}: PRESS START rides the half-second law on the SNAPSHOT clock`);
  }
});

test('the score rows ride the Core storage service (cap-2 content view) and stay direction-honest; a degraded port invents nothing', () => {
  const view = attractView(0.3, []);
  const attractTexts = (port) => {
    const { fake, pres } = makePres(port);
    fake.frame(() => pres.drawFrame(view));
    return fake.texts;
  };
  // the keys are spelled ONLY through Core's exported pin constants — the
  // game half never retypes a device key (QA injected-port scan law).
  const live = mapPort({
    [VISITOR_KEY]: UUID,
    [`${PB_KEY_PREFIX}${UUID}.galaga`]: JSON.stringify({ initials: 'ABC', score: 48100, hib: true }),
  });
  assert.ok(attractTexts(live).includes('ABC 48100'), 'a direction-comparable PB renders through the service row format');

  const legacy = mapPort({
    [VISITOR_KEY]: UUID,
    [`${PB_KEY_PREFIX}${UUID}.galaga`]: JSON.stringify({ initials: 'ABC', score: 48100, hib: false }),
  });
  const legacyTexts = attractTexts(legacy);
  assert.ok(!legacyTexts.some((s) => s.includes('48100') && s.includes('ABC')), 'a LEGACY (direction-flipped) best is excluded, never rendered');

  // no injected port on Node: the Core port's device access throws; the
  // service degrades, the table stays honestly empty — no crash, no rows.
  const bare = attractTexts(undefined);
  assert.ok(bare.includes('HIGH SCORES'), 'the degraded cabinet still paints the header');
  assert.ok(!bare.some((s) => /ABC|48100/.test(s)), 'and invents no rows');
});

test('gameEnded lifts the session hi-score into the attract face; smaller and non-numeric payloads never lower or invent it', () => {
  const { fake, pres } = makePres(mapPort());
  let texts = (() => { fake.frame(() => pres.drawFrame(attractView(0.3, []))); return fake.texts; })();
  assert.ok(!texts.some((s) => s.startsWith('YOU')), 'no session hi before any run');

  pres.onEvent({ type: 'gameEnded', payload: { score: 12345 } });
  pres.onEvent({ type: 'gameEnded', payload: { score: 4321 } });
  pres.onEvent({ type: 'gameover', payload: {} }); // the raw cue alone changes nothing
  fake.frame(() => pres.drawFrame(attractView(0.3, [])));
  assert.ok(fake.texts.includes('YOU 12345'), 'the session hi rides the emitted gameEnded payload (mutation: take the LAST gameEnded payload rather than the max, and YOU 4321 renders, red here)');
  assert.ok(!fake.texts.includes('YOU 4321'), 'a smaller later score never replaces it');
});

test('drawFrame never mutates the view it reads (read-only law) - attract and play frames', () => {
  const { fake, pres } = makePres(mapPort());
  const g = createGameInstance(createSim, 8);
  g.play(8);
  for (let t = 0; t < 120; t++) {
    g.tick(DT, { controls: { axes: { move: t % 10 < 5 ? 1 : 0 }, buttons: { fire: { down: t % 20 < 2 } } } });
    g.events();
    const view = frozen(g);
    const before = JSON.parse(JSON.stringify(view));
    fake.frame(() => pres.drawFrame(view));
    assert.deepEqual(view, before, `frame ${t}: the adapter reads the snapshot, never writes it`);
  }
});

test('the adapter source carries no DOM/wall-clock/set-identity spellings (fill-only surface)', () => {
  // comments stripped (the no-ui-dom census idiom): a module may DOCUMENT a
  // ban it enforces without tripping its own scan
  const src = readFileSync(path.join(import.meta.dirname, 'adapter.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
  for (const banned of ['document.', 'window.', 'localStorage', 'navigator.', 'createElement', 'style.', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'Date.', 'performance.']) {
    assert.ok(!src.includes(banned), `adapter.js: no ${banned} spelling anywhere (the no-ui-dom census and lint-bans are raw over this source)`);
  }
  assert.equal((src.match(/new Set\(/g) ?? []).length, 0, 'no set-identity carrier (the DW-28 law, sibling precedent)');
  assert.ok(!src.includes('strokeRect') && !src.includes('.stroke'), 'fill-only surfaces - the fake-context shape stays minimal');
});
