---
title: 'The gate goes deterministic — L0/L1 scripts, contract-test skill, CI cadence'
type: 'feature'
created: '2026-11-30'
status: 'done'
review_loop_iteration: 0
followup_review_recommended: false
baseline_revision: 'd223f84b41df646f13b934691da235e3efbb9c1d'
baseline_commit: 'd223f84b41df646f13b934691da235e3efbb9c1d'
context:
  - 'docs/game-authoring.md'
warnings: ['oversized']
deferred: []
---

<intent-contract>

## Intent

**Problem:** Story 3.1 landed the contract pieces (manifest schema + validator, completed L0 ban set, reusable `runConformance`) but no deterministic gate exists around them: there is no L1 runner over registered games, no sealed-build check, no cost discipline as games multiply (the real-sim leg already costs ~34 s), the shared scanner silently swallows tokens on desync, and there is no CI — the pipeline still relies on hand-run scripts.

**Approach:** Make the gate machinery: harden the existing `ci/` scripts (widened sim ban set, loud scanner desync, depcheck guards), add thin per-game L1 + sealed-build gate scripts with measured tick budgets, a `contract-test` skill that orchestrates them with zero gate logic, and a SHA-pinned GitHub Actions per-push cadence for the touched game.

## Boundaries & Constraints

**Always:** L1 runs headless in Node, no browser (AD-8); the sim's tick input stays the single `controls` field; L1 reads the seed from the game's `manifest.json` (AD-9 sole-seed-source) and the sim factory via `generated/game-registry.ts`; per-game L1 cost bounded by a measured tick budget so CI stays seconds-cheap per game (DW-80, epic-context gate law); sealed-check allows exactly the AD-18/AD-26 same-origin `/api/report` POST as standing exception, machine-enumerated at build time, nothing else outbound; CI actions pinned to commit SHAs, zero LLM tokens (AD-20); gate mechanics live in `ci/` scripts — skills and workflow YAML contain none; new `ci/` scripts follow the existing `--root`/usage-exit-2/anti-vacuous-green/citation conventions; every pinning test gets a `mutation:` line in the same pass (Rule 19).

**Never:** no browser/Playwright runner, no new third-party dependency (npm or Actions beyond checkout/setup-node); no new `core/` production edit outside `core/player.ts` (DW-55 seam guard); no edits to `generated/` by hand, no registry-generator changes (byte-unchanged law); no wall-clock/transcendental widening into the PRESENTATION half for transcendentals (shipped `adapter.js` uses `Math.sin/cos` — red); no `arcade-ledger.json`, no Registration skill (3.3); no L2 room audit, no browser harness for `core/main.ts` (3.7/3.15); no CI workflow pushing/deploying — pushing is lead-owned.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| L1 green fixture | fixture game tree + manifest + budget entry | `node ci/l1-gate.mjs --root <fixt> --game <id>` exit 0; report names attract-liveness, end-event tick, twin determinism, sandbox-clean | no error expected |
| L1 never-ending sim | fixture autoplay hits its tick budget with no `gameEnded`/`roundBreak` | red citing the budget overrun (game id, tick, budget) | exit non-zero |
| L1 seed source | manifest `seed` differs from `tools/registry-list.json` | L1 runs the MANIFEST seed (drift already reds the 3.1 parity leg — pin which seed L1 consumed) | — |
| presentationOnly game | manifest `presentationOnly: true` | autoplay leg skipped (AD-8); liveness + determinism + sandbox still run | — |
| widened sim bans | fixture sim uses `Math.atan`/`Math.hypot`/`x ** y` | lint-bans red per use, `file:line:col` | exit non-zero |
| widened wall-clock | fixture uses `Date.parse`/`Date.UTC`/`performance.timeOrigin` in EITHER half | lint-bans red both halves (AD-3 both-halves law) | exit non-zero |
| scanner desync | `${/x{2/.test(s)}` regex-in-substitution followed by an import | scan-support fails LOUD (citation), token after the point is never silently dropped; regex-literal sources walk green | exit non-zero |
| sealed scan | dist built from app source planted with a `fetch(` call | sealed-check red citing the chunk + site | exit non-zero |
| sealed polyfill | stock vite modulepreload `fetch(` shim in the built chunk | GREEN — exception machine-enumerated at build time; `/api/report` POST slot pre-enumerated as standing exception (AD-18/26) | — |
| touched-game mapping | changed-path list with `games/moon-patrol/sim/…` + `core/loop.ts` | yields the touched game id(s); non-game changes → run-all signal | — |
| teleport seam misuse | `player.teleport({x, z, yaw})` (missing/non-finite `pitch`) | TypeError, pose left whole; camera never rendered null/NaN-pitch | throws |
| CI pin posture | `.github/workflows/ci.yml` | every `uses:` carries a 40-hex commit SHA; Node version matches `engines`; only repo scripts invoked | ci-config leg red on drift |

</intent-contract>

## Code Map

- `ci/scan-support.mjs` — shared walk: `forEachToken` (39, returns final frame depth), `moduleSpecifiers` (76), `stripComments` (111). Frame-stack law 39–65; NO regex-literal recognition → the DW-73 desync; depth discarded at 81 and 114. Consumers: `ci/depcheck.mjs:57` (via `moduleSpecifiers`), `core/no-ui-dom.test.ts:39`, `core/site-page.test.ts:327-384` (via `stripComments`); only `ci/depcheck.test.ts:188` reads the depth.
- `ci/lint-bans.mjs` (802 lines) — own `scanTokens` (191) with `regexEnd` (154)/`DIVISION_PRECEDING` (143) — the regex-lexing posture to port into scan-support. `BAN_LOOKUP` (79) keyed `receiver.prop`; wall-clock rules 71–72/122–133 (sim-only today; bare + `GLOBAL_CLOCK` forms); transcendental rule 68/73–77 (exactly the 9 AD-4 fns, sim-only); no `AsteriskAsterisk` scan today. `halfFiles` (99–106) includes `*.test.js`; exit 2 usage (47–50), 1 violations (801), citation `lint-bans: <path>:<line>:<col>: <rule>` (791). Games-present/empty guards 58–65.
- `ci/lint-bans.test.ts` (661) — mkdtemp fixture maps (`fixtureGames` 23–31), rule-name + location legs, count-summary legs, real-repo green witness (659–661). Reuse this shape.
- `ci/depcheck.mjs` — AD-1/AD-2 import legs (72–144); NO vacuous-green guard, NO usage exit 2; test files exempt (41). `ci/depcheck.test.ts` byte-stability leg (249–261) — update in-pass when exit posture changes.
- `ci/manifest-lint.mjs` (228) + `ci/manifest-schema.json` — conventions a new gate script copies: usage exit 2 (21–24), anti-vacuous-green (186–190, 218–222), field-path citations. Schema fields incl. `seed`, `controls`, `presentationOnly`.
- `core/contract/conformance.ts` (312) — `runConformance(createSim, controls, seed, opts)` (202); opts (48–60): `attractCycles` 3, `attractCycleTicks` 60, `autoplayCap` 40000, `presentationOnly`, `controlsScript`; report (71–81); twin leg hashes EVERY tick (273) → measured cost: conformance.test.ts 34.4 s isolated (real MP endTick 5843 at seed 1982, `conformance.test.ts:215-231`), loop combo 37.5 s — all measured on Node v24.16.0 (inference: CI Node 26 similar). Re-export via `core/contract/index.ts` (9–16). Node type-strips TS imports from plain `.mjs` out of the box (probe-verified).
- `generated/game-registry.ts` — imports sim halves + presentation modules; importable from Node without WebGL (conformance.test.ts:13 precedent) — the L1 runner's sim-factory source. `tools/registry-list.json` carries `simPath`/`seed` (3.3 replaces it; parity leg pins manifest agreement).
- `core/player.ts` — `teleport(pose)` (258–264) assigns four members unguarded; interface (83) requires `pitch`, but the console debug seam (`core/main.ts:1110` debug handle) is JS — a non-finite member NaNs the camera (DW-55: black render, observed 2026-11-27 smoke). `core/player.test.ts` = executed Node tier for the pin.
- `core/main-glue.test.ts` (684) — source-text pins only; NOT extended by this story (DW-12/DW-15/DW-44 declined — see Design Notes).
- `package.json` — scripts dev/build/typecheck/test/registry/depcheck/lint/manifest-lint; `vite.config.ts` outDir `dist` (hashed single chunk; `dist/` gitignored), no plugins; `engines` Node 26.
- dist posture (measured): one `fetch(` in the chunk = Vite modulepreload polyfill; zero other outbound primitives; no `/api/report` string yet (AD-26 unimplemented); `services/report-ingest/` empty.
- `.github/` — does not exist (lands here, per AGENTS.md). Remote exists; push stays lead-owned. No project-local skill exists in `.claude/skills/` yet (29 bmad-* dirs; SKILL.md frontmatter = name+description; `.claude/commands/epic-cycle.md` is the only project slash-command precedent).
- `docs/game-authoring.md` §8 (163–178) — L0 pre-flight checklist mirroring the lint-bans vocabulary; keep it consistent with the widened set.

## Tasks & Acceptance

**Execution:**
- `ci/lint-bans.mjs` — extend (DW-8): add the ECMA implementation-approximated fns `Math.{atan,log2,log10,hypot,cbrt,expm1,log1p,sinh,cosh,tanh,asinh,acosh,atanh}` to the transcendental `BAN_LOOKUP` set (SIM half only — presentation widening reds shipped `adapter.js`); add an `**` operator leg (BinaryExpression on the scanner's token walk, sim-only); extend (DW-39): every member of a `Date`/`performance` receiver (and `GLOBAL_CLOCK`/bracket forms) goes red — `Date.parse`, `Date.UTC`, `performance.timeOrigin` close the family — bound to BOTH halves per AD-3 (presentation is clean: measured zero hits in `games/*/presentation/`).
- `ci/lint-bans.test.ts` — planted-red + count legs per new rule (per half where both-halves), green legs for `**`-free/exponent-free arithmetic, real-repo witness stays green.
- `ci/scan-support.mjs` — DW-73: recognize regex literals (port the `regexEnd`/`DIVISION_PRECEDING` posture from lint-bans:143–213 — same law idea, each scanner keeps its own loop; see Design Notes), and make the final frame depth load-bearing: non-zero depth at EOF throws a desync error that `moduleSpecifiers`/`stripComments` propagate (never a silent token drop).
- `ci/depcheck.mjs` — turn propagated desyncs into per-file red citations + exit 1; add the missing guards its siblings already carry: `--root` without value → usage exit 2, and a root without `core/`/`games/` → red (no vacuous green). Update `ci/depcheck.test.ts` in-pass: the :188 depth-equality pin becomes the loud-desync pin; add regex-desync red leg + guard legs; keep the byte-stability leg honest with the new posture.
- `core/no-ui-dom.test.ts` / `core/site-page.test.ts` — keep green through the `stripComments` change (repo sources carry regex literals — the regex-aware walk must preserve their strip legs); fix only what the widened contract actually breaks.
- `ci/l1-gate.mjs` + `ci/l1-budgets.json` — NEW per-game L1: resolve the game by id, read `manifest.json` (seed — AD-9 — `controls`, `presentationOnly`), pull `createSim` from `generated/game-registry.ts`, run `runConformance` with `autoplayCap` = the game's recorded budget (default cap = the current 40000), under a network-poisoned sandbox (global `fetch`/`XMLHttpRequest`/`WebSocket`/`EventSource`/`sendBeacon` replaced with throwers — any contact = red); budget overrun without a canonical end event is red, cited. `--root`/`--game` conventions like lint-bans.
- `ci/l1-budgets.json` — measured per-game tick budgets; moon-patrol entry recorded from the measured endTick 5843 (budget with headroom, mirroring the existing `endTick*2 ≤ 30000` discipline); numbers labelled with the interpreter they were measured on.
- `ci/l1-gate.test.ts` — fixture green/red per defect class (dead attract, never-ending/cap overrun, twin divergence, missing autoplay for a non-`presentationOnly` game, poisoned-network sim), the manifest-seed-witness leg, and the real-repo leg (moon-patrol green under its budget).
- `ci/sealed-check.mjs` — NEW (package.json `build` becomes `vite build && node ci/sealed-check.mjs`): static scan of the built bundle for outbound primitives (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `WebTransport`, `RTCPeerConnection`, `importScripts`, `new Worker`, dynamic `import(`); exceptions are machine-enumerated AT BUILD TIME: the scan recognizes the vite modulepreload shim structurally and pre-enumerates the standing `/api/report` same-origin POST slot (AD-18/AD-26) — anything else is red with chunk+site citations; write a small machine-readable build-time report beside the bundle (NOT under `generated/`).
- `ci/sealed-check.test.ts` — fixture dist trees: planted app `fetch` red; polyfill-only green; standing-exception slot green; empty/missing dist → usage/red, never vacuous green.
- `ci/touched-games.mjs` + `ci/touched-games.test.ts` — NEW thin helper: changed-path list → touched game ids (and a run-all signal for core/CI changes); tested via explicit `--files` input, no git dependency in the test.
- `.github/workflows/ci.yml` — NEW per AD-20 cadence: push + PR; `actions/checkout` and `actions/setup-node` pinned to commit SHAs resolved at authoring (Stack row law); Node per `engines` (26); steps: `npm ci`, typecheck, `npm test`, L0 (`manifest-lint` + `lint-bans` + `depcheck`), L1 for the touched game via `touched-games` + `l1-gate`, `npm run build` (sealed-check rides the chain); zero LLM/model steps; no deploy (3.15).
- `ci/ci-config.test.ts` — structural pin leg: every `uses:` in the workflow is `@<40-hex>`, the Node version matches `package.json` `engines`, invoked commands are existing package scripts — so AD-20's pin law is machine-checked, not aspirational.
- `.claude/skills/contract-test/SKILL.md` — NEW thin orchestrator (frontmatter `name`+`description` per skill convention): given a game id, invoke L0 scripts, then `l1-gate`, then (if dist exists) `sealed-check`; report each script's exit code verbatim; run from the repo root; the body contains NO gate logic — no patterns, thresholds, or re-validation of its own.
- `core/player.ts` — DW-55: guard `teleport(pose)` — any non-finite/missing member throws TypeError (loud seam law; pose left untouched). Pin in `core/player.test.ts` (mutation line in the same pass).
- `docs/game-authoring.md` — §8 checklist vocabulary + gate commands brought to the widened L0/L1 posture (builder-doc consistency; AGENTS.md's loop-command row is the lead's, already deferred from 3.1).
- Unit-test every matrix edge case above (covered by the named test files; add legs to siblings, not new suites).

**Acceptance Criteria:**
- Given a fixture game tree, when `node ci/l1-gate.mjs --root <fixt> --game <id>` runs, then each L1 defect class exits non-zero with its citation and the green fixture exits 0; given the real repo, the moon-patrol L1 leg passes inside its recorded budget using the MANIFEST seed (DW-80; AC "L1 in seconds" — per-game cost bounded by budget, measured number recorded).
- Given planted fixtures, when `node ci/lint-bans.mjs --root <fixt>` runs, then the widened transcendental set (13 added fns) and `x ** y` are red in the sim half, and every `Date.*`/`performance.*` member is red in both halves; given the real repo, `lint-bans`, `depcheck`, `manifest-lint` all exit 0 (DW-8, DW-39 — owner decision merge_gate 2026-11-30, U-3/U-4 resolved).
- Given the regex-in-substitution desync fixture, when either scan-support consumer walks it, then the scan goes loud (cited, non-zero) instead of dropping every token after the desync; regex-literal repo sources keep walking green (DW-73).
- Given the built bundle, when `ci/sealed-check.mjs` runs, then the vite polyfill and the pre-enumerated `/api/report` standing exception pass and any other outbound primitive is red with citation; a poisoned-network sim reds the L1 sandbox leg (AD-8, AD-18, AD-26).
- Given the workflow file, when `ci/ci-config.test.ts` runs, then every action is SHA-pinned, the Node version matches `engines`, and only existing scripts are invoked; the per-push L0/L1-for-touched-game + build cadence is expressed in the workflow (AD-20; the Core→games check runs in CI — AD-1).
- Given the `contract-test` skill invoked for a game, then it orchestrates the scripts and relays exit codes; a fixture game with one red L1 leg produces a non-zero verdict ("red gate = cannot be placed") that consumer Story 3.3's Registration will read (the first ledger-checking consumer; CI itself is the consumer in this story) and no gate logic exists in the skill body.
- Given `player.teleport` called with a non-finite/missing `pitch`, then TypeError and unchanged pose; a browser-style `{x,z,yaw}` call can no longer null the camera (DW-55).
- Every pinning test gets a `mutation:` line in the same pass (Rule 19).
- [x] [Smoke] fresh-environment check (clean Windows checkout at 35604ad, /tmp/fresh-32) red: `ci/ci-config.test.ts` "cadence shape" leg (ci/ci-config.test.ts:142) matches multi-line regexes (`/^on:\n\s+push:\n\s+pull_request:/m` etc.) against the CHECKED-OUT `.github/workflows/ci.yml`, which arrives CRLF under git's text normalization — the pin passes only in the LF working copy the stage authored. The fix must make every byte/text pin in `ci-config.test.ts` over checked-out repo files line-ending-agnostic (normalize or `/\r?\n/` matching) so the pin holds on any checkout platform, pin strength unchanged, and re-demonstrate its `mutation:` line; audit the suite for the same LF assumption in other pins over checked-out files (`contract-test` SKILL.md body-law pin is the named suspect — it passed, but check why and pin it honestly).

### Review Findings (CR pass 2026-11-30 — bmad-code-review Tier-1)

Layers run: blind-hunter (8 rows), verification-gap (2 rows, pre-verified), acceptance-auditor (4 rows); edge-case-hunter FAILED (API timeout mid-sweep, zero findings) — the review may be incomplete on edge cases it would have owned. 14 rows → 11 root-cause entries: 1 HIGH / 4 MED / 6 LOW; 3 rows dismissed. All entries fixed-now in this pass except CR-2 (escalated, DW-79 occurrence) and CR-9's no-executed-host half (by-design, ledgered). Mutation demonstrations: CR-pass ledger under `## Verification`.

- **CR-1 HIGH** — sealed-check's standing exception admitted ANY method to `/api/report`: `REPORT_SLOT_FETCH` matched the URL literal alone (`ci/sealed-check.mjs:61`), while the spec's Always clause and AD-18/AD-26 admit exactly the POST — a planted GET/DELETE to the slot passed sealed. Rule 6: AD-18's one-exception rule, mismatched. fix-risk low (recognizer + one fixture leg). fix-now: method-aware structural recognizer + 64-char window + planted-GET red leg (M1).
- **CR-2 MED** — `AGENTS.md` stale after this story lands CI: "Still no CI workflow (lands Epic 3, stories 3.2/3.15)" is now false, and the loop-command row omits the new gate surfaces. Same root cause as DW-79 (the 3.1 loop-command deferral): AGENTS.md is an agent-instruction file, owner-only, out-of-epic-footprint for a CR patch. fix-risk low on content but the file is the lead's. escalated — occurrence appended to DW-79 (owner=burndown).
- **CR-3 MED** — l1-gate's guard branches (`ci/l1-gate.mjs:104-177`: invalid-JSON manifest, non-finite seed, missing slot arrays, registry absent/non-array/no-entry/non-callable `createSim`) had no pinning legs while every sibling gate pins its guards. fix-risk low. fix-now: two legs covering all branches (M6a/M6b demonstrated).
- **CR-4 MED** — budgets entry-shape hole: `budgets?.games?.[id]?.autoplayCap ?? ...` (`ci/l1-gate.mjs:178` pre-CR) let a scalar entry (`"mini": 11686`, the likely typo) chain to undefined and fall to the default cap in silence — the exact unbounded-cost failure DW-80's corrupt/non-object guards close, one shape over. fix-risk low. fix-now: entry-shape law (present entry = object with positive-integer `autoplayCap`; absent entry = default stays legal) + games-field guard + leg (M2).
- **CR-5 LOW** — depcheck's zero-source guard counted core `*.test.ts` (`listSourceFiles` unfiltered) while citing "no non-test source file": a core/ of only tests over empty games trees green-passed. fix-risk low mechanical (≤15 lines). fix-now: TEST_FILE filter in the guard count + tests-only fixture leg (M3).
- **CR-6 LOW** — the inline opacity claims in both scanners' regex branches ("its body can never inflate a frame / form a member chain") were true only for REGEX-position literals: a statement-position regex after a value-ish closer lexes as division and its body flows on as ordinary tokens. fix-risk low comment-only. fix-now: both comments state both halves of the law; behavior untouched — the division side is the gates' long-standing conservative posture, and the bad outcome (a banned chain inside a statement-position regex body) is theoretical: no plausible builder pattern plants one.
- **CR-7 LOW** — touched-games' comma protocol limitation undocumented (git-quoted paths with commas/quotes/newlines slice wrong; every failure mode lands safe-side — phantom id skipped by the caller's `[ -d ]`, or a non-mapping fragment flips the ALL signal). fix-risk low comment-only. fix-now: header limitation note.
- **CR-8 MED** — the CI touched-game L1 selection was pinned only by YAML text regexes; the executed pipeline was unobserved. verification-gap demonstrated `tr '\n' ' '` and dropping `HEAD` from the range leave the whole pre-CR pin set green while L1 silently selects nothing — masked today only because `npm test` runs moon-patrol's real-repo L1 leg; bites when game 2 lands (3.9/3.10). fix-risk low-med. fix-now: glue-shape pin (range + separator bytes) + an executed end-to-end leg in a self-created throwaway git repo (real `git diff` → comma join → `touched-games` → exactly `alpha`); the spec's "no git dependency in test" holds for the `touched-games.test.ts` suite (still explicit `--files`); the executed glue lives in the workflow-pinning file `ci/ci-config.test.ts` (M4a/M4b).
- **CR-9 LOW** — the contract-test body-law pins were satisfiable by frontmatter/intro alone: `/exit code/` matched the description, `/cannot be placed/` matched the intro prose, so deleting the entire Rules section kept AC6's pins green — the pins' own mutation notes claimed the opposite. fix-risk low mechanical. fix-now: pins name the Rules-section bytes (M5). The wider gap — nothing EXECUTES the skill yet — is spec-named (AC6 names Story 3.3's Registration as the first consumer; CI is this story's consumer): disposition `by-design`, ledgered (new DW).
- **CR-10 LOW** — `ci/scan-support.mjs:111-116` comment stated the opposite of the shipped code order (claimed the synthetic regex token is reported "with the scanner already re-anchored past the literal"; the code reports at :132 BEFORE `setText(text, end)` at :134 — the implement pass's VG-O4 comment fix inverted the claim). Harmless today: consumers read scanner state only for comment/string/template kinds. fix-risk low comment-only. fix-now: comment states the real contract (reported while still anchored at the opening slash; re-anchored immediately after; consumers must not read scanner state for the synthetic token — the lint-bans explicit-slice twin).
- **Dismissed (3 rows):** spec-frontmatter `status: done` vs sprint-status `review` "inconsistency" — by design (frontmatter is build-auto's machine state; the sprint board is this pass's step-04 sync's to set); the presentationOnly I/O-matrix row's internal contradiction ("liveness + determinism" promised vs the autoplay-leg-skips law) — the ONLY fix is editing the spec under review, and code matches the Execution list + the Never-list that bars core/contract edits → rejected; CI never uses the `--game` L0 scoping — shipped repo-wide L0 is the STRICTER side, the cadence AC is met, and the only fix is Design-Notes wording → rejected (safety-neutral spec-internal divergence; if repo-wide L0 runtime ever exceeds CI budget, that's the reopen trigger — no behavior is weakened today).

### Review Findings (CR re-review 2026-12-01 — rework re-review, iteration 1 of 3; diff d223f84..HEAD)

Layers run: blind-hunter (6 rows), edge-case-hunter (2 rows), verification-gap (0 gaps + 3 notes), acceptance-auditor (2 rows). 13 rows → 5 root-cause entries: 0 HIGH / 0 MED / 5 LOW — all five patched in-pass; 3 rows rejected. Entry ids continue the CR-1..CR-10 numbering.

Checklist verdict — the previous round's open item is FIXED and confirmed: the `[Smoke]` CRLF item's fix at `ed461ea` holds. Every checked-out-file read in `ci/ci-config.test.ts` goes through the single `readRepoText` normalizer (layer-verified by full-file read); the new executed CRLF witness leg runs on every platform (three layers ran the suite green 8/8, this reviewer re-ran after patching); the rework ledger's three mutation claims were verified — normalizer-drop re-demonstrated against the patched tree (witness leg alone red, 7/8, restored byte-identical); the SKILL.md suspect audit (single-line pins) verified honest. Ledger: no writes this pass (no deferred findings; carry-only items stay as dispositioned — CR-2's DW-79 occurrence and DW-82 `by-design` untouched).

- **CR-11 LOW** — the executed-glue leg's scratch-dir `rmSync` sat as the last statement, not in a `finally`: any red mid-leg leaked a `ci-glue-*` temp dir while the sibling witness leg cleaned up correctly. fix-risk low mechanical (in-story two-way door). fix-now: leg body wrapped in `try/finally`.
- **CR-12 LOW** — scratch-git hermeticity was only half-pinned: `-c core.autocrlf=false` + identities, while the comment claimed "no other global git config reaches it" — a host's global `commit.gpgsign=true`, `core.hooksPath`, or `init.templatedir` would still break or perturb the scratch commits, and the AA half of the entry showed the stated symptom ("re-writing its LF fixtures") overstated (the scratch repo never checks files out; the observable was warning leakage). fix-risk low mechanical. fix-now: `GIT_CONFIG_GLOBAL`/`GIT_CONFIG_SYSTEM` pointed at a non-existent file (global+system config skipped), comment states what is actually pinned and what the law's subject actually is. The BH-R6 triage row in the pass-1 log is a historical record and stays unrewritten.
- **CR-13 LOW** — the witness leg's comment promised "any future raw-read bypass of the reader is caught the same way"; the leg witnesses the reader with one fixture — a future leg raw-reading a subject with a multi-line pattern stays green on LF hosts. fix-risk low comment-only. fix-now: comment states the real contract (header law is the convention; the leg falsifies the normalizer, it does not police future reads).
- **CR-14 LOW** — the cadence-shape pattern was duplicated verbatim in the cadence leg and the witness leg: if the YAML trigger shape evolved, the two pins could drift (one updated, the other reddening against the derived fixture). Rule 2 within one file. fix-risk low mechanical. fix-now: single `CADENCE_SHAPE` const consumed by both legs; pattern bytes unchanged.
- **CR-15 LOW** — the witness leg's title and one assertion message read "the /-spanning cadence pin" — the `\n` of `/\n/` was lost to string escaping; test titles are what `node --test` output and future ledgers quote. fix-risk low mechanical (1-2 lines). fix-now: escaped `\\n` in title and message.
- **Dismissed (3 rows):** the suite-wide LF-audit-record ask (blind-hunter) — the cited sibling raw-reads were verified EOL-immune by construction (`l1-budgets.json`/manifest/registry-list via `JSON.parse`, rules asset already `/\r?\n/`, `stripComments`' `[^\n]` strip blanks `\r`), and the requested fix is a record-edit to the spec under review (skill rule: reject); the autocrlf-flag-unfalsifiable note (verification-gap) — already disclosed honestly in the rework ledger, not an AC, no defect.

Post-patch verification on the tree: `ci/ci-config.test.ts` 8/8 (incl. the corrected title), `npm run typecheck` exit 0, `npm test` 658/658 pass 0 skipped, L0 `depcheck`/`lint-bans`/`manifest-lint` exit 0. The rework ledger's mutation lines stand: patterns and assertions byte-unchanged by these patches (const naming, comments, hygiene, escaping).

## Spec Change Log

- implement (rework iter 1 — 2026-11-30, trigger=smoke): baseline retargeted `b6da58d` → `d223f84` (frontmatter); the open `[Smoke]` item claimed and closed by this pass (box ticked); frontmatter `status` in-progress → in-review → done and `followup_review_recommended` true → false (no high patched — follow-up law); rework mutation ledger (under `## Verification`) and rework review triage appended; `## Auto Run Result` rewritten for this pass only; the duplicate empty `## Review Triage Log` heading removed and the missing EOF newline restored (triage BH-R3/BH-R1).

## Design Notes

Governing ADs: AD-1, AD-2, AD-3, AD-4, AD-5, AD-6, AD-7, AD-8, AD-9, AD-11, AD-12, AD-13, AD-14, AD-15, AD-16, AD-18, AD-20, AD-26.

**Ledger inbox disposition (rule 17):**
- Addressed: DW-8 (widened transcendental + `**` set), DW-39 (wall-clock family closed, both halves), DW-73 (loud scanner desync + regex lexing), DW-80 (per-game tick budgets + sandboxed L1 runner), DW-55 (teleport seam guard + executed pin).
- Declined DW-12: `core/main.ts` executed-host tier is a browser-runtime gap (the verification-gap demo is "page cannot walk"); this story's gate tier is headless-Node by AC — the room's browser tier belongs to 3.7's L2 audits (3.15 re-verify), and a headless-browser runner would be a new third-party CI dependency (escalation class, not this story).
- Declined DW-15: same browser tier as DW-12 — belongs to 3.7/3.15.
- Declined DW-44: renderer-posture pins need the executed browser tier (its own evidence names "same browser-harness tier as DW-15"); belongs to 3.7/3.15.
- DW-8/DW-39 spine sync (flag for the lead, rule 20): the owner chose "widen-in-3.2" at the epic-2 decision sheet (merge_gate trailers 2026-11-30); AD-4's fn list and AD-3's wall-clock member law need the matching spine rows in the lead's bookkeeping commit — the plan stage does not edit the spine.

Integration ACs: this story introduces `ci/l1-gate.mjs`, `ci/sealed-check.mjs`, `ci/touched-games.mjs`, and the `contract-test` skill. Consumers in-story: the CI workflow reads the scripts' exit codes and fails the push (observable effect: red game → red CI); the skill orchestrates them verbatim. No ledger consumer yet — the first is Story 3.3's Registration (refuses a red gate).
Consumes: `ci/manifest-lint.mjs` + `ci/lint-bans.mjs` + `ci/manifest-schema.json` (3.1, verbatim), `core/contract/conformance.ts` (3.1 runner — extended, not re-implemented), `generated/game-registry.ts`, `ci/scan-support.mjs` (hardened in-story).
Consumed-by: 3.3 (Registration gate refusal), 3.7 (scheduled full-room L1–L2 regression reuses the L1 scripts), 3.9/3.10 (pipeline proof games run through the skill/CI), 3.15 (sealed-build re-verify against the final bundle).

Extend, don't copy: `l1-gate` composes `runConformance` (3.1) rather than re-implementing protocol checks; new lint rules extend `lint-bans`'s `BAN_LOOKUP`/family-leg shape; `sealed-check`/`l1-gate` copy the `manifest-lint`/`lint-bans` `--root`+usage+anti-vacuous-green+exit-code conventions; new test files reuse the mkdtemp fixture convention. Deliberate COPY with reason: scan-support's regex-lexing fix re-expresses lint-bans' `regexEnd`/`DIVISION_PRECEDING` law but each scanner keeps its own loop — the 2.8 review refuted a "one scanner law repo-wide" claim (field precedent); unifying the walks now would re-open lint-bans' `setText`-re-anchored template posture mid-gate.

Decided in-stage:
- L0 scoping: `manifest-lint`/`lint-bans` take an optional `--game` filter (touched-game CI runs); `depcheck` stays repo-wide (AD-1's law is repo-wide) but gains the sibling guards.
- L1 sim-factory source = `generated/game-registry.ts` (importing three in Node is module-load-safe — conformance.test.ts precedent); the seed comes from `manifest.json`, so AD-9's sole-seed-source holds even while `tools/registry-list.json` still exists (drift reds the 3.1 parity leg).
- DW-80 shape: per-game measured tick budgets in `ci/l1-budgets.json` (cap overrun without a canonical end event = red — the end-state law and the cost law are one leg); fixture tier in unit tests, real-game legs run by `l1-gate` itself. "Near-constant per game as the arcade grows" is inference until the second game exists; budgets make per-game cost bounded by recorded numbers, and every number names its interpreter (measurements here: Node v24.16.0).
- Sealed exceptions: the `/api/report` POST slot is pre-enumerated as the standing exception (nothing in the bundle calls out yet — measured); build-time machine-enumeration means the check itself recognizes the build tool's own injected shim structurally and writes a report; the report lives beside the bundle, never under `generated/`.
- `contract-test` skill lands under `.claude/skills/` — AC-mandated (epics.md + spine Structural Seed names the five Game Factory skills there); creating it is this story's deliverable, not an instruction-file edit.
- DW-55 fix posture: throw on non-finite seam input (loud) rather than defaulting pitch silently — a debug seam that refuses beats one that invents a pose.
- The widened transcendental ban stays sim-only: AD-4's determinism surface is the sim; the shipped presentation adapter legitimately uses engine `Math` (widening both-halves would red `games/moon-patrol/presentation/adapter.js:29,39-40,56,305` — measured).
- CI: `npm test` runs in CI per-push (the local suite is the gate per AGENTS.md); no deploy step here (3.15 lands the merge-to-main bundle posture).

## Verification

**Commands:**
- `npm run typecheck` -- (loop) exit 0
- `node ci/lint-bans.mjs` -- (loop) exit 0, real repo green under the widened set
- `node ci/depcheck.mjs` -- (loop) exit 0 with the new guards
- `node ci/manifest-lint.mjs` -- (loop) exit 0
- `node ci/l1-gate.mjs` -- (loop) exit 0; moon-patrol L1 green inside its recorded budget (~35 s measured — keep each gate script in its own call)
- `node --test "ci/**/*.test.ts" "core/contract/**/*.test.ts" "core/player.test.ts"` -- (loop) all pass
- `node tools/gen-registry.mjs && git diff --exit-code -- generated/` -- (loop) registry byte-unchanged
- `npm test` -- (once) full suite green (single call fits the cap; ~2 min measured)
- `npm run build` -- (once) build clean + sealed-check green in the chain
- `node ci/sealed-check.mjs` -- (once, after build) exit 0 over the real `dist/`

Shared surfaces: `ci/lint-bans.mjs` rule set (its real-repo-green leg + `ci/l0-gates-qa.test.ts` pair legs + the manifest parity leg all read it); `ci/scan-support.mjs` walk contract (consumers: `ci/depcheck.mjs`, `core/no-ui-dom.test.ts`, `core/site-page.test.ts`); `ci/depcheck.mjs` exit-code posture (`ci/depcheck.test.ts` byte-stability leg); `package.json` script list (`ci/ci-config.test.ts` reads it); `core/player.ts` teleport contract. Every test added or changed passes on a fresh environment, in either order.

**QA pass (2026-11-30 — gap hunt on the implement diff, no re-implementation):**
- `ci/l1-gate.test.ts` (QA, legs appended to the implement suite) — new leg "a game without a budget entry runs under the budgets file's defaultAutoplayCap"; the poisoned-network leg widened from 2 globals to all 5 named by the task (fetch, XMLHttpRequest, WebSocket, EventSource, navigator.sendBeacon).
  - mutation: drop the `?? budgets?.defaultAutoplayCap` fallback in `ci/l1-gate.mjs` → the default-cap leg red (13/1).
  - mutation: neuter the `poison()` thrower in `ci/l1-gate.mjs` (return instead of throw) → the five-trap sandbox leg red (13/1).
  - mutation: read the seed from the registry entry first in `ci/l1-gate.mjs` (AD-9 violation) → the manifest-seed-witness leg red (13/1).
- `core/no-ui-dom.test.ts` (QA, one leg appended) — pins DW-73's loud desync through the SECOND scan-support consumer (`stripComments`): the moduleSpecifiers side was already pinned in `ci/depcheck.test.ts`; the strip side had no leg of its own.
  - mutation: replace the unclosed-frame EOF throw in `ci/scan-support.mjs` `forEachToken` with `return frames.length` (the pre-DW-73 silent posture) → the stripComments desync leg red (14/1).
- lint-bans AC-rule mutations demonstrated this pass (the implement ledger's batch 3 demonstrated only the kw-div and scoped-sourceless mutations; the widened-set legs had no demonstrated red):
  - mutation: drop `cbrt`/`expm1`/`atanh` from `TRANSCENDENTALS` in `ci/lint-bans.mjs` → the DW-8-13-functions leg red (30/1, targeted).
  - mutation: `exponentHits` loops over nothing in `ci/lint-bans.mjs` → the DW-8 `**`/`**=` leg red (30/1, targeted).
  - mutation: drop the `?? wallclockFamilyRule(receiver)` fallback from `chainRule` in `ci/lint-bans.mjs` → the DW-39 both-halves family leg red (30/1, targeted).
- AC6: the `contract-test` skill relay pins were already mutation-demonstrated by the implement ledger (batch 5: SKILL step-3 deletion → thinness legs red); QA does not re-mutate an agent-instruction deliverable.
- AC7: teleport guard mutation already demonstrated (implement batch 8: non-object guard removal → DW-55 leg red); the executed pins cover missing/NaN/Infinity/string members and pose-whole.
- Tree discipline: every mutation reverted from md5-verified backups; `git diff --exit-code` clean for `ci/lint-bans.mjs`, `ci/l1-gate.mjs`, `ci/scan-support.mjs` after each. Final tree: loop sweep `node --test "ci/**/*.test.ts" "core/contract/**/*.test.ts" "core/player.test.ts"` 181/181 pass, 0 skipped; `npm test` 651/651, 0 skipped; `npm run typecheck` exit 0.

**CR-pass mutation ledger (2026-11-30 — bmad-code-review Tier-1 patches; one demonstrated red per new/changed pin):**
- CR-1 (sealed slot, HIGH): mutation: relax `REPORT_SLOT_FETCH` in `ci/sealed-check.mjs` back to the URL-literal-alone pre-CR shape → the planted-GET `/api/report` leg takes the standing exception and greens — leg red (10/1 targeted). Reverted.
- CR-4 (budgets entry-shape, MED): mutation: restore the pre-CR chain `budgets?.games?.[id]?.autoplayCap ?? defaultAutoplayCap ?? 40000` in `ci/l1-gate.mjs` → the scalar-entry fixture redds with the CAP-OVERRUN citation instead of the entry-shape one and the noCap fixture greens — leg red (17/1 targeted). Reverted.
- CR-5 (depcheck guard count, LOW): mutation: count `coreFiles.length` (unfiltered) in the zero-source guard → the tests-only-core fixture green-passes — leg red (28/1 targeted). Reverted.
- CR-8 (CI glue, MED): mutations: (a) `tr '\n' ','` → `tr '\n' ' '` in `.github/workflows/ci.yml`, (b) drop `HEAD` from `git diff --name-only "$BASE" HEAD` → the glue-shape pin reddens on each (7/1 targeted); both are the exact mutations the verification-gap layer demonstrated surviving the pre-CR pin set. Reverted.
- CR-9 (skill body-law pins, LOW): mutation: replace the Rules relay/verdict law in `.claude/skills/contract-test/SKILL.md` with "summarize what it found in plain prose" (the shape the old `/exit code/` + `/cannot be placed/` pins survived, being answered by frontmatter description + intro prose) → the tightened skill-pin leg red (7/1 targeted). Reverted.
- CR-3 (l1-gate guard legs, MED): mutations: (a) neuter the controls-array guard (`if (false)`) → the controls fixture green-passes, leg red; (b) neuter `Array.isArray(gameRegistry)` → `find` on the non-array crashes without the citation, leg red (17/2 targeted). Reverted.
- Tree discipline: mutations reverted in place; `git diff --exit-code -- .github/workflows/ci.yml .claude/skills/contract-test/SKILL.md` exit 0 after the pair-based reverts (the two files the pre-CR-vs-mutation edits touched, back to HEAD byte-identically — these files carry NO CR patch). Post-patch full tree: `npm test` 657/657 pass 0 skipped (l1-gate 17/17, sealed-check 10/10, depcheck 28/28, ci-config 7/7), `npm run typecheck` exit 0, real-repo `ci/depcheck.mjs` + `ci/lint-bans.mjs` + `ci/manifest-lint.mjs` all exit 0.

**Rework iteration 1 mutation ledger (2026-11-30 — [Smoke] CRLF fresh-check fix, `ci/ci-config.test.ts` only):** reproduction — clean `git clone` at d223f84 (scratch dir, deleted after; `core.autocrlf=true` makes ci.yml/SKILL.md/package.json arrive CRLF while `.gitattributes` keeps `*.ts` LF) runs the pre-fix 7-leg suite 6/7, failing leg = "cadence shape" (ci/ci-config.test.ts:142) — the smoke red, reproduced; the fixed suite (now 8 legs — a CRLF witness leg was added at review): 8/8 green in that same clone AND 8/8 green on the real LF tree. Mutations (subject-file edits clone-side, real tree untouched there; each reverted and re-run green):
- mutation: scope `push:` to `branches: [main]` in the clone's CRLF ci.yml → 2 legs red (6/8): the cadence-shape pin AND the executed witness leg, both facing the same normalized-text pattern; reverted via `git checkout` (CRLF re-materialized). The item's `mutation:` line re-demonstrated under the normalized posture — pin strength unchanged.
- mutation: drop the `.replace(/\r\n/g, "\n")` from `readRepoText` → on the REAL LF tree ONLY the witness leg reddens (7/8) — its fixture is CRLF by construction, so the leg fires on every platform, LF included; copied into the CRLF clone the cadence-shape leg reddens too (6/8) — the LF-assuming posture, same shape as the smoke red; restored byte-identical (`cmp` clean), 8/8 green on both tiers.
- mutation: replace the SKILL.md Rules verdict-law phrases (`GREEN only if every executed step exits 0`, `red gate = game cannot be placed`) with the CR-9 prose shape → ONLY the skill-thinness leg red (7/8); reverted via `git checkout`. The tightened body-law pins keep biting under CRLF + normalization.

## Review Triage Log

### 2026-11-30 — Review pass

- verdicts: 33 findings — high 0, medium 11, low 14, false 8, maybe-false 0 (20 patched in-pass, 5 rejected, no deferrals)
- layers: blind-hunter (8), edge-case-hunter (9), verification-gap (2 main + 5 others), intent-alignment (9 divergences)

**blind-hunter:**
- [patch] BH-1 (medium) DIVISION_PRECEDING omitted value-ending keywords — `return this / 2; import … from "../games/…"` mis-lexed the slash as a regex start and swallowed the `from`, so an AD-1 violation walked green. Fix: the five SyntaxKinds (This/Super/True/False/Null) added to both scanner copies (scan-support.mjs, lint-bans.mjs); legs in depcheck.test.ts + lint-bans.test.ts; mutation: keyword removal → only the kw legs red (26/1 and 29/1).
- [patch] BH-2 (medium) ci.yml header claimed the "full local gate suite" but the registry-drift leg was missing. Fix: "Registry drift" step (gen-registry + `git diff --exit-code -- generated/`) added before the sealed build; pinned in ci-config.test.ts; mutation: step removal → pin leg red.
- [reject] BH-3 (low) the DW-80 default cap 40000 is unmeasured. Reason: the spec's "Decided in-stage" sanctions the default as the labeled fallback tier — budgets make recorded games bounded, and only one game exists to measure. Reopen when game 2 lands (3.9/3.10).
- [patch] BH-4 (low) builder-facing docs never told authors to record the L1 budget. Fix: docs/game-authoring.md §8 checklist line (run l1-gate, read the citation's endTick, record 2× cap + measuredOn).
- [patch] BH-5 (medium) the `.ep` substring test was weaker than the "structural" claim — `e.epic` beside a planted fetch bought the pass. Fix: complete-token boundary `/\.ep(?![\w$])/` + epicSpoof sub-fixture (`if(e.epic)return;e.epic=!0;…fetch(e.href,n)`) red; mutation: substring revert → shim + epicSpoof legs red.
- [reject] BH-6 (low) the regex-lex law is duplicated in scan-support.mjs and lint-bans.mjs. Reason: spec-mandated deliberate COPY ("Deliberate COPY with reason" — the 2.8 review refuted one-scanner-repo-wide; unifying mid-gate re-opens lint-bans' setText-re-anchored template posture).
- [patch] BH-7 (medium) the BASE diff fallback under-selected on force-push/first-push (a parent-commit guess can resolve to the wrong or a missing base). Fix: fetch-depth 0 + `git cat-file -e` resolution; unresolvable → run L1 for every game (safe side); no parent guess. Skeleton pinned in ci-config.test.ts; mutation: parent-guess restore → skeleton legs red.
- [patch] BH-8 (low) `--game` over an existing-but-sourceless game dir exited 0 — lint-bans was the quiet asymmetry (manifest-lint and l1-gate red that game via manifest checks). Fix: scoped-walk guard — zero sim+presentation files → exit 1 "the scoped walk validated NOTHING"; new leg; mutation: guard removal → exactly that leg red (30/1), restored byte-identically.

**edge-case-hunter:**
- [patch] EC-1 (low) a budgets JSON parsing to a non-object silently fell to the default cap. Fix: shape guard (array/scalar → exit 1, DW-80 message) + leg writing `"null"`; mutation: guard removal in the batch-1 run → targeted red.
- [patch] EC-2 (medium) sealed shim recognition matched `.ep` as a substring in the 300-char window — same hole as BH-5; same fix, one commit.
- [patch] EC-3 (low) listFiles excluded ANY file named `sealed-report.json`, so a planted `assets/sealed-report.json` was never scanned. Fix: exact-path exclusion `path.join(distDir, REPORT_NAME)`; leg plants the nested decoy with a `fetch(` and expects the red citation; mutation: name-exclusion revert → report + nested legs red.
- [reject] EC-4 (low) asset-text scanning could false-red prose naming a primitive (a shipped rules.txt mentioning "WebSocket"). Reason: theoretical at this surface — the real dist scan measured 2 files, 0 unexcepted, and the byte-preserving scan is deliberate; reopen if pipeline-authored assets enter dist (3.9/3.10).
- [reject] EC-5 (low) a file directly under games/ (`games/notes.txt`) maps to a `--game notes.txt` selection. Reason: loud-fail posture — l1-gate reds a game with no manifest dir (NOTHING-walk guard), so the stray file fails loudly, never silently green.
- [patch] EC-6 (medium) first-push/force-push BASE fallback — same fix and pins as BH-7.
- [patch] EC-7 (low) a PR deleting a touched game left CI permanently red (`--game <deleted>` reds forever). Fix: `[ -d "games/$g" ]` guard with an echo'd skip; pinned; mutation: guard removal → skeleton leg red.
- [patch] EC-8 (medium) depcheck greened over a skeleton root (core/ and games/ present, zero source files). Fix: zero-source guard → exit 1; skeleton leg; mutation: guard removal → that leg red (26/1).
- [patch] EC-9 (low) `teleport(null)`/non-object pose threw the raw "Cannot read properties" TypeError, not the DW-55 seam-named one. Fix: non-object guard in core/player.ts + non-object loop in player.test.ts; mutation: guard removal → DW-55 leg red (16/1).

**verification-gap:**
- [patch] VG-main1 (medium) the sealed real-dist witness leg was inert on every CI run — an early `return` tallied as a pass and CI has no dist/. Fix: honest `skip:` option (visible in the log) + the witness moved to the build chain (`npm run build` runs sealed-check; GREEN line measured); workflow not reordered (dist-before-suite would invert cadence cost).
- [patch] VG-main2 (medium) the CI touched-game selection had no pin — an empty selection greened every push. Fix: skeleton pins (fetch-depth 0, cat-file resolution, two bare safe-side l1-gate runs, deleted-game guard, no parent guess) in ci-config.test.ts.
- [patch] VG-O1 (low) pinning assertions without mutation lines (l1-gate ×4, depcheck import-after, touched-games ×2, ci-config invocation, sealed planted-halves, real-dist). Fix: mutation note on every named line; each demonstrated (ledger in Auto Run Result).
- [patch] VG-O2 (medium) the contract-test skill's verdict relay has no executed test host this story (3.3's Registration is the first machine consumer of the verdict). Fix: text pins (SKILL.md exists, `name: contract-test`, all five gate-script paths, exit-code + "cannot be placed" relay phrasing); residual risk named in Auto Run Result — relay unexecuted until 3.3.
- [false] VG-O3 (no defect) audit fact "No unfalsifiable assertions found" — informational, nothing to action.
- [patch] VG-O4 (low) scan-support.mjs:105-109 garbled DW-73 comment (re-anchor order misstated). Fix: rewritten — the synthetic regex token is reported with the scanner already re-anchored past the literal.
- [reject] VG-O5 (low) the recorded-budgets leg enforces the discipline for moon-patrol's entry only. Reason: forward-looking — one game exists; the BH-4 checklist line is the builder-facing half; reopen when game 2 lands.

**intent-alignment:**
- [false] IA-1 the seed-source witness row is satisfied at the gate surface — l1-gate's GREEN citation names the manifest seed and path (measured output); no separate runner is specced.
- [false] IA-2 the twin-determinism bound is the autoplay budget itself (5844 per-tick hashes, measured); extending past it is a `core/contract` edit the Never-list bars.
- [false] IA-3 registry-list drift is pinned by 3.1's parity leg exactly as the row says ("drift already reds the 3.1 parity leg"); the pin this story owes is which seed L1 consumed — and the citation names it.
- [false] IA-4 the never-ending red citation already carries id + tick + budget (asserted in the l1-gate budget-overrun leg).
- [patch] IA-5 (medium) the sealed exception is a positional adjacency heuristic and the real-bundle witness was conditional. Fix: full-token `.ep` + epicSpoof red + honest skip (BH-5/VG-main1); accepted residual recorded below — a planted fetch within the 300-char window of the real shim still passes adjacency.
- [false] IA-6 the real-repo legs are explicitly specced (the matrix names them) and bounded (~35 s, the l1 line is documented as its own call).
- [patch] IA-7 (low) Rule-19/anti-vacuous thinness at the two real-repo witness legs. Fix: mutation note on the real-repo l1 leg + the honest-skip conversion (E12/E13).
- [false] IA-8 YAML purity held once the invocation + skeleton pins (E8) landed — the workflow still contains zero gate logic; the finding's looseness is closed, not a divergence.
- [false] IA-9 the teleport render half is unwitnessed by design — the browser tier is excluded by the Never-list (DW-12/15/44 declined to 3.7/3.15); the headless seam law is executed.

### 2026-11-30 — Rework iteration 1 review pass

- verdicts: 11 findings — high 0, medium 1, low 8, false 2; 8 patched in this pass (BH-R4 and VG-O share one fix), 1 rejected, 2 false (intent checks); no deferrals.
- layers: blind-hunter (6 rows), edge-case-hunter (1), verification-gap (2), intent-alignment (2).
- follow-up law applied: no high patched → `followup_review_recommended: false`.

**blind-hunter:**
- [patch] BH-R1 (low) the spec file lost its trailing EOF newline (the handoff's appended-section edit). Fix: newline restored.
- [patch] BH-R2 (low) the Spec Change Log carried no row for this rework pass — house convention logs "implement (rework iter N)" rows (verified against spec-1-4). Fix: row added.
- [patch] BH-R3 (low) a duplicate empty `## Review Triage Log` heading sat between the Spec Change Log and Design Notes — a dead anchor; the populated section is further down. Fix: empty heading removed.
- [patch] BH-R4 (low) the header line-ending comment overclaimed the `.gitattributes` scope ("`*.ts` and `*.sh` to LF" — the `eol=lf` rule is scoped to `_bmad/scripts/*.sh`, not every `.sh`). Fix: comment states the scoped rule (shared fix with VG-O).
- [patch] BH-R5 (low) `readRepoText(rel)` joined paths internally while the existence guard used the absolute `WORKFLOW` const — guard and read could drift, and the SKILL.md read duplicated the path literal. Fix: the reader takes ONE canonical absolute path; `PKG_JSON`/`SKILL` consts single-source every pinned path.
- [patch] BH-R6 (low) the glue leg's scratch git inherits a global `core.autocrlf=true`, re-writing its LF fixtures inside the scratch repo and leaking CRLF warnings into the run. Fix: every scratch-git call runs `-c core.autocrlf=false` — the leg now pins its own fixture bytes against any host posture (0 warnings observed after). No assertion changed, so the leg's pass-1 mutations (M4a/M4b) stand as its falsification record.

**edge-case-hunter:**
- [reject] EC-R1 (low) `PKG_JSON` has no `existsSync` guard — a missing `package.json` dies in `JSON.parse` with a raw ENOENT instead of a named assertion. Reason: loud-fail posture (the pass-1 EC-5 house reason) — the failure is loud on every platform, the file is the repo's own manifest read by npm itself, and an unreadable manifest fails the suite loudly regardless.

**verification-gap:**
- [patch] VG-R1 (medium) the CRLF evidence lived only in the stage's private manual-clone runs — no routine machine path (the CI ubuntu runner, `npm test` on an LF working copy) ever executes the normalizer, so the suite could silently regress to LF-assuming posture on every machine that runs it. Fix: the executed witness leg writes a self-created PURE-CRLF fixture of the real workflow, asserts the raw bytes defeat the `/\n/`-spanning cadence pattern (the fresh-checkout failure mode itself), and asserts the pin holds THROUGH the reader — the law is observed even on LF hosts; mutation: drop the `.replace()` from `readRepoText` → this leg reddens alone on the real LF tree (7/8).
- [patch] VG-O (low) the header comment's `.gitattributes` scope claim was imprecise — same root cause as BH-R4; one fix, one commit.

**intent-alignment:**
- [false] IA-R1 the pass stayed inside the single `[Smoke]` item — no other story scope re-derived or widened (pre-answered override); the diff touches `ci/ci-config.test.ts` and this spec only.
- [false] IA-R2 "pin strength unchanged" holds: post-normalization every pattern faces exactly the bytes an LF checkout shows, and the item's own `mutation:` line was re-demonstrated under the new posture (branches-filter mutation → cadence+witness red). The named SKILL.md suspect passed for a structural reason — its pins are single-line (`/m` anchors match beside `\r`; `includes()` is EOL-blind) — now stated honestly in the leg's comment and routed through the normalizer regardless.

## Auto Run Result

Status: done
Blocking condition: none

Rework iteration 1 (trigger=smoke, rework 1 of 3) on dispatch `3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil`, baseline `d223f84`; this pass's work committed locally on `ARC-1-epic3` in the finalize commit — not pushed (push is lead-owned). The implement pass's full result stands at the baseline commit; this section covers this pass only.

Scope closed: the single open `[Smoke]` item — every byte/text pin in `ci/ci-config.test.ts` over checked-out repo files is now line-ending-agnostic, pin strength unchanged, the item's `mutation:` line re-demonstrated, and the named suspect (the contract-test SKILL.md body-law pin) audited and pinned honestly. Nothing else in the story re-derived or widened (pre-answered override).

What landed this pass (1 code file + this spec):
- `ci/ci-config.test.ts` — ONE CRLF-normalizing reader `readRepoText(absPath)` sits behind every checked-out-file read (workflow, `package.json`, SKILL.md), single-sourced via canonical path consts so guard and read cannot drift; a NEW executed witness leg feeds the reader a self-created pure-CRLF fixture of the real workflow, asserts the raw CRLF bytes defeat the `/\n/`-spanning cadence pattern (the fresh-checkout failure mode itself), and asserts the pin holds through the reader — so the line-ending law runs on every platform, LF hosts included; the glue leg's scratch git now runs `-c core.autocrlf=false` (fixture bytes pinned against a host's global posture, no warning leak); the header states the line-ending law.
- The SKILL.md suspect audit: its body-law pins are single-line (`/m` anchors match beside `\r`; `includes()` is EOL-blind) — the suspect passed for that structural reason, now stated in the leg's comment, and the read goes through the normalizer so a future multi-line pin cannot smuggle an LF-assumption in.

Review breakdown: 4 layers, 11 rows — high 0, medium 1, low 8, false 2; 8 patched in-pass (one shared fix), 1 rejected (EC-R1, loud-fail posture), 2 false (intent checks); no deferrals. `followup_review_recommended: false` — the follow-up law names a re-review only for a patched high; none exists.

Verification on the final tree (each command once; suites one-per-call): `npm run typecheck` exit 0; `lint-bans`/`depcheck`/`manifest-lint` exit 0; `l1-gate` GREEN (seed 1982, gameEnded at tick 5843, budget 11686, sandbox-clean); `gen-registry + git diff --exit-code -- generated/` NO-DRIFT; sweep `node --test "ci/**/*.test.ts" "core/contract/**/*.test.ts" "core/player.test.ts"` 188/188 pass, 0 skipped (`ci/ci-config.test.ts` 8/8 incl. the witness leg); `npm test` 658/658, 0 skipped; `npm run build` vite clean + "sealed-check: dist GREEN — 2 built file(s) scanned, 0 unexcepted outbound primitives; machine-enumerated exceptions: vite-modulepreload-shim x1"; standalone `node ci/sealed-check.mjs` exit 0. Fresh-environment tiers (the smoke trigger): clean clone at d223f84 under `core.autocrlf=true` — pre-fix suite 6/7 red at "cadence shape" (the smoke red, reproduced); the fixed suite in that same clone 8/8 green. Rule-19 mutations for every pin this pass touched: the rework ledger under `## Verification`.

Residual risks & forward notes (re-confirmed this pass; no new ones):
- Budgets measured on Node v24.16.0; CI runs Node 26 — tick counts are seed-deterministic, wall cost may shift; the 2× cap and the `measuredOn` label carry that.
- When AD-26's kernel report lands, the literal `/api/report` in sealed-check's slot recognizer must survive — the exception is pre-authorized, not earned.
- Accepted limitation (pass-1 IA-5): sealed recognition is adjacency-windowed (300 chars, full-token `.ep`); a planted fetch beside the real shim still passes. Revisit at 3.15's final-bundle re-verify.
- The contract-test skill's relay is unexecuted until 3.3's Registration (the first machine consumer of the gate verdict).

Deferred: none (`deferred: []`).

Plan-stage pass (2026-11-30): spec planned on dispatch `3-2-the-gate-goes-deterministic-l0-l1-scripts-contract-test-skil`, halted after planning per the stage directive; validated at 13565a0. Key measured numbers (Node v24.16.0): conformance.test.ts 34.4 s isolated / loop combo 37.5 s, moon-patrol endTick 5843, dist = single hashed chunk with exactly one outbound primitive (the vite modulepreload polyfill `fetch`); TS type-stripped imports from plain `.mjs` work out of the box. `oversized` warning set (spec exceeds the 1,600-token template target).
