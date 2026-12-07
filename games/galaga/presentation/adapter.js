// Galaga presentation half (Story 3.9) — authored to docs/game-authoring.md
// §3: the factory shape createPresentation({ makeCanvas, storagePort }) is
// fixed by the contract; the adapter is bound to the SIM at the kernel tick
// and never self-drives — drawFrame receives the instance snapshot and paints
// exactly what it says (view.mode / view.attractT / view.world). The engine's
// Math is legal HERE (this is not a sim path), but there is still no wall
// clock, no rAF, no fetch, no direct localStorage: every animation phase
// comes from attractT / world.t, and the score rows come from the storage
// SERVICE via the injected port (AD-16 — the adapter never names the device
// store itself).

import { createStorageService, browserStoragePort } from '../../../core/storage.ts';
import { mulberry32 } from '../sim/rng.js';
import { PLAY_W, PLAY_H, SHIP_Y } from '../sim/world.js';

const GAME_ID = 'galaga';
const BG = '#04060f';
const PAPER = '#f2e8d4';
const TYPE_COLORS = ['#4cc9f0', '#f72585', '#80ed99'];

// Fixed-seed starfield: mulberry32 from the sim's rng family, seeded to a
// constant HERE (never the run seed) — decoration, deterministic across
// boots, and it costs the sim nothing (no state, no events).
const STARS = (() => {
  const r = mulberry32(1);
  const out = [];
  for (let i = 0; i < 42; i++) {
    out.push({ x: Math.floor(r() * PLAY_W), y: Math.floor(r() * PLAY_H), tw: Math.floor(r() * 24) });
  }
  return out;
})();

export function createPresentation({ makeCanvas, storagePort = undefined }) {
  const canvas = makeCanvas(PLAY_W, PLAY_H);
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const storage = createStorageService({ storage: storagePort ?? browserStoragePort() });
  let sessionHi = 0; // session high from the gameEnded payload (drawn in attract)

  function drawStars(t) {
    for (const s of STARS) {
      const on = Math.floor((t + s.tw) * 2) % 3 !== 0; // 2Hz law respected: <3/s
      if (on) ctx.fillRect(s.x, s.y, 1, 1);
    }
  }

  function drawFighter(x, y, dim) {
    ctx.fillStyle = dim ? '#6b6455' : PAPER;
    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x - 7, y + 5);
    ctx.lineTo(x + 7, y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 2, y - 2, 4, 7);
  }

  function drawRank(e) {
    ctx.fillStyle = TYPE_COLORS[e.type] ?? PAPER;
    ctx.fillRect(e.x - 4, e.y - 3, 8, 6); // body
    ctx.fillRect(e.x - 7, e.y - 1, 3, 3); // wings
    ctx.fillRect(e.x + 4, e.y - 1, 3, 3);
  }

  function drawScoreRows(y) {
    const rows = storage.rowsFor(GAME_ID); // the cap-2 content view (AD-16/AD-28)
    for (const row of rows) {
      ctx.fillText(row, 6, y);
      y += 11;
    }
    return rows.length;
  }

  function drawAttract(t, world) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, PLAY_W, PLAY_H);
    drawStars(t);
    // the formation drifts on the attract clock — the snapshot's enemies are
    // the real wave-1 ranks; the bob is pure draw-side phase (world frozen)
    const bobY = Math.sin(t * 1.2) * 6;
    const bobX = Math.sin(t * 0.7) * 8;
    for (const e of world.enemies) {
      if (!e.alive) continue;
      // the bob rides a spread copy — the snapshot's own numbers stay untouched
      drawRank({ ...e, x: e.x + bobX, y: e.y + bobY });
    }
    ctx.fillStyle = PAPER;
    ctx.font = '14px monospace';
    ctx.fillText('GALAGA', (PLAY_W - 6 * 14 * 0.6) / 2, 44);
    ctx.font = '8px monospace';
    if (Math.floor(t * 2) % 2 === 0) {
      // half-second alternation (<3/s flash law): the seat invitation
      ctx.fillText('PRESS START', (PLAY_W - 11 * 8 * 0.6) / 2, PLAY_H - 40);
    }
    ctx.fillText('HIGH SCORES', 6, 64);
    drawScoreRows(76);
    if (sessionHi > 0) ctx.fillText(`YOU ${sessionHi}`, 6, 100);
  }

  function drawRun(w) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, PLAY_W, PLAY_H);
    drawStars(w.t);
    for (const e of w.enemies) {
      if (e.alive) drawRank(e);
    }
    ctx.fillStyle = '#ffffff';
    for (const b of w.bullets) ctx.fillRect(b.x - 1, b.y, 2, 5);
    // invulnerable after a hit: blink the fighter on the half-second (the
    // hitT/hit event paid the cabinet flinch; this is the seat-readable mark)
    const blink = w.ship.invuln > 0 && Math.floor(w.t * 2) % 2 === 1;
    drawFighter(w.ship.x, SHIP_Y, blink);
    ctx.fillStyle = PAPER;
    ctx.font = '9px monospace';
    ctx.fillText(`SCORE ${w.score}`, 6, 14);
    ctx.fillText(`WAVE ${w.wave}`, 6, PLAY_H - 8);
    for (let i = 0; i < w.lives; i++) {
      ctx.fillRect(PLAY_W - 12 - i * 12, PLAY_H - 12, 8, 2);
    }
    if (w.hitT > 0) {
      ctx.fillStyle = 'rgba(247,37,133,0.18)';
      ctx.fillRect(0, 0, PLAY_W, PLAY_H);
    }
    if (w.done && Math.floor(w.t * 2) % 2 === 0) {
      // frozen dead world: the world clock stopped, so this flash is steady
      // text on the last frame — the cabinet's own slam rode the event
      ctx.fillStyle = PAPER;
      ctx.fillText('GAME OVER', (PLAY_W - 9 * 9 * 0.6) / 2, PLAY_H / 2);
    }
  }

  return {
    canvas,
    onEvent(event) {
      // reaction bookkeeping only — pixels come from the snapshot, never from
      // the event stream (the kernel ticks the sim; the view reads state)
      if (event.type === 'gameEnded') {
        const score = Number(event.payload?.score ?? 0);
        if (Number.isFinite(score) && score > sessionHi) sessionHi = score;
      }
    },
    drawFrame(view) {
      if (view.mode === 'attract') {
        drawAttract(view.attractT, view.world);
        return;
      }
      drawRun(view.world);
    },
  };
}
