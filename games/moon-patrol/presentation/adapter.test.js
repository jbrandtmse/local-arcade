// Story 3.10 (AC4 presentation law): the adapter renders the snapshot and
// nothing else. Pins: drawFrame is a deterministic function of the snapshot
// sequence (op-log equality in attract AND play), the attract screen runs
// off the snapshot's own clock (duplicated/jumped views prove no
// presentation-owned clock — the DW-27 flash law reads kernel time), the
// seat legend paints with the real arrow glyphs, the score-table rows ride
// the Core storage service and stay direction-honest (a legacy-stamped best
// renders nothing), the kernel clock drives the PRESS ENTER blink honestly,
// gameEnded lifts the cabinet hi-score, a burst event spawns exactly n
// fixed-seed particles with reproducible positions, drawFrame never mutates
// the view, the rewrite carries no set-identity carriers (DW-28 stays
// closed), and the two frozen assets stay byte-identical.
// The vendored Story 1.5 wrap's test is gone with the wrap; the fifth
// set-identity carrier is proven absent rather than pinned around.

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createGameInstance } from '../../../core/contract/index.ts';
import { PB_KEY_PREFIX, VISITOR_KEY } from '../../../core/storage.ts';
import { createSim } from '../sim/index.js';
import { createPresentation } from './adapter.js';

const UUID = '2b1cb6bf-5b26-4d2a-9f1a-7c1e5c2b9a10'; // a UUIDv4-shape id for the Map-backed device slice

const mapPort = (init = {}) => {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, v); },
  };
};

// A recording fake 2D surface: every draw call folds into a rolling FNV
// digest (style + args), fillText/fillRect additionally land in inspectable
// lists. No stroke entry on purpose — the rewrite never calls it.
function fakeCanvas() {
  const texts = [];
  const rects = [];
  let digest = 0x811c9dc5;
  const mix = (s) => {
    for (let i = 0; i < s.length; i += 1) digest = (Math.imul(digest ^ s.charCodeAt(i), 0x01000193)) >>> 0;
  };
  const draw = (name, args) => mix(`${name}|${ctx.fillStyle}|${ctx.globalAlpha}|${args.join(',')}`);
  const ctx = {
    fillStyle: '#000000',
    globalAlpha: 1,
    textAlign: 'left',
    font: '',
    imageSmoothingEnabled: true,
    fillRect(x, y, w, h) { rects.push({ x, y, w, h, color: ctx.fillStyle }); draw('fillRect', [x, y, w, h]); },
    fillText(t, x, y) { texts.push(String(t)); draw('fillText', [String(t), x, y]); },
    beginPath() { draw('beginPath', []); },
    moveTo(x, y) { draw('moveTo', [x, y]); },
    lineTo(x, y) { draw('lineTo', [x, y]); },
    closePath() { draw('closePath', []); },
    fill() { draw('fill', []); },
    arc(x, y, r, a, b) { draw('arc', [x, y, r, a, b]); },
    ellipse(x, y, rx, ry, rot, a, b) { draw('ellipse', [x, y, rx, ry, rot, a, b]); },
    measureText(s) { return { width: String(s).length * 6 }; },
    createLinearGradient(...a) {
      draw('gradient', a);
      return { addColorStop: (o, c) => { draw('stop', [o, String(c)]); } };
    },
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

// deep-copied snapshots: the view handed to the adapter must be an inert
// plain-data copy (the same guard the no-mutation pin relies on)
const frozen = (g) => JSON.parse(JSON.stringify(g.snapshot()));

const NOIN = { controls: { axes: {}, buttons: {} } };
const DT = 1 / 60;

test('drawFrame is a deterministic function of the snapshot sequence — attract and play op-logs match', () => {
  // attract: two wrappers on one seed, 120 kernel ticks each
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

  // play: 300 scripted ticks, kernel events routed through onEvent
  const playViews = (seed) => {
    const g = createGameInstance(createSim, seed);
    g.play(seed);
    const out = [];
    for (let t = 0; t < 300; t++) {
      g.tick(DT, { controls: { axes: { move: 1 }, buttons: { fire: { down: true }, jump: { down: t % 40 < 4 } } } });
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

test('the attract screen carries the seat legend verbatim with the arrow glyphs, and the PRESS ENTER blink reads the SNAPSHOT clock', () => {
  const g = createGameInstance(createSim, 3);
  const views = [];
  for (let t = 0; t < 120; t++) { g.tick(DT, NOIN); views.push(frozen(g)); }
  // a jittered view sequence: one view twice, a jump ahead — a
  // presentation-owned clock would desynchronize from the snapshot clock
  const seq = [
    views[0], views[0],
    ...views.slice(1, 5),
    views[5], views[5],
    ...views.slice(6),
  ];
  const { fake, pres } = makePres(undefined);
  let sawLegend = 0;
  let legendChecked = false;
  let prev = null;
  let flips = 0;
  for (const v of seq) {
    fake.frame(() => pres.drawFrame(v));
    if (v === views[0] && !legendChecked) {
      legendChecked = true;
      for (const line of [
        '← → or A D ... CONTROL SPEED (NEVER STOPS)',
        'Z or J ....... FIRE (FORWARD + UP MISSILES)',
        'X or K ....... JUMP',
        'ENTER ......... START',
      ]) {
        if (fake.texts.includes(line)) sawLegend += 1;
      }
    }
    const on = fake.texts.includes('PRESS ENTER');
    assert.equal(on, Math.floor(v.attractT * 2) % 2 === 0, `attractT ${v.attractT}: PRESS ENTER rides the half-second law on the snapshot clock`);
    if (prev !== null && on !== prev) flips += 1;
    prev = on;
  }
  assert.equal(sawLegend, 4, 'the four seat-vocabulary lines paint with the real arrow glyphs');
  assert.ok(flips <= 5, `the blink stays under 3 flashes per second (saw ${flips} flips over 2 s)`);
  assert.equal(fake.texts.filter((x) => x === 'HI-SCORE 000000').length, 1, 'an empty table renders the honest zero hi-score, no invented rows');
});

test('the score-table rows ride the Core storage service and stay direction-honest', () => {
  const g = createGameInstance(createSim, 7);
  for (let t = 0; t < 10; t++) g.tick(DT, NOIN);
  const view = frozen(g);

  const attractTexts = (port) => {
    const { fake, pres } = makePres(port);
    fake.frame(() => pres.drawFrame(view));
    return fake.texts;
  };

  // The keys are spelled ONLY through Core's exported pin constants — the
  // game half never retypes a device key (QA injected-port scan, gate
  // ruling 3; the planted bytes below are the pre-reimplementation shapes).
  const live = mapPort({
    [VISITOR_KEY]: UUID,
    [`${PB_KEY_PREFIX}${UUID}.moon-patrol`]: JSON.stringify({ initials: 'ABC', score: 48100, hib: true }),
  });
  assert.ok(attractTexts(live).includes('ABC 48100'), 'a direction-comparable PB renders through the service row format');

  const legacy = mapPort({
    [VISITOR_KEY]: UUID,
    [`${PB_KEY_PREFIX}${UUID}.moon-patrol`]: JSON.stringify({ initials: 'ABC', score: 48100, hib: false }),
  });
  const legacyTexts = attractTexts(legacy);
  assert.ok(!legacyTexts.some((s) => s.includes('48100') && s.includes('ABC')), 'a LEGACY (direction-flipped) best is excluded, never rendered');

  // no injected port: the Node device layer throws inside the Core port;
  // the service degrades and the table stays honestly empty — no crash
  const bare = attractTexts(undefined);
  assert.ok(bare.includes('HI-SCORE 000000'), 'the degraded cabinet still paints the hi-score line');
  assert.ok(!bare.some((s) => /ABC|48100/.test(s)), 'and invents no rows');
});

test('gameEnded lifts the cabinet hi-score; a burst event spawns exactly n fixed-seed particles with reproducible geometry', () => {
  const { fake, pres } = makePres(mapPort());
  const g = createGameInstance(createSim, 8);
  g.play(8);
  g.tick(DT, { controls: { axes: { move: 1 }, buttons: {} } });
  pres.drawFrame(frozen(g)); // first frame sets the presentation clock baseline

  pres.onEvent({ type: 'burst', payload: { x: 300, y: 250, n: 9, color: '#ffb14e' } });
  g.tick(DT, { controls: { axes: { move: 1 }, buttons: {} } });
  fake.frame(() => pres.drawFrame(frozen(g)));
  const spawn = fake.rects.filter((r) => r.w === 3 && r.h === 3 && r.color === '#ffb14e');
  assert.equal(spawn.length, 9, 'exactly n particles, 3x3, in the burst color');

  // a second presentation, same event sequence: the fixed-seed rng makes
  // the particle geometry reproducible
  const { fake: fake2, pres: pres2 } = makePres(mapPort());
  const g2 = createGameInstance(createSim, 8);
  g2.play(8);
  g2.tick(DT, { controls: { axes: { move: 1 }, buttons: {} } });
  pres2.drawFrame(frozen(g2));
  pres2.onEvent({ type: 'burst', payload: { x: 300, y: 250, n: 9, color: '#ffb14e' } });
  g2.tick(DT, { controls: { axes: { move: 1 }, buttons: {} } });
  fake2.frame(() => pres2.drawFrame(frozen(g2)));
  const spawn2 = fake2.rects.filter((r) => r.w === 3 && r.h === 3 && r.color === '#ffb14e');
  assert.deepEqual(spawn2, spawn, 'the burst rng is fixed-seed: particles land identically across sessions');

  // the burst is visual life, not permanent paint: it fades out
  let alive = 9;
  for (let t = 0; t < 3 && alive > 0; t++) {
    for (let i = 0; i < 30; i++) g.tick(DT, { controls: { axes: { move: 1 }, buttons: {} } });
    fake.frame(() => pres.drawFrame(frozen(g)));
    alive = fake.rects.filter((r) => r.w === 3 && r.h === 3 && r.color === '#ffb14e').length;
  }
  assert.equal(alive, 0, 'particles die out on the snapshot-clock advance');

  pres.onEvent({ type: 'gameEnded', payload: { score: 12345 } });
  const ga = createGameInstance(createSim, 7);
  for (let t = 0; t < 5; t++) ga.tick(DT, NOIN);
  fake.frame(() => pres.drawFrame(frozen(ga)));
  assert.ok(fake.texts.includes('HI-SCORE 012345'), 'the session hi-score rides the emitted gameEnded event');
});

test('drawFrame never mutates the view it reads (read-only law)', () => {
  const { fake, pres } = makePres(mapPort());
  const g = createGameInstance(createSim, 8);
  g.play(8);
  for (let t = 0; t < 120; t++) {
    g.tick(DT, { controls: { axes: { move: 1 }, buttons: { fire: { down: true }, jump: { down: t % 30 < 3 } } } });
    g.events();
    const view = frozen(g);
    const before = JSON.parse(JSON.stringify(view));
    fake.frame(() => pres.drawFrame(view));
    assert.deepEqual(view, before, `frame ${t}: the adapter reads the snapshot, never writes it`);
  }
});

test('the rewrite carries no set-identity carriers and no DOM/wall-clock spellings (DW-28 stays closed)', () => {
  for (const f of ['adapter.js', 'sprites.js']) {
    const src = readFileSync(path.join(import.meta.dirname, f), 'utf8');
    assert.equal((src.match(/new Set\(/g) ?? []).length, 0, `${f}: no set-identity carrier returns (DW-28)`);
    for (const banned of ['document.', 'window.', 'localStorage', 'navigator.', 'createElement', 'style.']) {
      assert.ok(!src.includes(banned), `${f}: no ${banned} spelling anywhere (the no-ui-dom census is raw over these sources)`);
    }
    assert.ok(!src.includes('strokeRect') && !src.includes('.stroke'), `${f}: fill-only surfaces — the fake-context shape stays minimal`);
  }
});

test('the two frozen assets stay byte-identical (the Story 1.5 asset carve-out rides the refurbishment)', () => {
  // House content-addressing law (AD-9 precedent — ledger-validate canonical
  // hashes, gen-registry "checkout-EOL immune"): pin the LF-normalized
  // content, never raw worktree bytes. These .json bytes carry no
  // .gitattributes entry, so a Windows checkout with core.autocrlf=true
  // materialises them as CRLF and a Linux CI checkout as LF — a raw-byte
  // pin recorded on one platform is deterministically red on the other
  // (CI run 47258213195, "attract-sound.json frozen"). The LF form IS the
  // git blob form on every platform.
  const normalize = (s) => s.replace(/\r\n/g, '\n');
  const asset = (p) => readFileSync(path.join(import.meta.dirname, '..', 'assets', p), 'utf8');
  const sha = (s) => createHash('sha256').update(s).digest('hex');
  const FROZEN = {
    'attract-sound.json': '58984456f0f91e85165e51dafd4adae94d69c3a332b3dcde4a5b97421953d0da',
    'impulse-mapping.json': '52089d4540ab622406250424bb1db5aeff338db98ee7e819caf782c5b16cd593',
  };
  for (const [p, want] of Object.entries(FROZEN)) {
    assert.equal(sha(normalize(asset(p))), want, `${p} frozen`);
  }
  // EOL-immunity witness: push the content through a CRLF checkout (what
  // core.autocrlf=true materialises on Windows) and back through the SAME
  // normalization — the frozen constants still hold. Strip the normalize
  // call or its .replace and this leg REDS on either platform: on a CRLF
  // worktree the pins above break first, on an LF checkout these break —
  // the leg cannot pass on raw-byte luck.
  for (const [p, want] of Object.entries(FROZEN)) {
    const crlfCheckout = normalize(asset(p)).replace(/\n/g, '\r\n');
    assert.equal(sha(normalize(crlfCheckout)), want, `${p}: a CRLF-checkout copy hashes to the same frozen constant (EOL-immune)`);
  }
});
