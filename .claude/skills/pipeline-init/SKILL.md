---
name: pipeline-init
description: Start one Game's BMad cycle — research, spec, per-game PRD material, epics — under _bmad-output/specs/spec-<game-id>/, stamping the Game-build contract + gate criteria into the epic's acceptance BY CITATION from day one. Use when asked to pipeline-init, start the cycle for, or plan a new game from the cabinet inventory.
---

# pipeline-init

Thin orchestrator: given a game id `<game-id>` from the Game pool, start its
BMad cycle and relay each skill's artifacts. All planning law lives in the
chained skills and all build law lives in the cited contract documents —
this skill adds none: no gate steps of its own, no thresholds, no build
rules restated inline.

1. Pick the Game from `_bmad-output/specs/spec-local-arcade/cabinet-inventory.md`
   (id, year, cabinet type) — never invent one.
2. Research: invoke `bmad-agent-analyst` for the Game's research pass.
3. Spec: invoke `bmad-spec` for slug `<game-id>` — its SPEC.md (and its
   `.memlog.md`) land under `_bmad-output/specs/spec-<game-id>/`.
4. Per-game PRD material: invoke `bmad-prd` for the same slug.
5. Epics: invoke `bmad-create-epics-and-stories` — the epic's acceptance
   criteria stamp the Game-build contract + gate criteria BY CITATION
   ONLY: the architecture spine (`ARCHITECTURE-SPINE.md`, AD-8),
   `ci/manifest-schema.json`, `docs/game-authoring.md`, and
   `_bmad-output/specs/spec-local-arcade/game-factory.md`.

Rules:
- The acceptance rows cite those four paths and stop there. Never inline
  a gate layer, a hook shape, a schema field, or a threshold number into
  an artifact — the citation IS the stamp (DW-135's law: contract + gate
  criteria present from the first line, logic owned by the cited paths).
- The authored game body itself runs on the sibling skills: `metadata`
  (the Manifest), `contract-test` (the gate ladder), and `registration`
  (the placement row). This skill chains the cycle; it does not run or
  restate them.
- Artifacts land only under `_bmad-output/specs/spec-<game-id>/`. Never
  edit `_bmad-output/specs/spec-local-arcade/`, the planning epics
  document, the spine, or any repo code from this skill.
- Each artifact is produced by the skill that owns it — never hand-
  authored prose files. This skill runs at build time, by the builder;
  the shipped bundle stays sealed (AD-18).
