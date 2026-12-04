// Moon Patrol autoplay AI — Story 3.10 rewrite. The Patron driving a busy
// cabinet (AD-23): given the LIVE world, synthesize step()'s boolean inputs
// {left, right, jump, fire}; sim/index.js calls it once per substep in mode
// 'autoplay'. Provenance-exempt authored glue like sim/index.js.
//
// Determinism law: pure comparisons over world state — no rng read, no wall
// clock, no engine transcendental/random (ci/lint-bans.mjs scans this file
// with zero exemptions; jumpReach() in world.js is a rational expression).
//
// Policy (landing-safety planner, re-expressed per substep): never reverse —
// left only brakes; hop when an obstacle enters the launch window and the
// landing zone at the current speed is clear; brake when that zone is not;
// fire always, with one exception: while a lander lives, fire waits for the
// narrow alignment window (its touchdown ends the run, and pausing keeps the
// up-missile pipeline clear so the volley that lands is the aligned one).

import { CFG } from './config.js';
import { jumpReach } from './world.js';

const B = CFG.buggy;

// landing-zone safety at `speed`: no hole, hazard, or hover under the jump
// arc's touchdown span (8 px rim tolerance on craters; the mine hitbox inset
// law mirrored from the collision code)
function landingSafe(w, speed) {
  const la = w.buggy.x + jumpReach(speed);
  const lb = la + B.w;
  for (const c of w.craters) {
    const ov = Math.min(lb, c.x2) - Math.max(la, c.x1);
    if (ov > 8) return false;
  }
  for (const o of w.ground) {
    if (o.type === 'plant' || o.type === 'crater') continue;
    if (o.type === 'minefield') {
      for (const m of o.mines) {
        if (lb > m.x + 3 && la < m.x + m.w - 3) return false;
      }
      continue;
    }
    if (lb > o.x && la < o.x + o.w) return false;
  }
  for (const e of w.enemies) {
    if (e.kind === 'hover' && lb > e.x - e.w / 2 && la < e.x + e.w / 2) return false;
  }
  return true;
}

// firing law: hold fire except while a lander lives — then only inside the
// narrow alignment window
function firing(w, center) {
  const lander = w.enemies.find((e) => e.kind === 'lander');
  if (lander !== undefined) return Math.abs(lander.x - center) <= 12;
  return true;
}

export function autoplayInput(w) {
  const front = w.buggy.x + B.w;
  const center = w.buggy.x + B.w / 2;
  const reach = jumpReach(w.buggy.speed);

  // air phase: brake (slow the arc's reach) unless the landing zone is clear
  if (!w.buggy.onGround) {
    return {
      left: !landingSafe(w, w.buggy.speed),
      right: false,
      jump: false,
      fire: firing(w, center),
    };
  }

  let jump = false;

  const hover = w.enemies.find((e) => e.kind === 'hover');
  if (hover !== undefined) {
    if (hover.x > front && hover.x - front < reach * 0.45) jump = true;
    else if (hover.x < front && hover.x > w.buggy.x - 40) jump = true;
  }
  for (const bo of w.bombs) {
    if (bo.x > front && bo.x - front < reach * 0.55) jump = true;
  }
  for (const s of w.shells) {
    if (s.x > front && s.x - front < 90) jump = true;
  }
  for (const c of w.craters) {
    if (c.x1 > front && c.x1 - front < reach * 0.45) jump = true;
  }
  for (const o of w.ground) {
    if (o.type === 'minefield') {
      for (const m of o.mines) {
        if (m.x > front && m.x - front < reach * 0.42) jump = true;
      }
      continue;
    }
    if (o.type === 'plant' || o.type === 'crater') continue;
    if (o.x + o.w >= front && o.x - front < reach * 0.42) jump = true;
  }

  let brake = false;
  if (jump && !landingSafe(w, w.buggy.speed)) {
    // unsafe launch: hold the hop unless contact is imminent at this speed
    const imminent =
      w.craters.some((c) => c.x1 <= front + 12 && c.x2 > front) ||
      w.ground.some(
        (o) =>
          o.type !== 'plant' && o.type !== 'crater' && o.type !== 'minefield' &&
          o.x + o.w > front && o.x <= front + 12,
      );
    if (!imminent) jump = false;
    brake = true;
  }

  return { left: brake, right: !brake, jump, fire: firing(w, center) };
}
