---
name: contract-test
description: Run the deterministic gate ladder for one game id — L0 manifest schema, L0 sim-path bans, AD-1/AD-2 dependency direction, L0 character lint, per-game L1 headless gameplay, and (when a build exists) the sealed-bundle scan — relaying each script's exit code verbatim. Use when asked to contract-test / verify / place-check a game.
---

# contract-test

Thin orchestrator: given a game id `<game-id>`, invoke the gate scripts from
the repo root, in this order, and report each script's exit code verbatim.
All gate logic lives in the `ci/` scripts — this skill adds none: no
patterns, no thresholds, no re-validation of its own. A red gate means the
game cannot be placed.

1. `node ci/manifest-lint.mjs --game <game-id>` — L0 manifest schema (AD-12)
2. `node ci/lint-bans.mjs --game <game-id>` — L0 plugin-path banned APIs (AD-3/AD-4/AD-7)
3. `node ci/depcheck.mjs` — AD-1/AD-2 import direction (repo-wide; the direction law has no per-game scope)
4. `node ci/character-lint.mjs` — L0 character lint (Story 3.5, repo-wide): the room's lettering stays in character — every text source maps to a declared family (AD-24's print quartet + the DW-21 screen-zone family), attribution markers appear only inside Instruction Card content, UX-DR19's non-diegetic UI markers appear nowhere
5. `node ci/layout-lint.mjs --game <game-id>` — L0 placement law (Story 3.4): the candidate row virtual-appended to the ledger history must find a lint-passing slot — "room full"/"aisle lint"/"pinball corner full" refusals are red gates known in milliseconds, before any L1 burn
6. `node ci/l1-gate.mjs --game <game-id>` — L1 headless gameplay inside the game's recorded budget (AD-8/DW-80)
7. `node ci/sealed-check.mjs` — run ONLY if `dist/` exists (a built bundle to scan); skip it otherwise and say so (AD-18/AD-26)

Rules:
- Run each command in the foreground, wait for it, and capture its exit
  code and stderr/stdout unchanged.
- Do not interpret, filter, or re-check the scripts' findings — the
  citations in their output are the report. Quote them.
- Verdict: GREEN only if every executed step exits 0. Any non-zero exit is
  a RED gate: "red gate = game cannot be placed". State each step's exit
  code next to its name.
- `ci/l1-gate.mjs` on a real game runs tens of seconds — never background
  it, and never re-run a step that already exited.
- Never edit a game, a gate script, or `generated/` to make a step pass.
