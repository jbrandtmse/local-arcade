// Galaga sim half (Story 3.9) — authored to docs/game-authoring.md §1/§3:
// the kernel drives tick/events/snapshot/attract; play(seed) (AD-23) rebuilds
// the run from the kernel's seed and autoplay(seed) opens the same world to
// the authored AI in autoplay.js. The world steps at the kernel's pinned
// 1/60 directly (its physics are tuned at that rate — no substep; dt is
// never retyped, the wrapper owns the tick, AD-15).

import { createWorld, step as worldStep, drainFx } from './world.js';
import { autoplayInput } from './autoplay.js';

export function createSim(ctx) {
  const math = ctx.math;
  let mode = 'attract';
  let attractT = 0;
  let runSeed = 1; // the seed play()/autoplay() handed in; a wave continuation reuses it
  let world = createWorld({ seed: runSeed, math });
  let queued = [];

  // fx -> events. Plain fx names (fire/explode/hit) ride as zero-payload
  // events for the authored impulse mapping and the presentation's pixels.
  // 'gameover' becomes the AD-23 triple: raw gameover cue first (the slam
  // reaction binds it), then scoreSubmitted, then gameEnded — same tick,
  // drain order is report order (AD-6). 'clear' becomes the canonical
  // roundBreak: the wave clear IS the round break, and the drain site below
  // continues the same run on the next wave (wave continuation is world law,
  // independent of this mapping). For the recorded seed 1981 the FIRST
  // canonical end is this wave-1 roundBreak at tick 1391 — the end
  // ci/l1-budgets.json's measuredEndTick records — while the gameover triple
  // stays reachable at 2292, inside the cap 2782.
  function drainedEvents() {
    const out = [];
    for (const f of drainFx(world)) {
      if (f === 'gameover') {
        out.push({ type: 'gameover', payload: {} });
        out.push({ type: 'scoreSubmitted', payload: { score: world.score } });
        out.push({ type: 'gameEnded', payload: { score: world.score } });
        continue;
      }
      if (f === 'clear') {
        out.push({ type: 'roundBreak', payload: { wave: world.wave, score: world.score } });
        continue;
      }
      out.push({ type: String(f), payload: {} });
    }
    return out;
  }

  return {
    tick(dt, input) {
      if (mode === 'attract') {
        // Attract liveness (Dead Machine law, AD-8/AD-15): the attract clock
        // is kernel-tick state; the presentation READS it from the snapshot.
        attractT += dt;
        return;
      }
      if (mode === 'autoplay') {
        // A busy cabinet has no seated player: the kernel input object is
        // ignored and the authored AI synthesizes step()'s boolean inputs.
        worldStep(world, dt, autoplayInput(world));
      } else {
        // Declared slots only (AD-7/AD-16): vocab 1 declares axes [move],
        // buttons [start, fire]; the seat's start button opens play, so the
        // sim reads move/fire.
        const c = input.controls;
        const move = typeof c.axes.move === 'number' ? c.axes.move : 0;
        const inp = {
          left: move < 0,
          right: move > 0,
          fire: !!c.buttons.fire?.down,
        };
        worldStep(world, dt, inp);
      }
      queued.push(...drainedEvents());
      if (world.waveCleared) {
        // Wave clear: the same run continues with the next wave, carrying
        // score and lives into a formation built on the same run seed —
        // Galaga's law (an homage, not a copy), and the L1 end-state leg's
        // fuel: the run keeps meeting threats until lives run out.
        world = createWorld({
          seed: runSeed,
          math,
          wave: world.wave + 1,
          score: world.score,
          lives: world.lives,
        });
      }
    },

    events() {
      const out = queued;
      queued = [];
      return out;
    },

    snapshot() {
      // Plain and cursor-carrying (AD-4): the world's own rng cursor joins
      // the snapshot inside the plain world; the injected math harness and
      // the function-valued rng object stay out — they are the harness,
      // not state.
      const { rng, math: _math, ...rest } = world;
      const plain = structuredClone(rest);
      plain.rngCursor = rng.getState();
      return { mode, attractT, kernelRng: ctx.rng.getState(), world: plain };
    },

    attract() {
      mode = 'attract';
      // A mode switch restarts the attract clock: a stale attract phase is
      // state debt, not history. The same law covers the FIELD: the attract
      // screen presents a live wave-1 formation (the PRD's breathing ranks;
      // AD-8's Dead Machine law), and a finished run's dead or half-cleared
      // world is state debt too — the field rebuilds from the run seed so
      // the marquee cabinet never shows a graveyard (blind-hunter review).
      attractT = 0;
      world = createWorld({ seed: runSeed, math });
    },

    play(seed) {
      runSeed = seed;
      world = createWorld({ seed, math });
      queued = [];
      attractT = 0;
      mode = 'play';
    },

    // Identical world rebuild to play(), but the sim drives itself through
    // autoplayInput (hook shape fixed by the contract). The wrapper
    // re-seeds the kernel rng before calling this (AD-4).
    autoplay(seed) {
      runSeed = seed;
      world = createWorld({ seed, math });
      queued = [];
      attractT = 0;
      mode = 'autoplay';
    },
  };
}
