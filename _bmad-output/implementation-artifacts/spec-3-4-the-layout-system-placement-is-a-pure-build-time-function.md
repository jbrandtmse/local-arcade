---
title: 'The Layout System — placement is a pure build-time function'
type: 'feature'
created: '2026-12-01'
status: 'ready-for-dev'
review_loop_iteration: 0
followup_review_recommended: false
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** The room's game presence is ledger truth since 3.3, but placement is not: `core/room/cabinets.ts:191` still hand-authors the single `cabinetPlacements` record, so AD-10's pure placement function (ledger + Wall Slot config → room) does not exist, Registration has no mechanical "room full"/aisle refusal, and DW-43's per-placement shell repetition has no seam to plant a second placement behind.

**Approach:** Author the layout law once as a pure Core function (`core/room/layout.ts`), run it at build time in a new `tools/gen-placements.mjs` that emits `generated/game-placements.ts` from the ledger winners + slot config, re-export it as `cabinetPlacements`, and gate it: a new `ci/layout-lint.mjs` L0 leg in the append ladder and the build chain refuses (never lint-red), and `buildRoomScene` gains a placements injection so the shell repeats per placement through the seam (DW-43).

## Boundaries & Constraints

**Always:** Placement is a pure function of (ledger rows in seq order + `core/room` slot config): replay each row — `registered` takes the first unfilled-or-reclaimed slot in ascending authored `index` (back→front, alternating L/R; the authored indices encode skip-when-exhausted), `refurbished` keeps its id's slot, `removed` returns the slot to the pool; a slot returned by `removed` is indistinguishable from an unfilled one; machines never move (each row claims a slot at its own history moment — later rows and removals never rearrange earlier placements). A placement passes the aisle lint iff ≥ AISLE_MIN_CLEARANCE (1.20m, named constant) of free floor lies between its body front plane (slot-footprint envelope) and the nearest blocking solid along its facing (walls, pillars, other placed cabinets' footprints); a row with no lint-passing remaining slot refuses deterministically, an exhausted wall-slot pool yields the "room full" refusal — the room never enters lint-red. `presentationOnly` pinball Manifests (`cabinetType: "pinball"`) bind in registration order to pre-declared Pinball Corner Zone slots authored in `core/room`, exempt from Wall Slot fill, still deterministic; Zone rects themselves are never placed (AD-25). Emission is byte-stable (fixed template, no timestamps), carries the slot-config revision id alongside, and the shipped moon-patrol placement stays value-identical to the deleted authored record — the drift gate plus the existing census pins are the witness. Every new tool/script follows the `--root`/usage-exit-2/citation/anti-vacuous-green conventions; every pinning test gets a `mutation:` line in the same pass (Rule 19).

**Never:** no runtime rearrangement or relocation path (FR-16); no changes to the wallSlots array or WALL_SLOT_REVISION; no pinball game ships in v1 (the binding path is pinned by fixture Manifests only); no Instruction Card, sit-down shell, refurbish/remove append flows (3.5/3.6/3.8); no edits to `core/` beyond this story's layout home + the placement-seam injection (zero-Core-for-games law stays — the new generated file imports no game code); no CI workflow logic (the drift step only invokes the second generator); no LLM calls (AD-18); the ledger changes only through `tools/ledger-append.mjs`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| shipped room reproducible | real repo ledger (moon-patrol rev1) + wallslots-r1 | `node tools/gen-placements.mjs` emits one placement: slotId B0, volumeId `cabinet-B0`, title "MOON PATROL" (manifest title uppercased), hue GLOW_CYAN, marqueeHue GLOW_MARQUEE, gameId moon-patrol, busy true (manifest busy 0.5 > 0), cabinetType stand-up — value-identical to the deleted authored record; provenance names WALL_SLOT_REVISION + winner manifestRefs | — |
| double-emit determinism | generator run twice into the same out path | byte-identical output both runs; `layoutRoom` called twice deep-equals (CAP-10, FR-10) | — |
| fill order over 20 slots | fixture ledger: 9 registered rows | slots B0..B6, then L0, R0, … in ascending authored index (alternation; L6 lands last as the right run exhausts first — skip-when-exhausted is the authored order) | — |
| reclaimed slot indistinguishable | reg A, reg B, removed B, reg D | D takes B's slot (first unfilled-or-reclaimed); A unmoved | — |
| machines never move | reg A,B,C then removed B, reg D | A and C keep their original slots (no compaction); replaying the history reproduces identical placements | — |
| room full | 20 wall slots filled, 21st registered row / candidate | deterministic "room full" refusal naming the id; earlier winners still place; the append tool refuses and the ledger stays byte-identical | exit non-zero |
| aisle lint red | fixture slot config whose opposing front clearance is 1.10m (< 1.20m constant) | the offending placement refuses with an aisle-lint citation; the room never emits lint-red placements | exit non-zero |
| pinball zone bind | fixture `presentationOnly` + `cabinetType:"pinball"` Manifest as a registered row | binds to pre-declared Pinball Corner slot P0 (then P1,P2), consumes no Wall Slot, exempt from back→front; exhausted pinball slots → deterministic refusal | exit non-zero on exhaustion |
| candidate check (bootstrap) | `ci/layout-lint.mjs --game <id>` with NO ledger file yet | green: candidate virtual-appended to empty history, verdict names its slot (the 3.3 append bootstrap posture — a missing ledger is legal at check time) | usage exit 2; red ledger → exit 1 |
| shell repeats per placement | `buildRoomScene(THREE, scene, makeCanvas, { placements: [B0rec, B1rec] })` | two full shell groups: profiled contour extrusions (SIDE_PROFILE/INNER_PROFILE/core) ×2, mesh count = `SHELL_PART_MESHES * 2` formula, one cabinetLights handle per placement (DW-43) | — |

</intent-contract>

## Code Map

- `core/room/cabinets.ts` — the authored `cabinetPlacements:191-202` and `CabinetPlacement:163-189`/`ScreenZones:153-161` move out; the module keeps SHELL/profiles/coin-door/phase law and re-exports the type from `layout.ts`; `placementGeometry:224` lookup must also resolve PINBALL zone slots.
- `core/room/slot-config.ts` — `wallSlots:66-90` (20 slots, authored indices encode B0..B6 then L0,R0,…,L6:19), `WALL_SLOT_REVISION:44` — UNCHANGED; gains `PINBALL_SLOTS` (3 pre-declared Pinball Corner slots inside rect x −9.5..−5.0, z −6.25..−3.9, e.g. P0..P2 facing +z at z −5.85, x −8.6/−7.2/−5.8, same 0.70×0.60 footprint law) + own revision const.
- `core/room/zones.ts` — `PINBALL_CORNER.rect:68-73` (authored Zone architecture, never placed); GLOW_VIOLET is the zone identity hue for pinball placements.
- `core/room/scene.ts` — `buildRoomScene:317` takes no placements today; loop at :510 iterates imported `cabinetPlacements`; mesh-count law already multiplies `SHELL_PART_MESHES` (cabinets.ts:148) by placements (scene.test.ts:654-663). DW-43 seam: optional `opts.placements` param.
- `core/room/collision-volumes.ts:170-180` — derives `cabinet-<slotId>` volume entries FROM `cabinetPlacements` (one-source law, unchanged logic — works for any placement list).
- `core/audio/manager.ts:338,443` — `opts.placements ?? cabinetPlacements`: the sibling injection pattern the scene seam extends (Rule 2).
- `tools/gen-registry.mjs` — the generator shape to follow: `validateLedger(cwd)` (returns `{errors, winners}`), winner→Manifest read, pre-emission death, byte-stable template; gen-placements imports `validateLedger` too (one validator) but reads ledger rows itself for seq-order replay (winners alone lose history order).
- `tools/ledger-append.mjs:60-65` — the gate ladder (`steps` array): insert `ci/layout-lint.mjs --root <root> --game <id>` after depcheck, before l1-gate.
- `tools/ledger-validate.mjs` / `ci/manifest-lint.mjs` — conventions to copy: `--root`/usage-2, citations, anti-vacuous-green (`ci/depcheck.mjs:58-63` root guard idiom).
- `generated/game-registry.ts` — the generated-artifact precedent (`import type` from core, value imports only from leaves); game-placements mirrors it, importing no game code (AD-1).
- `package.json` — `build` = `node tools/ledger-validate.mjs && vite build && node ci/sealed-check.mjs`; gains `node ci/layout-lint.mjs` after the validator.
- `.github/workflows/ci.yml` — "Registry drift" step: add `node tools/gen-placements.mjs` before `git diff --exit-code -- generated/` (zero gate logic in YAML stays).
- `ci/ci-config.test.ts:258-263` — build-chain pin regex; `:103` drift-step pin — both re-anchor.
- `core/room/layout.test.ts` siblings — `core/room/room.test.ts:163-172` pins wallSlots 20/indices (stays green; new export is separate).
- `games/moon-patrol/manifest.json` — the mapping source: title "Moon Patrol", busy 0.5, cabinetType stand-up.
- `docs/game-authoring.md` — §7/§8 registration flow gains the layout step ("the Layout System places it; room-full/aisle are L0 refusals"); §7's "the room places your cabinet" line stops overclaiming (the 3.3 CR note).

## Tasks & Acceptance

**Execution:**
- `core/room/layout.ts` — NEW: owns `CabinetPlacement`/`ScreenZones` record types (moved from cabinets.ts); `AISLE_MIN_CLEARANCE = 1.2` named law constant; `layoutRoom(rows, manifestsById, opts?: { wallSlots?, pinballSlots? })` — seq-order replay (registered fills first-free ascending-index slot, refurbished keeps slot, removed frees), zone bind for pinball winners, aisle lint against slot-footprint envelopes vs walls/pillars/placed cabinets, returns `{ placements, refusals }` deterministically. Pure: no fs, no Date/performance (it is Core, but keep it a leaf over slot-config + tokens for the tool's import).
- `core/room/slot-config.ts` — add `PINBALL_SLOTS` + `PINBALL_SLOT_REVISION` (pre-declared, unactivated in v1).
- `core/room/cabinets.ts` — delete the authored array + record types (re-export from layout.ts); `export const cabinetPlacements = gamePlacements` from the generated module; `placementGeometry` resolves wall slots then PINBALL_SLOTS.
- `tools/gen-placements.mjs` — NEW (usage exit 2, citations, anti-vacuous-green): validateLedger → ledger rows seq-ordered + winner Manifests → layoutRoom → any refusal = die pre-emission with citations → emit `generated/game-placements.ts` byte-stable, header + `PLACEMENT_SLOT_REVISION` export + winner manifestRef provenance.
- `generated/game-placements.ts` — NEW, produced by RUNNING the tool (never hand-written); moon-patrol → B0 record value-identical to the deleted authored record.
- `ci/layout-lint.mjs` — NEW L0 leg (`--root [--game]`): replays the shipped history red-free (the room never lint-red); `--game` virtual-appends the candidate and verdicts ("places at X" / "room full" / "aisle lint" refusal, exit 1; missing ledger legal at check time — bootstrap posture).
- `tools/ledger-append.mjs` — ladder gains the layout-lint leg (Registration refuses mechanically, FR-17).
- `package.json` + `.github/workflows/ci.yml` — build chain: `ledger-validate && layout-lint && vite build && sealed-check`; drift step runs both generators.
- `core/room/scene.ts` — `buildRoomScene` gains `opts?: { placements?: readonly CabinetPlacement[] }` (sibling: Audio Manager's `opts.placements`), loop and per-placement handles read the resolved list; default path unchanged.
- `core/room/layout.test.ts` — NEW: one leg per matrix row (fixture ledgers as plain row arrays, fixture slot configs for room-full/aisle-red, fixture pinball Manifest) + the never-move replay property; unit-test every matrix edge case here and in the named sibling suites below.
- `tools/gen-placements.test.ts` — NEW: real-repo emission value-pin, double-emit byte-identity, removed winner omits, refusal dies pre-emission (fixture roots like gen-registry's).
- `ci/ledger-append.test.ts` — new refusal leg: full fixture room refuses the append, ledger untouched; ladder-step witness legs re-count with the new step.
- `ci/ci-config.test.ts` — build-chain regex + drift-step pin (both generators) re-anchored.
- `core/room/scene.test.ts` (or scene-qa sibling) — DW-43 leg: two injected placements → 2 groups, `SHELL_PART_MESHES * 2` mesh count, 3 profiled contour extrusions per placement, 2 lights handles.
- `core/room/cabinets.test.ts` — census leg re-anchored to the generated source ("generated census, same value").
- `docs/game-authoring.md` — layout step in the registration flow; placement refusal vocabulary (room full / aisle lint) named.

**Acceptance Criteria:**
- Given the real ledger + wallslots-r1, when `node tools/gen-placements.mjs` runs twice, then both bytes identical, the emitted record value-identical to the deleted authored moon-patrol record, and the emitted provenance carries `WALL_SLOT_REVISION` + the winner manifestRef (FR-10, AD-10, CAP-10).
- Given fixture histories, then fill lands back→front alternating L/R in authored index order, a `removed` slot is refilled before the unfilled frontier, existing placements never move across history edits, and alternation skips an exhausted side (room-layout §Growth grammar).
- Given a full 20-slot room, then the 21st registration refuses deterministically ("room full"); given a fixture config with 1.10m opposing clearance, then the aisle-lint refusal cites the id; the append tool's new layout-lint leg turns either into a refused append with a byte-identical ledger (Registration refuses a red gate, AD-8/FR-17).
- Given a fixture `presentationOnly` pinball Manifest, then it binds P0 in the Pinball Corner zone, consumes no Wall Slot, and reproduces identically; the shipped v1 room contains zero pinball placements (AD-10/AD-25 used at Epic 4).
- Given `buildRoomScene` with two injected placements (DW-43), then the cabinet shell — SIDE_PROFILE/INNER_PROFILE contour extrusions and every assembly — repeats per placement at the `SHELL_PART_MESHES × placements` formula, pinned through the placement seam.
- Given the shipped room through the cutover, then every existing placement-dependent pin (collision entries, audio census, scene counts, main-boot) stays green unchanged; adding games never touches Core source (AD-1, FR-8).
- Every pinning test gets a `mutation:` line in the same pass (Rule 19).

## Spec Change Log

- lead (spec gate 2026-12-01): Code Map path corrected `ci/ledger-validate.mjs` → `tools/ledger-validate.mjs` (the 3.3 validator's real home; the cited conventions are unchanged).


## Review Triage Log

## Design Notes

Governing ADs: AD-10 (placement pure of ledger+config, build-time, fill law, Zones never placed), AD-9 (history order = ledger seq, replay not git order), AD-11 (build generates placements alongside the registry), AD-8 (L0 refusal layer; Registration refuses), AD-12 (cabinetType/presentationOnly/busy read from the winner Manifest), AD-25 (Pinball Corner slots are authored `core/room` architecture; zone rects untouched), AD-1 (the generated placements file imports no game code — records carry gameId only), AD-18 (deterministic zero-LLM tooling), AD-20 (the drift step extension rides the existing cadence; no YAML gate logic).

Ledger inbox (Rule 17): `DW-43` — ADDRESSED: the AC5 DW-43 bullet + `buildRoomScene` placements-injection task + scene test leg pin per-placement contour repetition through the seam (its routed note: "pin contour repetition at that story").

Integration ACs (Rule 1/2): introduces `layoutRoom`, `generated/game-placements.ts`, `ci/layout-lint.mjs`, `PINBALL_SLOTS`. In-story consumers: `tools/ledger-append.mjs` runs layout-lint and refuses on red (observable: ledger byte-identical); `core/room/cabinets.ts` re-exports the generated placements so `collision-volumes.ts` derives a blocking entry per placement (observable: planted second fixture winner → `cabinet-<slot>` volume appears); `core/room/scene.ts` renders one shell group per placement (DW-43 pin). Consumed-by: 3.6 (equips shell by the record's `cabinetType`), 3.7 (L2 aisle-nav lint is the browser sibling of `AISLE_MIN_CLEARANCE`; audit runs against all placed Cabinets), 3.8 (removed/refurbished rows flow through the same replay — reclaimed-slot law already pinned here), 3.9 (Game #2 lands adjacent via this function — SM-2), 3.14 (liveness wake-set keys on placements). Consumes: `arcade-ledger.json` + `validateLedger` (3.3), `slot-config` (1.3), winner Manifests (3.1/3.3), the append ladder (3.3) — exercised real, never mocked.

Extend, don't copy: `gen-placements.mjs` follows gen-registry's generator discipline and imports its `validateLedger` (one validator); the scene seam copies the Audio Manager's `opts.placements ?? cabinetPlacements` pattern (manager.ts:443); `layoutRoom` has no existing sibling — the placement law has no prior home (cabinets.ts:5 names AD-10's fill function "Epic 3's").

Decided in-stage:
- Aisle-lint reading: ≥1.20m free floor in FRONT of each cabinet (front plane → nearest blocking solid along the facing: walls, pillars, placed cabinets' footprints). Along-wall gaps between adjacent filled slots (1.40 pitch − 0.70 footprint = 0.70m) are NOT aisles — the 1.3-authored config pre-dates and the fill law (room-layout §Growth grammar, UJ-3 "adjacent to the newest") mandates adjacent placement; the only reading that keeps both laws true. The 3.7 L2 aisle-nav lint walks the real aisles in the browser tier.
- Replay, not winner-order: `layoutRoom` consumes ledger ROWS in seq order (registered claims a slot at its moment; refurbished keeps; removed frees) — this is what makes "never move" and "reclaimed indistinguishable" fall out structurally instead of needing a stored position table; validateLedger stays the single validator, the rows are re-read only for history order.
- Manifest→record mapping: `title = manifest.title.toUpperCase()` (the marquee lettering law; moon-patrol's authored "MOON PATROL" reproduces byte-value), `busy = manifest.busy > 0` (manifest busy is the scheduler's 0..1 desire, the record's flag is boolean), `hue = GLOW_CYAN` wall / `GLOW_VIOLET` pinball (zone identity law), `marqueeHue = GLOW_MARQUEE`, new additive record field `cabinetType` (3.6's shell-selection input; additive — no test deep-equals whole records).
- Pinball slots: 3 authored slots P0..P2 (facing +z at z −5.85, x −8.6/−7.2/−5.8, 0.70×0.60 footprint law, inside the PINBALL_CORNER rect and clear of B0) with their own revision const — "pre-declared but unactivated in v1" per the spine's AD-12 note; binding = registration order over authored slot order.
- Aisle envelope = slot footprint (0.70×0.60, the authored contract) rather than SHELL body, keeping `layout.ts` a dependency-free leaf over `slot-config` — conservative (footprint ⊇ body).
- Layout refusal joins the append ladder AFTER depcheck (cheap L0 before the ~35s L1 leg) and the build chain right after ledger-validate; layout-lint treats a missing ledger as empty history at check time (the 3.3 bootstrap precedent) so the first game still passes.
- `cabinetPlacements` keeps its name and shape as the re-export of the generated array — consumers (audio, collision, patrons, boot suites) untouched; the drift gate covers `generated/` wholesale so the CI step just adds the second generator.

## Verification

**Commands:**
- `npm run typecheck` -- (loop) exit 0
- `node ci/depcheck.mjs` -- (loop) exit 0: layout.ts/scene.ts/cabinets.ts import nothing banned; the generated placements file imports no game code
- `node ci/lint-bans.mjs` -- (loop) exit 0
- `node ci/manifest-lint.mjs` -- (loop) exit 0
- `node tools/ledger-validate.mjs` -- (loop) exit 0
- `node ci/layout-lint.mjs` -- (loop) exit 0: the shipped room replays lint-green
- `node tools/gen-registry.mjs && node tools/gen-placements.mjs && git diff --exit-code -- generated/` -- (loop) both generated artifacts byte-stable across the cutover
- `node --test "core/room/layout.test.ts" "core/room/cabinets.test.ts" "core/room/scene.test.ts" "core/room/scene-qa.test.ts" "tools/gen-placements.test.ts" "tools/ledger-append.test.ts" "ci/ci-config.test.ts"` -- (loop) new + re-anchored suites pass
- `node --test "core/room/room.test.ts" "core/audio/manager.test.ts" "core/containment.test.ts"` -- (loop) shared-surface witnesses green unchanged (volume-per-placement law lives in cabinets.test.ts:102)
- `npm test` -- (once) full suite green (~3–4 min measured at 3.3)
- `npm run build` -- (once) chain green: ledger-validate → layout-lint → vite → sealed-check

Shared surfaces: `CabinetPlacement` record shape (additive `cabinetType` field; consumers import the type through cabinets.ts — unchanged names); `cabinetPlacements` source authored → generated (contents value-identical: census stays exactly 1 at B0 — the audio reopen-probe leg at manager.test.ts:821, scene count formulas, collision entries all ride `cabinetPlacements.length` and stay green); `placementGeometry` lookup (now resolves pinball zone slots too); `package.json` build chain shape + ci.yml drift step (ci-config pins); `tools/ledger-append.mjs` ladder length (append-suite step-witness legs re-count); `generated/` now two artifacts (drift law); `core/room/slot-config.ts` gains a separate export (wallSlots 20-slot pins untouched). Every test added or changed passes on a fresh environment, in either order.

## Auto Run Result

Status: ready-for-dev
Blocking condition: none
