// Story 3.4 (AD-10/AD-11): the Layout System — placement is a PURE build-time
// function of (arcade-ledger.json rows in seq order + the authored slot
// config in slot-config.ts). Nothing rearranges placements at runtime (FR-16);
// tools/gen-placements.mjs runs layoutRoom() at build and freezes the answer
// into generated/game-placements.ts, and ci/layout-lint.mjs runs the same
// function as the L0 refusal leg.
//
// Laws owned here:
// - Fill law (AD-10): a `registered` machine claims the first unfilled-or-
//   reclaimed Wall Slot in ascending authored `index`; `refurbished` keeps the
//   slot its id already holds (machines never move); `removed` returns its
//   slot to the pool, and a reclaimed slot is indistinguishable from an
//   unfilled one (no marker, no reordering). Skip-when-exhausted is encoded
//   in the authored indices (the right run stops at R5), so a straight
//   ascending scan implements the whole fill order.
// - Pinball Corner zone (AD-25/AD-12): a `cabinetType: "pinball"` Manifest
//   binds to the pre-declared PINBALL_SLOTS in registration order and is
//   EXEMPT from the Wall Slot fill scan. The zone RECT (zones.ts) is never
//   placed (AD-25) — only its slots are, and only when a pinball Manifest
//   exists (v1 ships zero).
// - Aisle law (FR-17): a placement must have AISLE_MIN_CLEARANCE metres of
//   free floor between its body front plane (the slot FOOTPRINT envelope —
//   the 0.70 x 0.60 authored contract, not the shell body) and the nearest
//   blocking solid along its facing: the room walls, the pillars, and the
//   footprint envelopes of other PLACED cabinets. Only solids ALONG the
//   facing count — an obstacle wholly behind the envelope never blocks the
//   front corridor. Symmetrically, an arrival may not land inside a standing
//   cabinet's front corridor: standing machines never move, so the arrival
//   refuses — the law holds over the FINAL placement set, every front plane,
//   not just each plane at its own claim moment. Along-wall gaps between
//   adjacent filled slots (the authored 0.70 m between neighbours) are NOT
//   aisles and never count as clearance.
// - Refusal law (FR-17/AD-10): the room NEVER enters lint-red. A row whose
//   claim would land lint-red claims nothing: the refusal is RETURNED, never
//   thrown, with a deterministic reason — "room-full" when the pool is
//   exhausted, "aisle-lint" when free slots exist but none pass the law,
//   "pinball-full" when the corner slots are exhausted.
//
// Purity (AD-18): no fs, no Date/performance, no iteration over anything
// unordered — same inputs (rows array + Manifest views + slot config) always
// emit the same placements in the same order. This module is a LEAF over
// slot-config + tokens so build tools (.mjs) can import it directly (the
// l1-gate precedent): it must never import cabinets.ts or collision-volumes
// (cabinets.ts re-exports this module's record types — an import back would
// cycle through the generated file this feeds). The aisle obstacles it needs
// (room interior half-extents, pillar footprints) are MIRRORED data pinned
// byte-equal to collision-volumes.ts by core/room/layout.test.ts — the same
// mirror-and-cross-pin idiom as gen-registry's REACTIONS table.

import { GLOW_CYAN, GLOW_MARQUEE, GLOW_SITDOWN, GLOW_VIOLET } from "./tokens.ts";
import { PINBALL_SLOTS, wallSlots, type PinballSlot, type WallSlot } from "./slot-config.ts";

/** The screen-zone labels a placement draws (moved out of cabinets.ts with
 * the record type; the shell renders attract/next/score zones from these). */
export interface ScreenZones {
  attract: string;
  next: string;
  score: readonly string[];
}

/** One cabinet standing in the room (record type moved out of cabinets.ts).
 * `cabinetType` is the additive Epic-4 seam (input to 3.6's shell selection)
 * — optional in the type so existing consumer literals stay legal, always
 * PRESENT on every layoutRoom() record (it comes from the Manifest). */
export interface CabinetPlacement {
  volumeId: string;
  slotId: string;
  title: string;
  screenZones: ScreenZones;
  hue: number;
  marqueeHue: number;
  gameId?: string;
  busy?: boolean;
  cabinetType?: string;
}

/** Aisle law constant (FR-17): metres of free floor a placement's front
 * plane must see along its facing. Named so the law is citable and tunable
 * in one place — never a bare 1.2 sprinkled through the lint. */
export const AISLE_MIN_CLEARANCE = 1.2;

// --- Mirrored obstacle data (see header: pinned against collision-volumes) --

/** The interior floor rectangle (collision-volumes.ts INTERIOR 19.0 x 12.5
 * centred at origin: half-extents 9.5 x 6.25). layout.test.ts pins these
 * numbers equal to collision-volumes' INTERIOR law. */
export const AISLE_ROOM = { minX: -9.5, maxX: 9.5, minZ: -6.25, maxZ: 6.25 } as const;

/** Solid obstacles inside the room the aisle law must see (the pillar
 * AABBs from collision-volumes.ts, x/z faces only; layout.test.ts pins them
 * byte-equal). Cabinets enter this list dynamically as they are placed. */
export const AISLE_OBSTACLES: readonly { id: string; minX: number; maxX: number; minZ: number; maxZ: number }[] = [
  { id: "pillar-1", minX: -3.75, maxX: -3.25, minZ: 1.85, maxZ: 2.35 },
  { id: "pillar-2", minX: 3.25, maxX: 3.75, minZ: 1.85, maxZ: 2.35 },
];

// --- Inputs ----------------------------------------------------------------

/** The ledger view layoutRoom replays: only seq order and op matter — the
 * generator passes the validated rows (validateLedger stays the one
 * validator; layoutRoom re-reads rows ONLY for history order, it never
 * re-validates them). */
export interface LayoutLedgerRow {
  gameId: string;
  op: "registered" | "refurbished" | "removed";
}

/** The Manifest fields placement consumes (AD-12 subset). The generator
 * feeds the live winner Manifests it already read for the manifestRef law. */
export interface LayoutManifestView {
  title: string;
  busy: number;
  cabinetType: string;
}

/** Deterministic refusal vocabulary (FR-17): the row never lands, and the
 * tool exits non-zero with this citation. */
export type RefusalReason = "room-full" | "aisle-lint" | "pinball-full";

export interface LayoutRefusal {
  gameId: string;
  reason: RefusalReason;
  detail: string;
}

/** What each replayed row did AT ITS OWN MOMENT — the row-by-row provenance
 * witness (tools/gen-placements.mjs) reads this instead of re-deriving the
 * scan or guessing from the end state (Rule 2: one law, never two).
 * "placed" = claimed a slot (slotId names it); "kept" = the id already stood
 * (refurbished / re-registered — claims nothing); "released" = a `removed`
 * row whose id held slotId; "noop" = a `removed` row for an id not standing
 * (nothing to return); "refused" = the row landed in `refusals`. */
export type RowOutcome = "placed" | "kept" | "released" | "noop" | "refused";
export interface RowRecord {
  outcome: RowOutcome;
  /** The slot involved at the row's moment (placed/released rows only). */
  slotId?: string;
}

export interface LayoutResult {
  /** Placements in CLAIM order (the order their rows filled) — never sorted
   * afterwards, never rearranged (FR-16: the replay IS the layout). */
  placements: CabinetPlacement[];
  refusals: LayoutRefusal[];
  /** Aligned by index with the input rows — the replay's per-row history. */
  rowOutcomes: RowRecord[];
}

// --- Geometry helpers -------------------------------------------------------

interface Aabb {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Anything slot-shaped: the law runs identically over Wall Slots and
 * Pinball Slots (same 0.70 x 0.60 footprint contract). */
type AnySlot = Pick<WallSlot, "id" | "center" | "facing" | "footprint">;

/** The footprint envelope (2D AABB) a cabinet standing in this slot covers —
 * the contract footprint, NOT the 0.6 x 0.6 shell body (the aisle law reads
 * the authored envelope so the lint is config-checkable without geometry). */
function envelope(s: AnySlot): Aabb {
  const alongX = Math.abs(s.facing.x) === 1;
  const halfAlong = s.footprint.alongWall / 2;
  const halfDepth = s.footprint.depth / 2;
  const hx = alongX ? halfDepth : halfAlong;
  const hz = alongX ? halfAlong : halfDepth;
  return {
    minX: s.center.x - hx,
    maxX: s.center.x + hx,
    minZ: s.center.z - hz,
    maxZ: s.center.z + hz,
  };
}

/** Metres of free floor from the slot's front plane along its facing to the
 * nearest blocking solid (room walls, mirrored obstacles, placed-cabinet
 * envelopes). Infinity is impossible: the facing wall always bounds it. */
function aisleClearance(s: AnySlot, placed: readonly AnySlot[]): number {
  const env = envelope(s);
  const facingX = Math.abs(s.facing.x) === 1;
  let best = Number.POSITIVE_INFINITY;
  const consider = (o: Aabb) => {
    if (facingX) {
      // corridor along x: obstacle must overlap the envelope's z-band
      if (!(o.minZ < env.maxZ && env.minZ < o.maxZ)) return;
      // wholly behind the back plane — not along the facing; counting it
      // would drive the clearance negative and refuse a clear corridor
      if (s.facing.x > 0 ? o.maxX <= env.minX : o.minX >= env.maxX) return;
      const dist = s.facing.x > 0 ? o.minX - env.maxX : env.minX - o.maxX;
      if (dist < best) best = dist;
    } else {
      if (!(o.minX < env.maxX && env.minX < o.maxX)) return;
      if (s.facing.z > 0 ? o.maxZ <= env.minZ : o.minZ >= env.maxZ) return;
      const dist = s.facing.z > 0 ? o.minZ - env.maxZ : env.minZ - o.maxZ;
      if (dist < best) best = dist;
    }
  };
  // Only the wall the cabinet FACES bounds its corridor — the side walls run
  // parallel to the facing ray and can never block it, and the back wall is
  // behind the front plane by construction.
  if (facingX) {
    consider(s.facing.x > 0 ? { minX: AISLE_ROOM.maxX, maxX: Number.POSITIVE_INFINITY, minZ: -Infinity, maxZ: Infinity } : { minX: -Infinity, maxX: AISLE_ROOM.minX, minZ: -Infinity, maxZ: Infinity });
  } else {
    consider(s.facing.z > 0 ? { minX: -Infinity, maxX: Infinity, minZ: AISLE_ROOM.maxZ, maxZ: Infinity } : { minX: -Infinity, maxX: Infinity, minZ: -Infinity, maxZ: AISLE_ROOM.minZ });
  }
  for (const o of AISLE_OBSTACLES) consider(o);
  for (const p of placed) consider(envelope(p));
  return best;
}

/** The symmetric half of the aisle law: an arriving footprint must not land
 * inside a STANDING cabinet's front corridor. Standing machines never move
 * (FR-16), so an arrival that would clip an earlier plane is what refuses —
 * this is what keeps "the room never enters lint-red" true over the FINAL
 * placement set, every front plane, not only each plane at its own claim
 * moment. A standing set that already satisfies the law only ever shrinks
 * under a new arrival, so checking each arrival once is inductive. */
function arrivalBlocksStanding(s: AnySlot, standing: readonly AnySlot[]): boolean {
  const se = envelope(s);
  for (const t of standing) {
    const te = envelope(t);
    if (Math.abs(t.facing.x) === 1) {
      if (!(se.minZ < te.maxZ && te.minZ < se.maxZ)) continue;
      const dist = t.facing.x > 0 ? se.minX - te.maxX : te.minX - se.maxX;
      if (dist >= 0 && dist < AISLE_MIN_CLEARANCE) return true;
    } else {
      if (!(se.minX < te.maxX && te.minX < se.maxX)) continue;
      const dist = t.facing.z > 0 ? se.minZ - te.maxZ : te.minZ - se.maxZ;
      if (dist >= 0 && dist < AISLE_MIN_CLEARANCE) return true;
    }
  }
  return false;
}

// --- The law ---------------------------------------------------------------

function makeRecord(gameId: string, slotId: string, manifest: LayoutManifestView): CabinetPlacement {
  const title = manifest.title.toUpperCase();
  return {
    volumeId: `cabinet-${slotId}`,
    slotId,
    title,
    // Authored minimum signal law (cabinets.ts shell screens): attract zone
    // carries the title, the next zone is the literal "NEXT", score zones
    // render from the storage service at play time — none at rest.
    screenZones: { attract: title, next: "NEXT", score: [] },
    // Treatment law (Story 3.6, DW-85 — the explicit branch DW-85 demanded):
    // every Manifest cabinetType names its own hue from tokens.ts — pinball
    // keeps the violet corner glow (AD-25), sit-down claims the sit-down
    // glow token, stand-up stays cyan exactly as Story 3.4 shipped it. The
    // two-way ternary this replaces let a sit-down Manifest fall through to
    // the cyan stand-up treatment.
    hue: treatmentHue(manifest.cabinetType),
    marqueeHue: GLOW_MARQUEE,
    gameId,
    busy: manifest.busy > 0,
    cabinetType: manifest.cabinetType,
  };
}

/** The per-cabinetType treatment hue, named once (the vocabulary mirrors
 * the Manifest schema enum, ci/manifest-schema.json): pinball -> violet,
 * sit-down -> the sit-down glow, stand-up -> cyan. An unlisted type keeps
 * the stand-up cyan (a Manifest outside the enum dies at manifest-lint long
 * before this runs — and the render tier throws loudly, scene.ts). */
function treatmentHue(cabinetType: string): number {
  if (cabinetType === "pinball") return GLOW_VIOLET;
  if (cabinetType === "sit-down") return GLOW_SITDOWN;
  return GLOW_CYAN;
}

/**
 * Replay the ledger history against the slot config (AD-10). Deterministic,
 * pure, never throws: every ledger row either claims a lint-passing slot or
 * lands in `refusals` (FR-17 — the room never enters lint-red).
 *
 * @param rows ledger rows in seq order (the caller validated them; this
 *   function only replays order + op).
 * @param manifestsById the live Manifest views per id.
 * @param opts slot-config override seam for tests/fixtures (the real config
 *   is the default; production callers pass nothing).
 */
export function layoutRoom(
  rows: readonly LayoutLedgerRow[],
  manifestsById: ReadonlyMap<string, LayoutManifestView>,
  opts: { wallSlots?: readonly WallSlot[]; pinballSlots?: readonly PinballSlot[] } = {},
): LayoutResult {
  // Ascending authored index = the whole fill order (skip-when-exhausted is
  // encoded in the indices). Sorted defensively so a caller handing an
  // unordered array still gets the authored scan — determinism first.
  const wallPool = [...(opts.wallSlots ?? wallSlots)].sort((a, b) => a.index - b.index);
  const pinPool = [...(opts.pinballSlots ?? PINBALL_SLOTS)].sort((a, b) => a.index - b.index);

  const slotById = new Map<string, AnySlot>();
  for (const s of [...wallPool, ...pinPool]) slotById.set(s.id, s);
  const ownerBySlot = new Map<string, string>(); // slotId -> gameId
  const slotByGame = new Map<string, string>(); // gameId -> slotId (held slot)
  const recordByGame = new Map<string, number>(); // gameId -> index into placements

  const placements: CabinetPlacement[] = [];
  const refusals: LayoutRefusal[] = [];
  const rowOutcomes: RowRecord[] = [];

  /** The slots currently occupied, as slot views, for the aisle law. */
  const occupiedSlots = (): AnySlot[] => {
    const out: AnySlot[] = [];
    for (const slotId of ownerBySlot.keys()) {
      const s = slotById.get(slotId);
      if (s !== undefined) out.push(s);
    }
    return out;
  };

  for (const row of rows) {
    if (row.op === "removed") {
      // The slot returns to the pool with no marker — reclaimed reads
      // identical to unfilled (AD-10 fill law).
      const held = slotByGame.get(row.gameId);
      if (held !== undefined) {
        rowOutcomes.push({ outcome: "released", slotId: held });
        ownerBySlot.delete(held);
        slotByGame.delete(row.gameId);
        // The machine leaves the room: its record drops from the result —
        // the final list is who stands at the end of the replay (a removed
        // winner NEVER appears in the generated census).
        const at = recordByGame.get(row.gameId);
        if (at !== undefined) {
          placements.splice(at, 1);
          recordByGame.delete(row.gameId);
          for (const [id, idx] of recordByGame) recordByGame.set(id, idx > at ? idx - 1 : idx);
        }
      } else {
        // A removal of an id that never held a slot changes nothing — the
        // row is accounted as a no-op, never a false "slot returned" claim.
        rowOutcomes.push({ outcome: "noop" });
      }
      continue;
    }
    // registered | refurbished: both make the id's machine active. A
    // machine already standing keeps its slot — refurbished NEVER moves it,
    // and a re-registered id already on the floor is the same machine.
    if (slotByGame.has(row.gameId)) {
      rowOutcomes.push({ outcome: "kept" });
      continue;
    }
    const manifest = manifestsById.get(row.gameId);
    if (manifest === undefined) {
      // Unreachable through the generator (validateLedger cites a live
      // winner with no Manifest before layoutRoom runs); kept as a pure
      // refusal rather than a throw so layoutRoom itself never explodes.
      rowOutcomes.push({ outcome: "refused" });
      refusals.push({
        gameId: row.gameId,
        reason: "room-full",
        detail: "no live Manifest view for the id — nothing to place (validateLedger should have cited this row)",
      });
      continue;
    }
    const pinball = manifest.cabinetType === "pinball";
    const pool = pinball ? pinPool : wallPool;
    const standing = occupiedSlots();
    let chosen: AnySlot | undefined;
    let firstFree: AnySlot | undefined;
    for (const s of pool) {
      if (ownerBySlot.has(s.id)) continue;
      if (firstFree === undefined) firstFree = s;
      if (aisleClearance(s, standing) >= AISLE_MIN_CLEARANCE && !arrivalBlocksStanding(s, standing)) {
        chosen = s;
        break;
      }
    }
    if (chosen === undefined) {
      rowOutcomes.push({ outcome: "refused" });
      if (firstFree === undefined) {
        refusals.push({
          gameId: row.gameId,
          reason: pinball ? "pinball-full" : "room-full",
          detail: pinball
            ? `every Pinball Corner slot is claimed — ${pool.length} slot(s), none free (AD-25)`
            : `all ${pool.length} Wall Slots claimed — the room is full (AD-10 fill law)`,
        });
      } else {
        // The count is the CLAIMING pool's free slots — ownerBySlot spans
        // both pools, so pool.length - ownerBySlot.size would undercount a
        // wall refusal once the corner is claimed (or go negative).
        const free = pool.filter((s) => !ownerBySlot.has(s.id)).length;
        refusals.push({
          gameId: row.gameId,
          reason: "aisle-lint",
          detail: `${free} slot(s) free but NONE passes the ${AISLE_MIN_CLEARANCE} m aisle law — the row claims nothing (FR-17)`,
        });
      }
      continue;
    }
    ownerBySlot.set(chosen.id, row.gameId);
    slotByGame.set(row.gameId, chosen.id);
    recordByGame.set(row.gameId, placements.length);
    placements.push(makeRecord(row.gameId, chosen.id, manifest));
    rowOutcomes.push({ outcome: "placed", slotId: chosen.id });
  }

  return { placements, refusals, rowOutcomes };
}
