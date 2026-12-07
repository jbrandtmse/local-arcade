// Galaga world simulation (Story 3.9) — the pure-sim half of the two-part
// plugin (docs/game-authoring.md §2). Plain data in, plain data out; the
// kernel's math is INJECTED (ctx.math — a raw Math.sin in a sim path is a
// lint-bans death) and every random read goes through the world-local rng
// seeded from the run seed plus the wave index, so a (seed, wave) pair
// replays identically anywhere (AD-4). Coordinates are sim-space: y grows
// UP from the cabinet floor; the fighter stays low, formations stay high.

import { makeRng } from './rng.js';

export const PLAY_W = 224;
export const PLAY_H = 256;
export const SHIP_Y = 18;

const SHIP_HALF = 7;
const SHIP_SPEED = 110;
const BULLET_SPEED = 200;
const FIRE_CD = 0.22;
const MAX_BULLETS = 2;

const FORM_TOP = 168;
const FORM_V = 26;
const FORM_H = 30;
const FORM_MARGIN = 22;
const ROWS = 3;
const SWAY_AMP = 10;
const SWAY_RATE = 1.5;

const DIVE_DUR = 2.2;
const DIVE_FIRST = 1.2;
const DIVE_GAP_MIN = 1.0;
const DIVE_GAP_SPAN = 1.2;

const START_LIVES = 3;
const HIT_INVULN = 2.0;
const HIT_PAUSE = 1.0;

// Score table (the 1981 arcade's class ladder, homage-scale): formation rank
// by row class; a diver pays double (docs/game-authoring.md §7 assets law —
// the table lives in the sim; the adapter draws what the sim says it is worth).
export const SCORE_TYPE = [50, 100, 150];
export const DIVE_MULT = 2;

export function colsFor(wave) {
  return Math.min(4 + (wave - 1), 7);
}

export function waveSize(wave) {
  return ROWS * colsFor(wave);
}

export function formY(row) {
  return FORM_TOP - row * FORM_V;
}

function homeX(col, cols) {
  const span = (cols - 1) * FORM_H;
  return (PLAY_W - span) / 2 + col * FORM_H;
}

export function createWorld(opts) {
  const wave = opts.wave ?? 1;
  const cols = colsFor(wave);
  const enemies = [];
  let oid = 0;
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      // back row = the tough class, front row = the cheap one — the arcade's
      // row ladder, the sim's own (homage, not a copy).
      const type = row === 0 ? 0 : row === 1 ? 1 : 2;
      enemies.push({
        oid: oid++,
        type,
        row,
        col,
        hx: homeX(col, cols),
        x: homeX(col, cols),
        y: formY(row),
        alive: true,
        diving: null,
        sx: 0,
        sy: 0,
        tx: 0,
      });
    }
  }
  return {
    t: 0,
    seed: opts.seed,
    math: opts.math,
    rng: makeRng((opts.seed ^ 0x2f10e9a1) + wave * 40503),
    wave,
    cols,
    score: opts.score ?? 0,
    lives: opts.lives ?? START_LIVES,
    ship: { x: PLAY_W / 2, invuln: 0, fireCd: 0, prevFire: false },
    bullets: [],
    enemies,
    fx: [],
    diveT: DIVE_FIRST,
    hitT: 0,
    done: false,
    waveCleared: false,
  };
}

function fx(w, name) {
  w.fx.push(name);
}

// The one step. dt is always the kernel's fixed 1/60 (the wrapper gates it);
// input is {left, right, fire} booleans — the adapter/autoplay translate the
// control vocabulary into it, the world never reads a control slot itself.
export function step(w, dt, input) {
  if (w.done || w.waveCleared) return; // frozen world: dead or cleared, nothing moves

  w.t += dt;
  if (w.ship.invuln > 0) w.ship.invuln = Math.max(0, w.ship.invuln - dt);
  if (w.ship.fireCd > 0) w.ship.fireCd = Math.max(0, w.ship.fireCd - dt);
  if (w.hitT > 0) w.hitT = Math.max(0, w.hitT - dt);

  // ship move: axis sign, clamped to the playfield
  let dir = 0;
  if (input.left) dir -= 1;
  if (input.right) dir += 1;
  w.ship.x = Math.min(Math.max(w.ship.x + dir * SHIP_SPEED * dt, SHIP_HALF), PLAY_W - SHIP_HALF);

  // fire on the rising edge only; two bullets max aloft (rules.txt law)
  const fire = !!input.fire;
  if (fire && !w.ship.prevFire && w.ship.fireCd <= 0 && w.bullets.length < MAX_BULLETS) {
    w.bullets.push({ x: w.ship.x, y: SHIP_Y + 8, dead: false });
    w.ship.fireCd = FIRE_CD;
    fx(w, 'fire');
  }
  w.ship.prevFire = fire;

  for (const b of w.bullets) b.y += BULLET_SPEED * dt;
  w.bullets = w.bullets.filter((b) => !b.dead && b.y <= PLAY_H);

  // formation sway — the injected math, never a raw Math call
  const sway = w.math.sin(w.t * SWAY_RATE) * SWAY_AMP;

  // dive scheduling: world rng ONLY, and never while a hit is being resolved
  w.diveT -= dt;
  if (w.diveT <= 0 && w.hitT <= 0) {
    const ranks = w.enemies.filter((e) => e.alive && e.diving === null);
    if (ranks.length > 0) {
      w.diveT = DIVE_GAP_MIN + w.rng.next() * DIVE_GAP_SPAN;
      const pick = ranks[Math.floor(w.rng.next() * ranks.length)];
      pick.diving = { p: 0 };
      pick.sx = pick.hx + sway;
      pick.sy = formY(pick.row);
      pick.tx = w.ship.x;
    } else {
      w.diveT = DIVE_GAP_MIN;
    }
  }

  for (const e of w.enemies) {
    if (!e.alive) continue;
    e.x = e.hx + sway;
    e.y = formY(e.row);
    if (e.diving === null) continue;
    e.diving.p += dt / DIVE_DUR;
    const p = e.diving.p;
    if (p < 1) {
      // down the lane toward where the ship stood when the dive launched
      e.x = e.sx + (e.tx - e.sx) * p;
      e.y = e.sy + (SHIP_Y + 6 - e.sy) * p;
    } else if (p < 2) {
      // back up to the formation
      const q = p - 1;
      e.x = e.tx + (e.hx + sway - e.tx) * q;
      e.y = SHIP_Y + 6 + (e.sy - (SHIP_Y + 6)) * q;
    } else {
      e.diving = null;
    }
  }

  // bullets vs enemies — formation ranks and divers both shootable; divers
  // pay the double (the arcade law the rules card teaches)
  for (const b of w.bullets) {
    if (b.dead) continue;
    for (const e of w.enemies) {
      if (!e.alive) continue;
      if (Math.abs(e.x - b.x) < 8 && Math.abs(e.y - b.y) < 8) {
        const wasDiving = e.diving !== null;
        e.alive = false;
        e.diving = null;
        b.dead = true;
        w.score += SCORE_TYPE[e.type] * (wasDiving ? DIVE_MULT : 1);
        fx(w, 'explode');
        break;
      }
    }
  }
  w.bullets = w.bullets.filter((b) => !b.dead);

  // a diver in the lower lane that touches the fighter costs a life
  if (w.hitT <= 0 && w.ship.invuln <= 0) {
    for (const e of w.enemies) {
      if (!e.alive || e.diving === null) continue;
      if (e.diving.p < 0.8) continue;
      if (Math.abs(e.x - w.ship.x) < 9 && Math.abs(e.y - SHIP_Y) < 9) {
        w.lives -= 1;
        e.diving = null;
        if (w.lives < 1) {
          w.done = true;
          fx(w, 'gameover');
        } else {
          fx(w, 'hit');
          w.hitT = HIT_PAUSE;
          w.ship.invuln = HIT_INVULN;
        }
        break;
      }
    }
  }

  // wave clear: every rank down. The drain site in index.js decides the
  // continuation (next wave, same run) — the world just stops (witness 4).
  if (!w.done && w.enemies.every((e) => !e.alive)) {
    w.waveCleared = true;
    fx(w, 'clear');
  }
}

export function drainFx(w) {
  const out = w.fx;
  w.fx = [];
  return out;
}
