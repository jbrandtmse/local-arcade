# Galaga — Game research pass

Date: 2026-12-06 · Analyst: Mary (bmad-agent-analyst, headless pass invoked by pipeline-init)
Pool entry: `_bmad-output/specs/spec-local-arcade/cabinet-inventory.md` :15 — Galaga | 1981 | stand-up | "ex-shrine anchor; eyes-closed-recognizable attract theme".

## The 1981 design (what the arcade remembers)

- **Structure:** fixed-grid enemy formations above the player lane; the formation "breathes" (lateral sway while alive members shift the width). Waves alternate enemy types (Zako/Galaga/Goeei/Boss Galaga); wave clear opens the next wave.
- **Dive attacks:** enemies peel off the formation in curved dives at the player; Galaga-type divers escort bullets. Every 10th wave is a "challenging stage" — divers only, worth double points.
- **The signature mechanic (original):** Boss Galaga's tractor beam CAPTURES the player's ship; a captured fighter then escorts divers until its captor is shot, freeing it into dual-fire.
- **Lives:** 3 ships; extra ship at score thresholds (originals: 20,000 then every 70,000).
- **Score model:** points by type × state — 50 formation / 100 diving for the common ranks, up to 800 formation / 150 diving for Boss Galaga; the score tables are the leaderboard's job, not the score model's.
- **Attract identity:** the Galaga attract theme is the eyes-closed-recognizable anchor the inventory names (:15).

## What local-arcade v1 must honor

- The game is a two-part plugin per `docs/game-authoring.md`: headless `sim/` (hooks verbatim; rng + injected math only; canonical `gameEnded`/`roundBreak` from seeded `autoplay(seed)`) + a three.js adapter `presentation/` bound to sim state at kernel tick time. No vendored code; attribution names the authoring model (AD-24/UJ-3).
- The admitted core loop: **waves + ship + lives** — formation sway, timed dive attacks as a threat, `roundBreak` at wave clear, `gameEnded` when lives run out. Dive attacks ride as sim motion; scoring per type×state; extra-ship thresholds authored.
- Manifest via the metadata skill only; `cabinetType: stand-up` (inside the existing `SHELL_BY_TYPE`); `originalYear: 1981` is metadata only — the room layout ignores years (2026-11-19 override).
- Controls: the SM-2 zero-Core constraint — declare ONLY slots already bound in `core/input/seat-keys.ts` (axis `move`; buttons `start`, `fire`). No new seat-key row.
- Attract-sound + impulse-mapping are authored data assets (AD-7); a `dialogue.json` banter tree is authored here as Story 3.17's precondition — consumed by nothing yet.

## Out of scope for this cycle

- **Capture/tractor + dual-fighter mechanic:** no mechanic in the current sim law models a captured-ship state; v1 keeps dives as pure threat motion. Revisit if the inventory's ex-shrine anchor work wants fidelity (later epic).
- Every-10th challenging stage as a distinct wave TYPE is optional garnish, not admitted law.
- Galaga's attract theme as the ROOM's PA identity — explicitly a future golden-age anchor epic (`cabinet-inventory.md` :34); the Cabinet's own attract loop is this Game's asset.
- Room-voices machinery (Patron handoff, kernel dialogue stage, subtitle surface) — Story 3.17's, never this cycle.

## Evidence trail

- Design facts: well-documented arcade history (Namco, 1981); no repo vendoring — the sim is authored to `docs/game-authoring.md` from scratch, like Moon Patrol's Story 3.10 rewrite.
- Repo constraints cited above are the binding paths (`docs/game-authoring.md`, `ARCHITECTURE-SPINE.md` AD-6/AD-7/AD-8/AD-12/AD-24, `ci/manifest-schema.json`), stamped again in the epic acceptance.
