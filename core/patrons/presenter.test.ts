// Story 1.6 QA (AC1/AC2), re-anchored by Story 3.17 (AD-23/DW-68): the
// figure presenter — the kernel reaction library and the figure state
// machine, now keyed PER FIGURE (volumeId): two figures at one Cabinet
// must not share one pose, and a mapped event at one Cabinet never
// re-poses another Cabinet's figure (mutation: key everything back off a
// single shared offset and the per-figure legs below redden — two
// figures, one pose). Pins, at the pure-module tier (the real-loop
// causality rows live in scheduler.test.ts): the authored library values,
// the react/step lifecycle with retirement at the authored duration
// (reactions never loop on their own), the replace-not-stack semantics,
// the offset curve shape (rises then rests, exact zero at rest, no
// transcendental needed — the parabola law), the handoff carriers retiring
// EXACTLY at PATRON_HANDOFF_WINDOW_TICKS, the stateless wait sway, and
// the purity scans AC1/AC2 name: NO figure/Patron/busy carrier anywhere
// in the game's presentation half (the adapter never poses a figure —
// mutation "pose the figure from adapter.js" dies here), no "busy" in the
// presenter (busy IS autoplay, no busy-animation path), and zero
// wall-clock in core/patrons (AD-3).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { REACTIONS, createFigurePresenter, type FigureOffset } from "./presenter.ts";
import { playPoseFor } from "../seat.ts";
import { PATRON_HANDOFF_WINDOW_TICKS } from "../tuning.ts";

const REPO = path.resolve(import.meta.dirname, "..", "..");

const REST: FigureOffset = { legsY: 0, torsoY: 0, torsoLean: 0, headY: 0 };

test("the authored reaction library is exactly the Design-Notes-8 authored data, and the gen-registry reaction list is the SAME list (the mapping validator and the library never drift)", () => {
  assert.deepEqual(REACTIONS, {
    flinch: { durationTicks: 12, crouch: 0.08, lean: 0.05, hop: 0 },
    jump: { durationTicks: 30, crouch: 0, lean: 0, hop: 0.35 },
    slam: { durationTicks: 18, crouch: 0.22, lean: 0.1, hop: 0 },
  });
  const gen = readFileSync(path.join(REPO, "tools", "gen-registry.mjs"), "utf8");
  const m = /const REACTIONS = \[([^\]]*)\]/.exec(gen);
  assert.ok(m, "tools/gen-registry.mjs declares its own REACTIONS validation list");
  const names = [...m[1]!.matchAll(/"([^"]+)"/g)].map((x) => x[1]).sort();
  assert.deepEqual(names, Object.keys(REACTIONS).sort(), "validator list and library keys are one set — an impulse mapping can only name a real reaction");
});

test("react/step lifecycle: state at react time, live while under duration, retired EXACTLY at the authored duration, and never self-restarts", () => {
  const p = createFigurePresenter();
  assert.deepEqual(p.state(), { reaction: null, startTick: -1, elapsedTicks: 0 }, "boots idle");
  assert.deepEqual(p.figureOffset("cabinet-B0"), REST, "at rest the figure stands unoffset");
  p.react("jump", 100, "cabinet-B0");
  assert.deepEqual(p.state(), { reaction: "jump", startTick: 100, elapsedTicks: 0 });
  for (let e = 1; e < 30; e++) {
    p.step(100 + e);
    assert.deepEqual(p.state(), { reaction: "jump", startTick: 100, elapsedTicks: e }, `tick ${100 + e}: live at elapsed ${e}`);
  }
  p.step(130); // elapsed 30 === durationTicks
  assert.deepEqual(p.state(), { reaction: null, startTick: -1, elapsedTicks: 0 }, "retired at the authored duration — no canned loop");
  assert.deepEqual(p.figureOffset("cabinet-B0"), REST, "offset zero again the moment the reaction retires");
  for (const t of [131, 200, 1000]) {
    p.step(t);
    assert.equal(p.state().reaction, null, "step never restarts a retired reaction");
  }
});

test("a fresh mapped event REPLACES the live one on the SAME figure (one reaction per event, no stacking, no queue)", () => {
  const p = createFigurePresenter();
  p.react("flinch", 10, "cabinet-B0");
  p.step(14);
  assert.equal(p.state().elapsedTicks, 4, "flinch live at elapsed 4");
  p.react("jump", 15, "cabinet-B0");
  assert.deepEqual(p.state(), { reaction: "jump", startTick: 15, elapsedTicks: 0 }, "replaced: the fresh event owns the state, elapsed resets");
  p.step(20);
  assert.deepEqual(p.state(), { reaction: "jump", startTick: 15, elapsedTicks: 5 }, "the replacement, not the replaced, advances");
});

test("Story 3.17 per-figure keying: reactions live per volumeId — a mapped event at one Cabinet never re-poses another Cabinet's figure (mutation: collapse to one shared offset and B0's curve is clobbered by B1's flinch, red here)", () => {
  const p = createFigurePresenter();
  p.react("jump", 10, "cabinet-B0");
  p.react("flinch", 12, "cabinet-B1");
  p.step(15); // B0 elapsed 5 (jump live), B1 elapsed 3 (flinch live)
  const b0 = p.figureOffset("cabinet-B0");
  const b1 = p.figureOffset("cabinet-B1");
  assert.ok(b0.legsY > 0, "B0's jump is mid-hop (legs rise)");
  assert.equal(b1.legsY, 0, "B1's flinch never lifts its figure — B0's hop did not bleed over");
  assert.ok(b1.torsoLean > 0, "B1 carries its own lean curve");
  // Retirement is per-figure too: the flinch retires at its own duration
  // without touching B0's still-live jump.
  for (let t = 16; t <= 30; t++) p.step(t);
  assert.deepEqual(p.figureOffset("cabinet-B1"), REST, "B1's flinch retired at its own duration");
  assert.ok(p.figureOffset("cabinet-B0").legsY > 0, "B0's jump (30-tick) is still live at tick 30");
  // An unkeyed figure reads REST (no phantom carrier).
  assert.deepEqual(p.figureOffset("cabinet-BX"), REST, "unknown volumeId = rest");
  // A figure at the SAME Cabinet as the playing one (the waiting Patron
  // pair): two volumeId keys, two poses — the pair law main.ts builds.
  p.react("slam", 31, "cabinet-B0");
  assert.ok(p.figureOffset("cabinet-B0").torsoY < 0 && p.figureOffset("cabinet-B1").legsY === 0, "the pair never shares one pose");
});

test("offset curves: rise then rest inside the span, exact amplitudes at the peak, sign law per reaction, and a pure read (offset() mutates nothing)", () => {
  const sample = (kind: keyof typeof REACTIONS): { off: FigureOffset[]; def: (typeof REACTIONS)[keyof typeof REACTIONS] } => {
    const p = createFigurePresenter();
    p.react(kind, 0, "cabinet-B0");
    const def = REACTIONS[kind];
    const off: FigureOffset[] = [];
    for (let e = 0; e < def.durationTicks; e++) {
      p.step(e);
      const a = p.figureOffset("cabinet-B0");
      const b = p.figureOffset("cabinet-B0");
      assert.deepEqual(a, b, `${kind} elapsed ${e}: figureOffset is a pure read`);
      assert.ok(a.headY === a.torsoY, `${kind} elapsed ${e}: head rides the torso exactly`);
      off.push(a);
    }
    return { off, def };
  };
  const shape = (vals: number[]): void => {
    let peak = 0;
    for (let i = 1; i < vals.length; i++) if (Math.abs(vals[i]!) > Math.abs(vals[peak]!)) peak = i;
    assert.ok(peak > 0 && peak < vals.length - 1, "the curve peaks inside the span (starts small, ends small)");
    for (let i = 1; i < vals.length; i++) {
      const rising = Math.abs(vals[i]!) >= Math.abs(vals[i - 1]!);
      const falling = Math.abs(vals[i]!) <= Math.abs(vals[i - 1]!);
      if (i <= peak) assert.ok(rising, `|curve| rises to the peak (step ${i})`);
      else assert.ok(falling, `|curve| settles after the peak (step ${i})`);
    }
  };

  // flinch: upper-body crouch + lean, feet planted, peak amplitude within 1%
  // of the authored 0.08m / 0.05m.
  const fl = sample("flinch");
  shape(fl.off.map((o) => o.torsoLean));
  for (const o of fl.off) {
    assert.equal(o.legsY, 0, "flinch never lifts the figure");
    assert.ok(o.torsoY < 0 && o.headY < 0, "the upper body rides DOWN");
    assert.ok(o.torsoLean > 0, "lean along the facing");
    assert.ok(o.torsoY >= -REACTIONS.flinch.crouch, "never deeper than the authored crouch");
    assert.ok(o.torsoLean <= REACTIONS.flinch.lean, "never past the authored lean");
  }
  assert.ok(Math.max(...fl.off.map((o) => -o.torsoY)) > 0.99 * REACTIONS.flinch.crouch, "the flinch reaches its authored amplitude (a curve that never peaks is dead animation)");

  // jump: whole-body hop, feet AND body rise together, peak ~0.35m.
  const j = sample("jump");
  shape(j.off.map((o) => o.legsY));
  for (const o of j.off) {
    assert.ok(o.legsY > 0 && o.torsoY > 0, "hop lifts the whole figure");
    assert.equal(o.torsoLean, 0, "jump carries no lean");
    assert.ok(o.torsoY <= REACTIONS.jump.hop, "never above the authored hop amplitude");
  }
  assert.ok(Math.max(...j.off.map((o) => o.legsY)) > 0.99 * REACTIONS.jump.hop, "the hop reaches 0.35 m at its peak");

  // slam: deeper upper-body down arc with a forward lean (game over settle).
  const s = sample("slam");
  shape(s.off.map((o) => o.torsoLean));
  for (const o of s.off) {
    assert.equal(o.legsY, 0, "slam stays planted");
    assert.ok(o.torsoY < 0, "upper body down");
    assert.ok(o.torsoY >= -REACTIONS.slam.crouch, "never deeper than the authored down amplitude");
    assert.ok(o.torsoLean > 0 && o.torsoLean <= REACTIONS.slam.lean, "with the authored lean");
  }
  assert.ok(Math.max(...s.off.map((o) => -o.torsoY)) > 0.99 * REACTIONS.slam.crouch, "the slam reaches its 0.22 m settle depth");
});

test("an unknown reaction name dies loudly at the library — the only names the mapping may target are the three authored ones", () => {
  const p = createFigurePresenter();
  const loose = p as unknown as { react(kind: string, tick: number, volumeId: string): void };
  for (const bad of ["shrug", "", "Flinch", "flinch "]) {
    assert.throws(() => loose.react(bad, 5, "cabinet-B0"), /not a kernel reaction/, `"${bad}" is not a kernel reaction`);
  }
  p.react("jump", 5, "cabinet-B0");
  assert.throws(() => loose.react("shrug", 6, "cabinet-B0"), /not a kernel reaction/);
  assert.deepEqual(p.state(), { reaction: "jump", startTick: 5, elapsedTicks: 0 }, "a rejected name leaves the live reaction untouched");
});

test("Story 3.17 handoff carriers: setHandoff arms the seat-claim + lift-off pair, both ride the same parabola over the window, and the carriers retire EXACTLY at PATRON_HANDOFF_WINDOW_TICKS", () => {
  const p = createFigurePresenter();
  const W = PATRON_HANDOFF_WINDOW_TICKS;
  assert.equal(p.handoffOffsets("cabinet-B0", 100), null, "no carrier before the break");
  p.setHandoff("cabinet-B0", 100);
  assert.equal(p.handoffOffsets("cabinet-B0", 99), null, "the carrier never reads backward of its stamp");
  // Sign law: the incumbent lifts OFF (legs rise, lean settles back), the
  // incoming figure settles INTO the seat (torso down, small forward lean).
  const mid = p.handoffOffsets("cabinet-B0", 100 + Math.floor(W / 2))!;
  assert.ok(mid.liftOff.legsY > 0 && mid.liftOff.torsoY > 0, "lift-off rises");
  assert.ok(mid.liftOff.torsoLean < 0, "with a settle-back lean");
  assert.ok(mid.seatClaim.torsoY < 0 && mid.seatClaim.headY === mid.seatClaim.torsoY, "seat-claim settles into the chair, head riding torso");
  assert.equal(mid.liftOff.headY, mid.liftOff.torsoY, "and on the lift-off figure too");
  // Shape: the window curve rises then rests, peaks dead centre.
  const lift: number[] = [];
  for (let e = 0; e < W; e++) lift.push(p.handoffOffsets("cabinet-B0", 100 + e)!.liftOff.legsY);
  let peak = 0;
  for (let i = 1; i < lift.length; i++) if (lift[i]! > lift[peak]!) peak = i;
  assert.ok(Math.abs(peak - (W / 2 - 0.5)) <= 1, "the parabola peaks dead centre of the window");
  for (let i = 1; i < lift.length; i++) {
    if (i <= peak) assert.ok(lift[i]! >= lift[i - 1]!, `rises to the peak (${String(i)})`);
    else assert.ok(lift[i]! <= lift[i - 1]!, `settles after the peak (${String(i)})`);
  }
  // Retirement EXACTLY at the window row — step() purges the carrier.
  assert.notEqual(p.handoffOffsets("cabinet-B0", 100 + W - 1), null, "live on the last tick inside the window");
  p.step(100 + W);
  assert.equal(p.handoffOffsets("cabinet-B0", 100 + W), null, "retired exactly at PATRON_HANDOFF_WINDOW_TICKS");
  // Carriers are per-Cabinet: a handoff at B0 never arms B1.
  p.setHandoff("cabinet-B1", 200);
  assert.equal(p.handoffOffsets("cabinet-B0", 205), null, "B0's carrier stayed retired");
  assert.notEqual(p.handoffOffsets("cabinet-B1", 205), null, "B1's own carrier is live");
});

test("Story 3.17 wait sway is STATELESS: waitSway is pure arithmetic on the tick — same tick always, it never reads or writes figure state, and it stays inside its authored amplitudes", () => {
  const p = createFigurePresenter();
  const a = p.waitSway(50);
  assert.deepEqual(p.waitSway(50), a, "same tick, byte-identical sway (no state to drift)");
  assert.ok(a.legsY === 0 && Math.abs(a.torsoLean) <= 0.02 && Math.abs(a.torsoY) <= 0.01, "the sway rides its authored amplitudes");
  const seen = new Set<number>();
  for (let t = 0; t < 120; t++) seen.add(p.waitSway(t).torsoLean);
  assert.ok(seen.size > 8, "the figure actually shifts weight across the cycle (a frozen wait stance is a statue, not a Patron)");
  assert.deepEqual(p.waitSway(0), p.waitSway(120), "the cycle closes (120-tick period, pure mod arithmetic)");
  // Stateless means state-free: reacting a figure never changes the sway.
  p.react("jump", 10, "cabinet-B0");
  assert.deepEqual(p.waitSway(50), a, "the sway never couples to reaction state");
});

test("the figure stands at the seat's authored play pose — playPoseFor reused, not copied (Design Notes 9)", () => {
  const p = createFigurePresenter();
  assert.deepEqual(p.figurePose("cabinet-B0"), playPoseFor("cabinet-B0"));
});

test("purity scans (AC1/AC2): no figure/Patron/busy carrier in the game's presentation half, no busy string in the presenter, zero wall-clock in core/patrons (the adapter never poses a figure; busy IS autoplay; AD-3)", () => {
  const presDir = path.join(REPO, "games", "moon-patrol", "presentation");
  const sources = readdirSync(presDir).filter((f) => f.endsWith(".js") && !f.endsWith(".test.js"));
  assert.ok(sources.length >= 1, "the presentation half has sources to scan");
  for (const file of sources) {
    const src = readFileSync(path.join(presDir, file), "utf8");
    for (const banned of [/figure/i, /patron/i, /busy/i]) {
      assert.ok(!banned.test(src), `games/moon-patrol/presentation/${file} must not carry ${banned} — the adapter never poses a figure and no busy-animation path exists (AD-23)`);
    }
  }
  for (const mod of ["presenter.ts", "scheduler.ts"]) {
    const src = readFileSync(path.join(REPO, "core", "patrons", mod), "utf8");
    for (const banned of ["performance.now", "Date.now", "Math.random"]) {
      assert.ok(!src.includes(banned), `core/patrons/${mod} must not read ${banned} (figure/scheduler state is kernel tick state, AD-3)`);
    }
  }
  const presenterSrc = readFileSync(path.join(REPO, "core", "patrons", "presenter.ts"), "utf8");
  assert.ok(!/busy/i.test(presenterSrc), "the presenter animation carrier carries no busy string beyond reaction data (AC1: no separate busy animation exists)");
});
