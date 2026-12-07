// Galaga autoplay policy (Story 3.9) — the deterministic AI the L1 gate
// drives the sim with (docs/game-authoring.md §4). Determinism law: pure
// comparisons over plain world state — NO rng read (a rng read in here would
// advance a cursor the world also owns and fork the twins), NO transcendental,
// NO clock. The policy fights like the arcade's own attract mode: always
// track the nearest living enemy and shoot when lined up — a diver in the
// lane is a target worth shooting (it pays double), not something to hide
// from; only a diver actually falling onto the fighter's square gets a
// sidestep. (An earlier "evade divers, never shoot them" policy deadlock-
// stalled the last ranks of wave 1 forever: three enemies, perpetual dives,
// no shot ever fired — the run never ended, red on the seed-1 stub pin.)

import { SHIP_Y } from './world.js';

const ALIGN_FIRE = 5; // shoot when the |dx| to the target is this tight
const CHASE_DEAD = 3; // walk when further off-target than this
const DODGE_LANE = 14; // on-top-of-you horizontal reach worth a sidestep
const DODGE_TOP = SHIP_Y + 30; // a diver this low is in the strike band

export function autoplayInput(w) {
  // nearest living enemy, divers included — shooting a diver is legal play
  let target = null;
  let targetAbs = -1;
  for (const e of w.enemies) {
    if (!e.alive) continue;
    const adx = Math.abs(e.x - w.ship.x);
    if (target === null || adx < targetAbs) {
      target = e;
      targetAbs = adx;
    }
  }
  if (target === null) return { left: false, right: false, fire: false };
  const dx = target.x - w.ship.x;

  // a diver falling onto the fighter's square: step out of the lane first —
  // a traded life is dearer than a double-point kill
  if (target.diving !== null && target.diving.p < 1.2 && Math.abs(dx) < DODGE_LANE && target.y < DODGE_TOP) {
    return { left: dx >= 0, right: dx < 0, fire: false };
  }

  return {
    left: dx < -CHASE_DEAD,
    right: dx > CHASE_DEAD,
    fire: Math.abs(dx) <= ALIGN_FIRE,
  };
}
