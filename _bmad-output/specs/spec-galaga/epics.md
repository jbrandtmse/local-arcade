---
status: final
stepsCompleted:
  - step-01-validate-prerequisites
  - step-02-design-epics
  - step-03-create-stories
  - step-04-final-validation
inputDocuments:
  - _bmad-output/specs/spec-galaga/SPEC.md
  - _bmad-output/specs/spec-galaga/prd.md
  - _bmad-output/specs/spec-galaga/research.md
---

# Galaga — Game Cycle Epic Breakdown

## Overview

The cycle `pipeline-init` started for Galaga (1981, stand-up,
`cabinet-inventory.md` :15): author the game body, then admit it through
the pipeline. Every story's acceptance stamps the Game-build contract and
the gate criteria BY CITATION ONLY — the law lives in the cited paths,
never inline here (DW-135's stamp law). Admission-path infrastructure (the
generators' candidate tier, the ladder's generator legs, the admission
e2e witness) is owned by the Story 3.9 implementation spec
(`_bmad-output/implementation-artifacts/spec-3-9-...-sm-2.md`) and is
consumed here, not re-grown.

Citation set used by every acceptance stamp below:
`../../planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md`
(the spine — gate layers + placement/ledger/contract law, AD-8 named),
`../../../ci/manifest-schema.json` (the Manifest schema),
`../../../docs/game-authoring.md` (the builder rules for a Game), and
`../spec-local-arcade/game-factory.md` (the five Skills and the gate
layers they run).

## Requirements Inventory (game level)

GFR-1: The sim half is a real Galaga-shaped game — waves, breathing
formations, dive threats, lives, score by enemy type × state — that
autoplay can finish on its own. *(Realizes CAP-1.)*
GFR-2: The presentation half paints only what the sim snapshot says; the
score table rides the storage service. *(Realizes CAP-2.)*
GFR-3: Attract sound, impulse mapping, rules lines, and the authored
dialogue banter tree exist as game data assets; the dialogue tree is
Story 3.17's precondition and is consumed by nothing this cycle.
*(Realizes CAP-3.)*
GFR-4: The Manifest is authored by the metadata skill alone.
*(Realizes CAP-4.)*
GFR-5: Admission runs the whole gate ladder and the one ledger writer
lands the row; the room learns the Cabinet from the censuses only.
*(Realizes CAP-5, SM-2.)*

## Epic 1 — Author Galaga's body

**Goal:** a complete two-part plugin under `games/galaga/` per the
authoring contract, with authored assets and a schema-valid Manifest.

- **Story 1.1 — the sim half.** Author `games/galaga/sim/`: waves + ship
  + lives, seeded autoplay reaching the canonical end events.
  Acceptance: the game satisfies the Game-build contract verbatim as
  authored to `../../../docs/game-authoring.md`, with the determinism and
  end-state law of `../../planning-artifacts/architecture/architecture-local-arcade-2026-11-19/ARCHITECTURE-SPINE.md` (AD-4/AD-5/AD-6/AD-8); co-located pins mirror the sibling game's test discipline.
- **Story 1.2 — the presentation half.** Author
  `games/galaga/presentation/adapter.js` bound to sim state at kernel
  tick time. Acceptance: per `../../../docs/game-authoring.md` and the
  plugin law of the spine (AD-2); the L0 gates named in
  `../spec-local-arcade/game-factory.md` answer green for galaga.
- **Story 1.3 — the data assets.** Author `assets/attract-sound.json`,
  `assets/impulse-mapping.json`, `assets/rules.txt`, and the authored
  `assets/dialogue.json` tree. Acceptance: asset shapes inside the bounds
  `../../../docs/game-authoring.md` sets; AD-7/AD-25 of the spine; the
  dialogue tree's non-consumption is the declared deferred, not a gap.
- **Story 1.4 — the Manifest.** Author `games/galaga/manifest.json` via
  the metadata skill ONLY. Acceptance: schema-valid per
  `../../../ci/manifest-schema.json`; the attribution law (AD-24, UJ-3)
  and the already-bound control-slots constraint (SPEC Constraints) hold.

## Epic 2 — Admit Galaga

**Goal:** galaga placed, busy, and carded through the pipeline with zero
Core edits during admission and zero hand-placement (SM-2).

- **Story 2.1 — the full ladder, then the row.** Run the contract-test
  and registration skills for galaga. Acceptance: every gate layer the
  spine's AD-8 defines is green pre-row (the layers and their order are
  owned by `../spec-local-arcade/game-factory.md` and the ladder inside
  `tools/ledger-append.mjs`, cited not restated), then the one ledger
  writer appends the row.
- **Story 2.2 — SM-2 evidence.** The censuses observe the result.
  Acceptance: placements/cards/registry show galaga as a placed busy
  stand-up Cabinet at the next Wall Slot per the fill law (AD-10 in the
  spine); zero Core files changed during admission and reproducible
  layout are witnessed by the Story 3.9 implementation spec's admission
  e2e (referenced above) — this story adds no parallel machinery.

## Deferred / out of this cycle

Capture + dual-fighter fidelity (SPEC Non-goal; `research.md`), the
dialogue CONSUMPTION machinery and room-voices half (Story 3.17), and the
golden-age PA identity (`../spec-local-arcade/cabinet-inventory.md` :34).
