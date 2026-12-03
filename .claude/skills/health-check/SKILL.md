---
name: health-check
description: Prove the built room in a real browser — run the repo's L2 room audit for the current dist; it drives every placed cabinet's legs through a headless Chrome/Edge and exits GREEN only when all legs execute and pass. Use when asked to health-check, audit, or verify the built room.
---

# health-check

Thin orchestrator: run exactly ONE command from the repo root and relay
its exit code and output verbatim:

    node tools/l2-audit.mjs --root .

The legs and their thresholds live inside that tool — this skill adds
none: no leg steps of its own, no numbers, no ordering to maintain.

Rules:
- Run the command in the foreground, wait for it, and capture its exit
  code and stderr/stdout unchanged. Quote the tool's
  `l2-audit: <leg>: <cite>` lines — they are the report. The full audit
  runs minutes (browser legs, dwell witnesses): never background it, and
  never re-run a leg that already executed.
- Verdict: exit 0 means the census of expected legs matched the executed
  legs and every leg passed — "L2 GREEN". Exit 1 is RED: the failing
  leg's citation names the leg and the measurement. Exit 2 is a usage
  error (missing `dist/`, no browser binary) — report it as such, never
  as a room verdict.
- Never edit the audit tool, a gate script, a core module, `generated/`,
  or `dist/` to make the command pass. Re-running `npm run build` is the
  only legitimate way to change what the audit sees; a stale `dist/`
  reddens honestly.
