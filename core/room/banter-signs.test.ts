// Story 3.17 QA (AD-24/FR-4, AC3): the banter sign — its census, its
// pose law, and the subtitle hold's NEAR/coalesce laws. Three families,
// one file, because the census is WHAT the other two gates join (AD-24):
//   * CENSUS: exactly one room-sign per BUSY placement, placement-ridden
//     (the claim-check idiom) — the whitelist is data, never a typed list.
//   * POSE: the claim-check coin-door-neighbourhood law (closed panel
//     pose, shifted right at coin-slot height, proud of the front plane).
//   * HOLD: the painted-line hold in surfaces.ts — FIFO, COALESCE among
//     not-yet-started records (witness 11: the stage's counters already
//     advanced; the head never moves), FREEZE away, RE-APPROACH restarts
//     a FRESH full dwell (this is the NEAR-law host review pass 2 named),
//     retire at full dwell with the next queued line starting at the SAME
//     tick, and takePaintStart edges — the cue re-arms per PAINTED line,
//     never per feed.
// Tier: real placements + real pose primitives (no canvas, no three.js
// here — the painter's fit legs are the executed legs in
// core/room/surfaces.test.ts, witness 12).
import test from "node:test";
import assert from "node:assert/strict";
import {
  banterSignSurfaces,
  banterSignPose,
  BANTER_SIGN_CAP_HEIGHT_M,
  BANTER_SIGN_GAP_M,
  BANTER_SIGN_SHEET_HEIGHT_M,
  BANTER_SIGN_SHEET_WIDTH_M,
  BANTER_SIGN_STANDOFF_M,
} from "./banter-signs.ts";
import { PAPER_CARD } from "./tokens.ts";
import { cabinetPlacements, coinDoorPoseFor, placementGeometry, shellForType } from "./cabinets.ts";
import { createBanterSignHold } from "./surfaces.ts";

const busy = cabinetPlacements.filter((p) => p.busy === true);

// --- CENSUS ------------------------------------------------------------------

test("census: exactly one banter sign per BUSY placement — both directions (every busy placement has one and only one; no idle placement carries a sheet), placement-ridden order", () => {
  assert.ok(busy.length >= 1, "the room has busy placements to carry (today N=2: B0 + B1)");
  assert.deepEqual(
    banterSignSurfaces.map((s) => s.volumeId),
    busy.map((p) => p.volumeId),
    "one record per busy placement, in placement order — the census IS cabinetPlacements.filter(busy), never a hand-typed list (extend-the-list-and-count-moves law)",
  );
  for (const p of busy) {
    assert.equal(banterSignSurfaces.filter((s) => s.volumeId === p.volumeId).length, 1, `${p.volumeId} carries exactly one banter sheet`);
  }
  const idle = cabinetPlacements.filter((p) => p.busy !== true).map((p) => p.volumeId);
  for (const s of banterSignSurfaces) {
    assert.ok(!idle.includes(s.volumeId), `no sheet rides the idle placement ${s.volumeId} (an idle cabinet voices nothing)`);
  }
});

test("family literals: every sheet is a room-sign on paper-card stock at the shipped dims, with the cap at the AD-24 room-sign floor (>= 0.06 m), never re-lettered per line", () => {
  for (const s of banterSignSurfaces) {
    assert.equal(s.kind, "room-sign", "AD-24 quartet kind — Extracted from SignKind, never a fifth kind");
    assert.equal(s.stock, "paper-card", "the paper-family stock (flyer/claim-check sibling, UX-DR11)");
    assert.equal(s.stockHex, PAPER_CARD, "the paper token hex is what main.ts materializes");
    assert.equal(s.width, BANTER_SIGN_SHEET_WIDTH_M);
    assert.equal(s.height, BANTER_SIGN_SHEET_HEIGHT_M);
    assert.equal(s.capHeight, BANTER_SIGN_CAP_HEIGHT_M);
    assert.ok(s.capHeight >= 0.06, "the AD-24 room-sign cap floor (DESIGN.md typography, WELCOME_FLYER precedent)");
  }
  // Shipped literals, pinned directly so a constant edit reddens even if
  // every derived check below still passes on the new value.
  assert.deepEqual(
    [BANTER_SIGN_SHEET_WIDTH_M, BANTER_SIGN_SHEET_HEIGHT_M, BANTER_SIGN_CAP_HEIGHT_M, BANTER_SIGN_STANDOFF_M, BANTER_SIGN_GAP_M],
    [0.66, 0.42, 0.06, 0.004, 0.02],
    "the shipped sheet dims (0.66 x 0.42 m at the 0.06 m cap; 0.004 m standoff; 0.02 m gap) — the fit arithmetic in banter-signs.ts:69-73 binds THESE numbers; the surfaces.test.ts painter legs paint every census line at them",
  );
});

// --- POSE --------------------------------------------------------------------

test("pose law: the closed coin-door panel pose shifted to the visitor's RIGHT at coin-slot height, proud of the front plane by the standoff — recomputed from the cabinets primitives per placement (the claim-check.ts:143-159 idiom, verbatim shape)", () => {
  for (const s of banterSignSurfaces) {
    const placement = cabinetPlacements.find((p) => p.volumeId === s.volumeId)!;
    const g = placementGeometry(placement.slotId, placement.cabinetType);
    const closed = coinDoorPoseFor(g, false, placement.cabinetType);
    const shell = shellForType(placement.cabinetType);
    const rightShift = shell.coinDoor.width / 2 + BANTER_SIGN_GAP_M + BANTER_SIGN_SHEET_WIDTH_M / 2;

    // Sheet centre: half a coin-door plus the gap plus half a sheet to the
    // right — its LEFT edge clears the closed panel's right edge by GAP.
    const dx = s.position.x - closed.panel.x;
    const dz = s.position.z - closed.panel.z;
    const alongRight = dx * g.right.x + dz * g.right.z;
    const alongFacing = dx * g.facing.x + dz * g.facing.z;
    assert.ok(Math.abs(alongRight - rightShift) < 1e-9, `${s.volumeId}: right-edge gap is BANTER_SIGN_GAP_M (mutation: a centre-shift arithmetic slip reddens here)`);
    assert.ok(Math.abs(alongFacing - BANTER_SIGN_STANDOFF_M) < 1e-9, `${s.volumeId}: the sheet stands proud of the CLOSED panel plane by exactly the standoff (never inside the cabinet, never floating free)`);
    assert.equal(s.position.y, shell.coinSlot.centerY, `${s.volumeId}: the sheet's vertical centre rides the coin-slot height (claim-check sibling) — the bottom edge stays clear of the floor on every shipped shell, sit-down included`);
    assert.deepEqual(s.facing, { x: g.facing.x, z: g.facing.z }, `${s.volumeId}: the sheet faces out of the front plane`);

    // And the module's own pose function agrees with the census row.
    assert.deepEqual(banterSignPose(placement.slotId, placement.cabinetType), { position: s.position, facing: s.facing }, `${s.volumeId}: census row and banterSignPose() are the same arithmetic (main.ts may call either, drift is impossible)`);
  }
});

// --- HOLD --------------------------------------------------------------------

const D = (line: string, eventId = "fire", dwellTicks = 10) => ({ eventId, line, dwellTicks });

test("hold FIFO: the first NEAR step starts the head painting (start edge fires exactly once), and lines paint in feed order at FULL dwell each — the next queued line starts at the SAME tick the head retires", () => {
  const h = createBanterSignHold();
  const v = "cabinet-B0";
  assert.equal(h.currentLine(v), null, "a fresh Cabinet's sheet is blank paper");
  h.feed(v, D("first line", "fire"));
  h.feed(v, D("second line", "clear"));
  assert.equal(h.depth(v), 2, "both queued (distinct eventIds — nothing merges, nothing paints before the visitor is near)");
  assert.equal(h.takePaintStart(v), false, "a feed alone is not a paint start (the cue lands with the LETTERS, not the queue)");

  h.step(v, 0, true);
  assert.equal(h.currentLine(v), "first line", "the first near step starts the head");
  assert.equal(h.takePaintStart(v), true, "start edge reported once");
  assert.equal(h.takePaintStart(v), false, "read-and-clear: the head keeps painting, no re-cue");

  for (let t = 1; t < 10; t++) h.step(v, t, true);
  assert.equal(h.currentLine(v), "first line", "still painting one tick short of the dwell");
  h.step(v, 10, true);
  assert.equal(h.currentLine(v), "second line", "retired at the FULL dwell and the next queued line started at the SAME tick (drain order, no blank-tick gap)");
  assert.equal(h.depth(v), 0);
  assert.equal(h.takePaintStart(v), true, "the queued line's start is its own edge (per painted line, AC's cue law)");
  h.step(v, 20, true);
  assert.equal(h.currentLine(v), null, "and it retires at its own full dwell");
});

test("hold COALESCE (witness 11): a re-feed of an eventId among NOT-YET-STARTED records replaces the pending text IN PLACE (queue order kept, depth stays 1, no extra start-edge ever fires); the painting head NEVER moves and a same-eventId feed while it paints queues FRESH behind it", () => {
  const h = createBanterSignHold();
  const v = "cabinet-B1";
  h.feed(v, D("fire one"));
  h.feed(v, D("fire two")); // same eventId, not yet started -> coalesces
  assert.equal(h.depth(v), 1, "coalesced: the pending slot was REPLACED, not appended");
  h.step(v, 0, true);
  assert.equal(h.currentLine(v), "fire two", "the LAST authored line is what paints (the stage's counters already advanced — the rotation never rewinds; dialogue.test.ts pins that half)");
  assert.equal(h.takePaintStart(v), true, "exactly one start edge for two feeds");

  // Head painting: a same-eventId feed does NOT displace it — it queues.
  h.feed(v, D("fire three"));
  assert.equal(h.currentLine(v), "fire two", "the head never moves mid-dwell");
  assert.equal(h.depth(v), 1, "the same-eventId feed queued fresh behind the head (coalesce scope: NOT-YET-STARTED only)");

  // Order-keeping coalesce: feed a, feed b, feed a-again -> [a', b] order.
  h.feed(v, D("alpha", "clear"));
  h.feed(v, D("beta", "start"));
  h.feed(v, D("alpha prime", "clear"));
  assert.equal(h.depth(v), 3, "queue holds [fire three, alpha', beta] — four pending feeds, THREE records: the alpha re-feed replaced in place, never appended a fourth");
  h.step(v, 10, true); // head retires at tick 10
  assert.equal(h.currentLine(v), "fire three");
  h.step(v, 20, true);
  assert.equal(h.currentLine(v), "alpha prime", "the replaced pending text paints in ITS original queue position (mutation: push-on-coalesce reorders here)");
  h.step(v, 30, true);
  assert.equal(h.currentLine(v), "beta");
});

test("hold NEAR law: away FREEZES the dwell (the sheet keeps its text; no timer runs behind the player's back), and RE-APPROACH restarts a FRESH FULL dwell on the current line — a partly-spent dwell never resumes", () => {
  const h = createBanterSignHold();
  const v = "cabinet-B0";
  h.feed(v, D("long line", "fire", 300)); // the shipped BANTER_SIGN_DWELL_TICKS scale
  h.step(v, 0, true);
  for (let t = 1; t <= 150; t++) h.step(v, t, true);
  assert.equal(h.currentLine(v), "long line", "half the dwell spent while near");

  for (let t = 151; t <= 800; t++) h.step(v, t, false);
  assert.equal(h.currentLine(v), "long line", "the visitor walked away: the sheet FREEZES (a 650-tick absence must never retire the line off-screen)");

  h.step(v, 801, true); // re-approach
  for (let t = 802; t <= 1100; t++) h.step(v, t, true);
  assert.equal(h.currentLine(v), "long line", "re-approach RESTARTED a fresh full dwell: 299 near ticks after returning is still inside 300 (mutation: resuming the old startTick reddens here — the old law would have retired at tick 300, i.e. immediately on return)");
  h.step(v, 1101, true);
  assert.equal(h.currentLine(v), null, "and it retires exactly one fresh full dwell after the return (801 + 300)");
});

test("hold isolation: a Cabinet's queue and dwell are its own — feeding and stepping one Cabinet never touches another's sheet, and away-steps for an unvisited Cabinet are inert", () => {
  const h = createBanterSignHold();
  h.feed("cabinet-B0", D("b0 line"));
  h.feed("cabinet-B1", D("b1 line"));
  h.step("cabinet-B0", 0, true);
  assert.equal(h.currentLine("cabinet-B0"), "b0 line");
  assert.equal(h.currentLine("cabinet-B1"), null, "the other Cabinet's line is still waiting for ITS visitor");
  assert.equal(h.depth("cabinet-B1"), 1);
  h.step("cabinet-B0", 10, true);
  assert.equal(h.currentLine("cabinet-B0"), null, "B0's dwell elapsed");
  assert.equal(h.depth("cabinet-B1"), 1, "unchanged");
  assert.equal(h.takePaintStart("cabinet-B1"), false, "no edge was ever queued for B1");
});
