// Moon Patrol sim half — Story 3.10 rewrite (the Story 1.5 provisional wrap
// over the vendored world was retired with its provenance seams; this entry
// is authored to docs/game-authoring.md §1/§3 directly). The kernel drives
// tick/events/snapshot/attract; play(seed) (AD-23) rebuilds the play world
// from the kernel's seed and autoplay(seed) (AD-23, Story 1.6) opens the
// same world to the authored AI in autoplay.js.
//
// The world steps at dt/2 twice per kernel tick: its physics are tuned at
// 1/120, and halving the kernel's pinned 1/60 lands exactly on that substep
// (dt is never retyped — the wrapper owns the tick, AD-15).

import { createWorld, step as worldStep, drainFx } from './world.js';
import { autoplayInput } from './autoplay.js';

export function createSim(ctx) {
  const math = ctx.math;
  let mode = 'attract';
  let attractT = 0;
  let world = createWorld({ seed: 1, math });
  let queued = [];
  let runSeed = 1; // the seed play()/autoplay() handed in; a continuation reuses it

  // fx -> events. Plain fx names are sound/impact cues the kernel has no
  // dedicated use for yet — they ride as zero-payload events (the authored
  // impulse mapping binds jump/explode/hit/gameover from them, honest and
  // cheap). The plain burst request becomes the game-local 'burst' event the
  // presentation turns into pixels. 'gameover' becomes the AD-23 pair:
  // scoreSubmitted FIRST, then gameEnded, same tick — drain order is report
  // order (AD-6), and the raw gameover cue rides ahead of the pair for the
  // slam reaction (Design Notes 7).
  function drainedEvents() {
    const out = [];
    for (const f of drainFx(world)) {
      if (typeof f === 'object' && f !== null && f.burst === true) {
        out.push({ type: 'burst', payload: { x: f.x, y: f.y, n: f.n, color: f.color } });
        continue;
      }
      if (f === 'gameover') {
        out.push({ type: 'gameover', payload: {} });
        out.push({ type: 'scoreSubmitted', payload: { score: world.score } });
        out.push({ type: 'gameEnded', payload: { score: world.score } });
        continue;
      }
      if (f === 'clear') {
        out.push({ type: 'roundBreak', payload: {} });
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
        // is kernel-tick state; the presentation READS it from the snapshot —
        // there is no wall clock anywhere in the game.
        attractT += dt;
        return;
      }
      if (mode === 'autoplay') {
        // A busy cabinet has no seated player: the kernel input object is
        // ignored and the authored AI synthesizes step()'s boolean inputs
        // from the live world, once per substep.
        worldStep(world, dt / 2, autoplayInput(world));
        worldStep(world, dt / 2, autoplayInput(world));
      } else {
        // Declared slots only (AD-7/AD-16): vocab 1 declares axes [move],
        // buttons [start, jump, fire]; the seat's start button opens play,
        // so the sim reads move/jump/fire.
        const c = input.controls;
        const move = typeof c.axes.move === 'number' ? c.axes.move : 0;
        const inp = {
          left: move < 0,
          right: move > 0,
          jump: !!c.buttons.jump?.down,
          fire: !!c.buttons.fire?.down,
        };
        worldStep(world, dt / 2, inp);
        worldStep(world, dt / 2, inp);
      }
      queued.push(...drainedEvents());
      if (world.done) {
        // Champion law: Beginner clears -> the same run continues on the
        // Champion course, carrying score, lives, and extra-life progress
        // into a fresh course built on the same run seed; the Champion
        // course loops. courseIndex is 1 for every continuation.
        world = createWorld({
          seed: runSeed,
          math,
          courseIndex: 1,
          score: world.score,
          lives: world.lives,
          extraLifeIdx: world.extraLifeIdx,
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
      // the snapshot; the injected math harness and the function-valued rng
      // object stay out — they are the harness, not state.
      const { rng, math: _math, ...rest } = world;
      const plain = structuredClone(rest);
      plain.rngCursor = rng.getState();
      return { mode, attractT, kernelRng: ctx.rng.getState(), world: plain };
    },

    attract() {
      mode = 'attract';
    },

    play(seed) {
      runSeed = seed;
      world = createWorld({ seed, math });
      queued = [];
      // A mode switch restarts the attract clock: a stale attract phase is
      // state debt, not history — the next attract cycle starts fresh.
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
