---
id: SPEC-galaga
companions:
  - research.md
  - ../../../docs/game-authoring.md
  - ../../planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md
---

# SPEC — Galaga (the second Game)

## Why

The pipeline has never admitted a second Game: moon-patrol rode pre-committed
bootstrap paths, and SM-2 (spec → registered Cabinet with zero Core edits
during admission and zero hand-placement) has never been witnessed with a
real game body. The accepted pool names Galaga (1981, stand-up, "ex-shrine
anchor; eyes-closed-recognizable attract theme" — `cabinet-inventory.md`
:15) as the proof case: second in the room, adjacent to the newest filled
Wall Slot, generated entirely through the shared generators and one ledger
row.

## Capabilities

- **CAP-1 — playable Galaga sim half.** Intent: a headless `sim/` plays
  Galaga-shaped waves — breathing formation, timed dive attacks as threat
  motion, lives, score by enemy type × state — so a seeded `autoplay(seed)`
  drives the game to the canonical end events on its own. Success: the L1
  headless gate greens for `galaga` inside its recorded tick budget,
  twin-deterministic, with `gameEnded` (lives out) and `roundBreak` (wave
  clear) both reachable.
- **CAP-2 — presentation half bound to sim state.** Intent: a
  `presentation/` adapter paints the Cabinet screen only from the sim
  snapshot handed over at kernel tick time, and carries the score table via
  the storage service. Success: both plugin halves pass the L0 banned-API
  and import-direction gates; the adapter shows no self-drive and no
  wall-clock read.
- **CAP-3 — authored data assets.** Intent: `assets/attract-sound.json`
  (a recipe inside the bounds of `docs/game-authoring.md` §7),
  `assets/impulse-mapping.json`, `assets/rules.txt` (inside the Instruction
  Card budget the same doc sets), and `assets/dialogue.json` — an authored
  fixed banter-tree keyed on event/canonical types, authored as Story
  3.17's precondition and consumed by nothing this cycle. Success: the
  registry and card generators embed/compose these without refusal; the
  Instruction Card credits the authoring model.
- **CAP-4 — a Manifest authored by the metadata skill only.** Intent:
  `cabinetType: stand-up`, a seed, busy > 0, the control vocabulary of
  `axes: [move]` + `buttons: [start, fire]`, `scoreHigherIsBetter`, an
  attribution naming the authoring model, and a stamped `buildRef`.
  Success: the L0 Manifest schema gate greens on
  `games/galaga/manifest.json`.
- **CAP-5 — admission through the gate ladder, never by hand.** Intent:
  galaga runs the full pre-Registration ladder green and then the one
  ledger writer appends its row; placement arrives from the layout
  function's fill law, never hand-edited. Success:
  `node tools/ledger-append.mjs --game galaga` lands a row with every leg
  green, and the generated censuses (registry, placements, cards) show a
  placed, busy Cabinet at the next Wall Slot with its Instruction Card.

## Constraints

- Control slots are ONLY slots already bound in `core/input/seat-keys.ts`
  (axis `move`; buttons `start`, `fire`) — admission touches zero Core
  source; if the design ever needs a new slot, it STOPS with Clarification
  Needed rather than editing Core.
- The sim half obeys `docs/game-authoring.md` verbatim: named hooks,
  seeded rng + injected math only, no banned APIs, the rng cursor carried
  inside `snapshot()`; `gameEnded`/`roundBreak` come from `autoplay(seed)`
  (AD-6/AD-8).
- The Manifest comes only from the metadata skill; no new schema keys
  (unknown keys stay rejected); attribution credits the authoring model and
  appears nowhere but on the Instruction Card (AD-12/AD-24, UJ-3).
- moon-patrol's committed bytes (ledger rows, `generated/` entries) stay
  immutable; the second game is additive.
- Zero LLM tokens in any gate or runtime (AD-18); the cycle artifacts are
  build-time authoring, the shipped bundle stays sealed.

## Non-goals

- The 1981 tractor-beam capture and dual-fighter mechanic — v1 dives are
  pure threat motion; no sim state models a captured ship (see
  `research.md`).
- Galaga's attract theme as the ROOM's PA identity — a future golden-age
  anchor epic (`cabinet-inventory.md` :34).
- Any room-voices machinery: Patron→Patron handoff, the kernel dialogue
  stage, the subtitle surface, Settings banter rows (all Story 3.17; only
  the `dialogue.json` data asset is authored here).
- Admission-path infrastructure (generator candidate tier, ladder legs) —
  owned by the Story 3.9 implementation spec, not re-planned at game level.

## Success signal

`node tools/ledger-append.mjs --game galaga` exits 0 with the full gate
ladder green (L1 inside the recorded budget) and one appended row; the
generated censuses show galaga as a placed, busy, stand-up Cabinet at the
next Wall Slot with a model-crediting Instruction Card; the admission
witness records zero Core-file edits during admission, zero manual
placement, and identical layouts reproduced from (ledger + slot config)
alone.
