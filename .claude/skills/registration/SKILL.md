---
name: registration
description: Place one game in the arcade — run the repo's append tool for a game id; it runs the gate ladder and appends the Manifest's registration row to arcade-ledger.json ONLY when every gate is green. Use when asked to register, place, or admit a game.
---

# registration

Thin orchestrator: given a game id `<game-id>`, run exactly ONE command
from the repo root and relay its exit code and output verbatim:

    node tools/ledger-append.mjs --game <game-id>

The gate ladder and the append law live inside that tool — this skill
adds none: no gate steps of its own, no thresholds, no re-validation,
no ordering to maintain.

Rules:
- Run the command in the foreground, wait for it, and capture its exit
  code and stderr/stdout unchanged. Quote the tool's citations — they
  are the report. The L1 leg runs tens of seconds: never background it,
  and never re-run a step that already exited.
- Verdict: exit 0 means the gate ladder was GREEN and one row
  `{gameId, seq, revision, manifestRef, op "registered"}` was appended
  to `arcade-ledger.json` — the game is placed. Any non-zero exit is a
  RED gate: "red gate = game cannot be placed" — the ledger was NOT
  touched; nothing was appended.
- Never edit a game, a gate script, `generated/`, or
  `arcade-ledger.json` to make the command pass. The ledger is
  append-only and `tools/ledger-append.mjs` is its only writer — a
  hand-inserted row is tampering, and the validator reddens the build.
