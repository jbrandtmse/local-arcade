---
name: metadata
description: Author one game's Manifest — collect the authored facts (title, originalYear, attribution, cabinetType, seed, busy, controls, scoreHigherIsBetter, rulesText), stamp buildRef from git rev-parse HEAD, write ONLY games/<game-id>/manifest.json, and accept it with the repo's own schema gate. Use when asked to author, fill, or refresh a game's metadata/manifest.
---

# metadata

Thin orchestrator: given a game id `<game-id>` and the authored facts,
write ONLY `games/<game-id>/manifest.json`. All schema law lives in
`ci/manifest-schema.json` and its validator — this skill adds none: no
validation logic, no thresholds, no re-checks of its own.

1. Collect the authored facts: `id` (kebab, equal to the
   `games/<game-id>/` directory name), `title`, `originalYear`,
   `attribution`, `cabinetType`, `seed`, `busy`, `controls` (vocab 1:
   `axes`, `buttons`, `aim`), `scoreHigherIsBetter`, `rulesText` — plus
   the OPTIONAL `presentationOnly: true` for museum-class games (real
   per-tick sim, no `autoplay()`: omitting it makes the schema gate
   green while the L1 leg reddens on a missing `autoplay()` hook).
2. Stamp `buildRef` from the introducing commit via `git rev-parse HEAD`
   (AD-11/AD-12) — never a hand-typed hash. This is right only when HEAD
   IS the first commit touching `games/<game-id>/` — i.e. the game's
   code has landed. If the game's files are not committed yet, HEAD is
   the commit *before* the game exists: commit the game first (the
   orchestrator's step — this skill still writes only the Manifest),
   then stamp.
3. Write the Manifest — the ONLY file this skill writes. The seed lives
   here and nowhere else (AD-9).
4. Accept it: `node ci/manifest-lint.mjs --game <game-id>` — report its
   exit code and citations verbatim. Non-zero means the Manifest is not
   done: fix the Manifest, nothing else.

Rules:
- Run the acceptance command in the foreground and quote its citations —
  they are the report. Do not re-check or reinterpret its findings.
- Never edit a gate script, `generated/`, the ledger, or any Core file to
  make acceptance pass — the Manifest is the whole deliverable.
- Registration is a different skill's job: this skill never touches the
  ledger and never places the game.
