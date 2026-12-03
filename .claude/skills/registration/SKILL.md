---
name: registration
description: Place one game in the arcade — run the repo's append tool for a game id; it runs the gate ladder and appends the Manifest's lifecycle row to arcade-ledger.json ONLY when every gate is green. Use when asked to register, place, admit, refurbish, or remove a game.
---

# registration

Thin orchestrator: given a game id `<game-id>`, run exactly ONE command
from the repo root for the lifecycle operation at hand and relay its exit
code and output verbatim:

    node tools/ledger-append.mjs --game <game-id>

Refurbish (same id, edited Manifest — the Cabinet keeps its slot) and
remove ride the same writer through its `--op` verb — one command each,
default `registered`:

    node tools/ledger-append.mjs --game <game-id> --op refurbished

    node tools/ledger-append.mjs --game <game-id> --op removed

The gate ladder, the op vocabulary, and the append law live inside that
tool — this skill adds none: no gate steps of its own, no thresholds, no
re-validation, no ordering to maintain.

Rules:
- Run the command in the foreground, wait for it, and capture its exit
  code and stderr/stdout unchanged. Quote the tool's citations — they
  are the report. The L1 leg runs tens of seconds: never background it,
  and never re-run a step that already exited.
- Verdict: exit 0 means the gate ladder was GREEN and one row
  `{gameId, seq, revision, manifestRef, op}` — the row's op from `--op` —
  was appended to `arcade-ledger.json`: a refurbish keeps the id's slot
  (same id, same slot — machines never move), a removal releases it back
  to the fill pool and the id leaves the arcade at the next build. Any
  non-zero exit is a RED gate: "red gate = game cannot be placed" — the
  ledger was NOT touched; nothing was appended.
- The lifecycle laws belong to the tool, never to you: a
  `--op refurbished`/`--op removed` for an id that does not stand is
  refused before any gate runs (the op-history tie), and a `removed` row
  still requires the game's files to be on disk — row first, then delete.
  Never pre-check the ledger yourself to work around either law.
- Never edit a game, a gate script, `generated/`, or
  `arcade-ledger.json` to make the command pass. The ledger is
  append-only and `tools/ledger-append.mjs` is its only writer — a
  hand-inserted row is tampering, and the validator reddens the build.
