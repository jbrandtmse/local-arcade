// AD-20 machine-checked (Story 3.2): the CI workflow is structural pins,
// not aspiration. Every `uses:` is a commit-SHA pin (40 hex) from the only
// two allowed Actions (checkout + setup-node — the Never-list: no other
// third-party Actions); the job's Node matches package.json `engines`'
// major; every npm/node command the YAML invokes resolves to an existing
// package.json script or ci/ script; the full gate ladder (typecheck,
// npm test, the three L0 scripts, registry drift, touched-game L1, sealed
// build via npm run build) is present; the L1 SELECTION skeleton keeps its
// safe sides (full history, run-all when the diff base is unresolvable,
// deleted-game guard); the contract-test skill stays a thin text-pin
// orchestrator over the same gate scripts, as do Story 3.3's metadata and
// registration skills over their one tool each; npm run build leads with
// the ledger validator; and nothing pushes, deploys, or
// reaches a model — the cadence is pure repo machinery.
//
// Line-ending law: the pinned data files carry no `eol` attribute —
// .gitattributes pins only *.ts (plus _bmad/scripts/*.sh) to LF — so on
// a checkout with core.autocrlf=true the workflow, SKILL.md, and
// package.json arrive as CRLF bytes while this .ts test file stays LF.
// The pins' law is the files' content lines, never the checkout's EOL
// bytes, so EVERY checked-out repo file is read through ONE
// CRLF-normalizing reader below: after normalization each pattern faces
// exactly the bytes an LF checkout shows (pin strength unchanged), the
// pins stay honest at the content tier rather than by regex accident,
// and the suite holds on any checkout platform — a self-created CRLF
// fixture leg makes that law executed on every platform, LF included.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");
const WORKFLOW = path.join(REPO, ".github", "workflows", "ci.yml");
const PKG_JSON = path.join(REPO, "package.json");
const SKILL = path.join(REPO, ".claude", "skills", "contract-test", "SKILL.md");

// The cadence-shape law, single-sourced: BOTH the cadence-shape leg and
// the CRLF witness leg pin these bytes, so the two pins can never drift
// apart when the YAML's trigger shape evolves (Story 3.2 re-review).
const CADENCE_SHAPE = /^on:\n\s+push:\n\s+pull_request:/m;

// The single line-ending-normalizing reader for every checked-out repo
// file this suite pins (see the header law): CRLF -> LF at the read
// site; every read site passes ONE canonical absolute path so an
// existence guard and the read can never drift apart.
// mutation: drop the .replace() — the self-created CRLF fixture leg
// reddens on EVERY platform (LF included), and with CRLF-checked-out
// subjects the cadence-shape leg reddens too.
function readRepoText(absPath: string): string {
  return readFileSync(absPath, "utf8").replace(/\r\n/g, "\n");
}

function workflowText(): string {
  assert.ok(existsSync(WORKFLOW), "AD-20 cadence file exists (.github/workflows/ci.yml) — Story 3.2 lands it (mutation: delete the file and every pin below is moot — this leg reddens first)");
  return readRepoText(WORKFLOW);
}

test("every uses: is a 40-hex commit-SHA pin from the allowed Actions only", () => {
  const text = workflowText();
  const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)\s*(?:#.*)?$/gm)].map((m) => m[1]!);
  assert.ok(uses.length >= 2, `checkout + setup-node present (${uses.length})`);
  const seen = new Set<string>();
  for (const u of uses) {
    const m = /^(actions\/(checkout|setup-node))@([0-9a-f]{40})$/.exec(u);
    assert.ok(m, `uses: "${u}" must be actions/checkout or actions/setup-node pinned to a full 40-hex commit SHA (mutation: re-pin to a mutable tag like @v4 and AD-20's law breaks — red here)`);
    seen.add(m[1]!);
  }
  assert.ok(seen.has("actions/checkout") && seen.has("actions/setup-node"), "the two allowed Actions");
});

test("the job's Node matches package.json engines major (Stack-row law)", () => {
  const text = workflowText();
  const pkg = JSON.parse(readRepoText(PKG_JSON)) as { engines: { node: string } };
  const engineMajor = /\d+/.exec(pkg.engines.node)?.[0];
  const wfNode = /node-version:\s*"?(\d+)/.exec(text)?.[1];
  assert.ok(engineMajor, "engines names a major");
  assert.equal(wfNode, engineMajor, `workflow Node ${wfNode} must equal engines major ${engineMajor} (mutation: bump engines alone and CI runs the wrong interpreter — red here)`);
});

test("every npm/node invocation in the YAML resolves to an existing script", () => {
  const text = workflowText();
  const pkg = JSON.parse(readRepoText(PKG_JSON)) as { scripts: Record<string, string> };
  for (const m of text.matchAll(/\bnpm (ci|test|run ([A-Za-z][\w-]*))/g)) {
    const script = m[2] ?? (m[1] === "ci" ? null : m[1]);
    if (script === null) continue; // npm ci is core npm, not a package script
    assert.ok(pkg.scripts[script], `npm run ${script}/npm ${m[1]} names no package.json script`);
  }
  const nodeInvocations = [...text.matchAll(/\bnode\s+(ci\/[A-Za-z0-9._-]+\.mjs)/g)].map((m) => m[1]!);
  assert.ok(nodeInvocations.length >= 5, `the gate ladder is invoked: ${nodeInvocations.join(", ")}`);
  for (const rel of nodeInvocations) {
    assert.ok(existsSync(path.join(REPO, rel)), `the workflow invokes ${rel}, which does not exist (mutation: rename a gate script without updating the YAML — red here)`);
  }
  for (const gate of ["ci/manifest-lint.mjs", "ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/character-lint.mjs", "ci/l1-gate.mjs", "ci/touched-games.mjs"]) {
    assert.ok(nodeInvocations.includes(gate), `the cadence must run ${gate} (AD-1/AD-12/AD-8/DW-80; 3.5: the character leg rides the YAML node-gate list too — mutation: drop the step from ci.yml and a red-lettered room ships green pushes, red here)`);
  }
  // sealed-check rides the build chain (package law), not a YAML step:
  assert.ok(pkg.scripts.build.includes("ci/sealed-check.mjs"), "npm run build chains the sealed gate");
  // Registry drift is a cadence leg too — the same command pair the story
  // loop runs, so a hand-edited generated/ tree cannot ship green (AD-9/
  // AD-18; Story 3.2 review).
  assert.match(text, /node tools\/gen-registry\.mjs/, "the cadence regenerates the registry (mutation: delete the registry-drift step — a hand-edited generated/ now ships green, and this pin reddens)");
  assert.match(text, /node tools\/gen-placements\.mjs/, "the cadence regenerates the PLACEMENTS too (Story 3.4: the drift step must run both generators — delete this line and a hand-edited game-placements.ts still ships under the wholesale diff, red here)");
  assert.match(text, /node tools\/gen-cards\.mjs/, "the cadence regenerates the INSTRUCTION CARDS too (Story 3.5: three generated artifacts are drift-covered — delete this line and a hand-edited game-card-content.ts still ships under the wholesale diff, red here)");
  assert.match(text, /git diff --exit-code -- generated\//, "the cadence fails on registry drift (mutation: drop --exit-code and drift becomes advisory prose, red here)");
});

test("L1 selection skeleton: full history, safe-side run-all, deleted-game guard (Story 3.2 review)", () => {
  const text = workflowText();
  assert.match(text, /fetch-depth:\s*0/, "checkout fetches full history so the diff base resolves (mutation: delete fetch-depth — shallow checkout makes every base unresolvable; red here)");
  assert.match(text, /git cat-file -e/, "the base SHA is verified to exist before it is diffed (mutation: delete the check — an unresolvable BASE diffs against nothing and green-passes, red here)");
  assert.ok(!text.includes("HEAD~1"), "no HEAD~1 guess fallback — it UNDER-selects on force-push and root-commit pushes (mutation: restore the guess and this pin reddens; a force-pushed PR then L1s the wrong game set)");
  // The unresolvable-base branch and the ALL branch each run the bare
  // all-games gate — the safe side names every game, never a guess.
  const bareRuns = (text.match(/^\s*node ci\/l1-gate\.mjs$/gm) ?? []).length;
  assert.ok(bareRuns >= 2, `safe-side run-all appears on BOTH the unresolvable-base and ALL branches (found ${bareRuns}) (mutation: make the unresolvable branch echo-and-pass — count drops to 1, red here)`);
  assert.match(text, /\[ -d "games\/\$g" \]/, 'a touched id whose game dir the change deleted is skipped, not fed to l1-gate as a phantom (mutation: delete the [ -d ] guard — a deletion PR dies on a nonexistent --game, red here)');
  // CR pass: the separator and the range end are where this pipeline
  // silently dies — every sibling pin above stays green while L1 selects
  // NOTHING if either mutates.
  assert.match(text, /git diff --name-only "\$BASE" HEAD \| tr '\\n' ','/, 'the changed-path list is joined with commas for touched-games --files, over a BASE..HEAD range (mutation: join with spaces — tr "\\n" " " — or drop HEAD from the range, and the YAML mutates while every sibling pin above stays green: red here)');
});

// CR pass: the pins above prove the YAML SAYS the pipeline; this leg
// proves the pipeline WORKS end-to-end — real git output, the comma
// conversion, real touched-games selection — in a self-created throwaway
// repo. Hermeticity: own temp dir, own commits, -c identities,
// core.autocrlf=false so a global line-ending setting cannot re-write the
// LF fixture bytes or leak CRLF warnings into the run,
// GIT_CONFIG_GLOBAL/GIT_CONFIG_SYSTEM pointed at a non-existent file so
// no host global or system config (gpg signing, init.templatedir,
// core.hooksPath) reaches the scratch repo, and the scratch dir holds no
// git history. The pin set's law is the WORKING TREE's bytes, not a
// checkout's — so the scratch repo's own EOL posture is irrelevant to the
// assertion; it is neutralized only so the run stays quiet and
// host-independent. This is the script-side half no text pin can see
// (the YAML-side half is pinned above).
test("executed glue: git diff BASE..HEAD, comma-joined, selects exactly the touched game through touched-games", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ci-glue-"));
  const noConfig = path.join(dir, "no-git-config");
  const git = (...gitArgs: string[]) => execFileSync("git", ["-c", "core.autocrlf=false", "-C", dir, ...gitArgs], {
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: noConfig, GIT_CONFIG_SYSTEM: noConfig },
  });
  const id = ["-c", "user.email=ci-pin@invalid", "-c", "user.name=ci-pin"];
  try {
    mkdirSync(path.join(dir, "games", "alpha", "sim"), { recursive: true });
    mkdirSync(path.join(dir, "games", "beta", "sim"), { recursive: true });
    writeFileSync(path.join(dir, "games", "alpha", "sim", "index.js"), "export const v = 1;\n");
    writeFileSync(path.join(dir, "games", "beta", "sim", "index.js"), "export const v = 1;\n");
    git("init", "-q", "-b", "main");
    git("add", "-A");
    git(...id, "commit", "-qm", "seed both games");
    const base = git("rev-parse", "HEAD").trim();
    writeFileSync(path.join(dir, "games", "alpha", "sim", "index.js"), "export const v = 2;\n");
    git("add", "-A");
    git(...id, "commit", "-qm", "refurbish alpha");
    // The YAML's exact conversion (`git diff --name-only "$BASE" HEAD | tr
    // '\n' ','` — the tr bytes are pinned in the skeleton leg above) over
    // real git output.
    const files = git("diff", "--name-only", base, "HEAD").replace(/\n/g, ",");
    assert.equal(files, "games/alpha/sim/index.js,", `real git output through the join:\n${files}`);
    const touched = execFileSync(process.execPath, [path.join(REPO, "ci", "touched-games.mjs"), "--files", files], { encoding: "utf8" }).trim();
    assert.equal(touched, "alpha", `the touched game is selected from real git output — beta stays unselected (mutation: change touched-games.mjs to expect newline-separated input and the joined blob maps to NOTHING — empty or ALL, red here)`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The checkout-posture law (header) needs an EXECUTED witness: every
// routine machine-run path (the CI ubuntu runner, npm test on an LF
// working copy) is LF-only, where the normalizer is a silent no-op —
// that blindness is exactly what let the CRLF fresh-checkout red survive
// every other leg. This leg feeds the reader real CRLF bytes from a
// self-created fixture, so the law is observed on every platform, LF
// included. The leg witnesses the normalizer law for THIS suite's pinned
// cadence pattern; a future leg that raw-reads a subject file with a
// multi-line pattern is caught only if IT routes through readRepoText —
// the header law makes that the convention, and this fixture leg is what
// keeps the convention's fix honest when a reader mutation lands.
test("readRepoText faces CRLF: the /\\n/-spanning cadence pin holds on a CRLF checkout on every platform", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ci-crlf-"));
  try {
    const file = path.join(dir, "ci.yml");
    // Canonicalize first, then force CRLF — the fixture is pure CRLF no
    // matter the host checkout's posture.
    writeFileSync(file, readRepoText(WORKFLOW).replace(/\n/g, "\r\n"));
    const raw = readFileSync(file, "utf8");
    assert.ok(raw.includes("\r\n"), "the fixture really carries CRLF bytes");
    assert.ok(!/^on:\n/m.test(raw), "raw CRLF bytes defeat the /\\n/-spanning cadence pattern — the fresh-checkout failure mode");
    assert.match(
      readRepoText(file),
      CADENCE_SHAPE,
      "through the reader the cadence pin holds on CRLF exactly as on LF (mutation: drop the .replace() from readRepoText — this leg reddens on EVERY platform, LF included)",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the contract-test skill stays a thin orchestrator over the gate scripts (AC6)", () => {
  assert.ok(existsSync(SKILL), "the AC6 deliverable exists at .claude/skills/contract-test/SKILL.md (mutation: delete the file — the AC6 deliverable is gone and this leg reddens)");
  // Every body-law pattern in this leg is single-line (the /m anchors
  // match beside \r; includes() is EOL-blind), but the read goes through
  // the normalizer: the honesty is by design, and a future multi-line
  // body-law pin cannot smuggle an LF-assumption into this suite
  // unnoticed.
  const skill = readRepoText(SKILL);
  assert.match(skill, /^name:[ \t]*contract-test[ \t]*$/m, "the frontmatter slug is contract-test (mutation: rename the slug — the host never invokes the skill, red here)");
  // Story 3.4 grew the ladder a placement leg — the skill that claims to
  // orchestrate "the whole ladder" must name it at the append tool's
  // position (after depcheck, before the ~35 s L1 run), or a refuseable
  // candidate gets a false placeable verdict and an L1 burn.
  for (const gate of ["ci/manifest-lint.mjs", "ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/character-lint.mjs", "ci/layout-lint.mjs", "ci/l1-gate.mjs", "ci/sealed-check.mjs"]) {
    assert.ok(skill.includes(gate), `the skill step list must name ${gate} — the gate ladder IS the contract (mutation: delete one step line and the skill silently skips that gate, red here; 3.5: the character-lint leg was adopted into the step list in-stage — the skill names the gate, contains no logic)`);
  }
  // CR pass: the old /exit code/ and /cannot be placed/ matches were
  // satisfied by the frontmatter description and the intro prose ALONE —
  // deleting the whole Rules section kept both green. These pins name the
  // Rules-section law bytes, body-only. (The executed-host tier — nothing
  // runs this skill yet — is the spec-named residual first paid by
  // Story 3.3's Registration; the text tier below is what this story
  // owns.)
  assert.match(skill, /GREEN only if every executed step exits 0/, "the verdict law binds the VERBATIM exit codes, not a summary (mutation: delete the Rules section from SKILL.md — the frontmatter description and intro prose still mention exit codes, but this law lives only in Rules and this pin reddens)");
  assert.match(skill, /red gate = game cannot be placed/, "the red-gate verdict law, exact bytes (mutation: delete the Rules verdict line — the intro's looser 'a red gate means the game cannot be placed' no longer answers this match, red here)");
});

// Story 3.3 (AC: the metadata and registration skills are thin
// orchestrators — "the skills contain no gate logic"; AD-9's ledger law
// gets its machine writer). Same text-tier posture and readRepoText
// normalizer as the contract-test leg above.
test("the metadata + registration skills stay thin orchestrators (Story 3.3)", () => {
  const metadata = path.join(REPO, ".claude", "skills", "metadata", "SKILL.md");
  const registration = path.join(REPO, ".claude", "skills", "registration", "SKILL.md");
  assert.ok(existsSync(metadata), "the metadata skill exists at .claude/skills/metadata/SKILL.md (mutation: delete the file — the Manifest-authoring deliverable is gone, red here)");
  assert.ok(existsSync(registration), "the registration skill exists at .claude/skills/registration/SKILL.md (mutation: delete the file — the ledger's human-facing entry point is gone, red here)");
  const meta = readRepoText(metadata);
  const reg = readRepoText(registration);
  assert.match(meta, /^name:[ \t]*metadata[ \t]*$/m, "the frontmatter slug is metadata (mutation: rename the slug — the host never invokes the skill, red here)");
  assert.match(reg, /^name:[ \t]*registration[ \t]*$/m, "the frontmatter slug is registration (mutation: rename the slug — the host never invokes the skill, red here)");
  // metadata: authors the Manifest and nothing else; acceptance is the
  // schema gate's verdict; buildRef is STAMPED, never typed (AD-11/AD-12).
  assert.match(meta, /git rev-parse HEAD/, "buildRef is stamped from the introducing commit (AD-11/AD-12) (mutation: drop the stamp law — hand-typed hashes still pass the pattern check and provenance dies, red here)");
  assert.ok(meta.includes("ci/manifest-lint.mjs"), "the skill's acceptance IS the schema gate's verdict (mutation: delete the acceptance step — the skill authors manifests nothing validates, red here)");
  for (const field of ["title", "originalYear", "attribution", "cabinetType", "scoreHigherIsBetter", "rulesText", "buildRef"]) {
    assert.ok(meta.includes(field), `the collection list names the required Manifest field ${field} (mutation: drop a field from the list — authored Manifests arrive incomplete and only the gate discovers it, red here)`);
  }
  // registration: one command — the append tool is the machine consumer of
  // the gate verdict; the skill adds no ladder, no thresholds.
  assert.ok(reg.includes("tools/ledger-append.mjs"), "the one command is the append tool (mutation: swap the command for a bare echo — 'registration' then appends nothing while every sibling pin stays green, red here)");
  // Story 3.8 re-anchor: the lifecycle verbs are thin — one command each,
  // naming the tool's own --op flag; the skill never grows op logic.
  assert.ok(reg.includes("--game <game-id> --op refurbished"), "the refurbish verb rides the SAME writer via --op (mutation: drop the refurbish verb — the lifecycle ops lose their thin human path and 'just edit the JSON' becomes the fallback, red here)");
  assert.ok(reg.includes("--game <game-id> --op removed"), "the remove verb, same one-command law (mutation: drop the remove verb — removals have no thin path, red here)");
  assert.match(reg, /red gate = game cannot be placed/, "the red-gate verdict law, exact bytes (mutation: soften the verdict prose and a red game reads as 'almost placed', red here)");
  assert.match(reg, /nothing was appended/, "the refusal half of the verdict: the ledger stays untouched on red (mutation: delete it and a red run looks like a partial success, red here)");
  assert.match(reg, /Never edit .*arcade-ledger\.json/s, "the never-edit law names the LEDGER itself — a hand-inserted row is tampering, and the validator reddens the build (mutation: delete the law and 'just fix the JSON' becomes a plausible agent move, red here)");
  // Thinness, machine-checked: neither skill enumerates the ladder —
  // gate logic lives in ci/ scripts, the ladder inside the append tool.
  // Naming the append tool's own `--op` flag is thin (Story 3.8 — it is
  // the tool's vocabulary, not a gate step); naming a gate script is not.
  for (const gate of ["ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/character-lint.mjs", "ci/l1-gate.mjs", "ci/layout-lint.mjs", "ci/sealed-check.mjs"]) {
    assert.ok(!meta.includes(gate), `the metadata skill must not name ${gate} — it holds no gate logic (mutation: paste the ladder into this skill and two owners of the step list appear, red here)`);
    assert.ok(!reg.includes(gate), `the registration skill must not name ${gate} — the append tool orchestrates the ladder (mutation: re-list the steps here and the skill/tool pair can drift apart, red here)`);
  }
  assert.ok(!meta.includes("tools/ledger-append.mjs"), "metadata never registers — authoring and placement split cleanly (AD-9: the Manifest is authored before it is placed)");
});

// Story 3.7 (AD-8's L2 tier + the thin-skills law): the health-check skill
// is ONE command — the L2 room audit. Same text-tier posture; the executed
// tier IS the audit itself (tools/l2-audit.test.ts spawns it for real).
test("the health-check skill stays a thin one-command orchestrator (Story 3.7)", () => {
  const health = path.join(REPO, ".claude", "skills", "health-check", "SKILL.md");
  assert.ok(existsSync(health), "the health-check skill exists at .claude/skills/health-check/SKILL.md (mutation: delete the file — the L2 skill deliverable is gone, red here)");
  const skill = readRepoText(health);
  assert.match(skill, /^name:[ \t]*health-check[ \t]*$/m, "the frontmatter slug is health-check (mutation: rename the slug — the host never invokes the skill, red here)");
  assert.ok(skill.includes("node tools/l2-audit.mjs --root ."), "the ONE command is the audit CLI, verbatim (mutation: swap the command for a bare echo — 'health-check' then proves nothing while every sibling pin stays green, red here)");
  assert.match(skill, /exactly ONE command/, "the one-command law, exact bytes (mutation: soften the law and a second 'helper' step becomes skill-local gate logic, red here)");
  assert.match(skill, /exit\s*\n?code and output verbatim/, "the relay law: the tool's verdict is quoted unchanged (mutation: delete it and the skill starts paraphrasing gate results, red here)");
  assert.match(skill, /census of expected legs matched the executed/, "the anti-vacuous-green law is relayed, not re-implemented (mutation: drop the census sentence and a zero-leg green run reads as health, red here)");
  assert.match(skill, /L2 GREEN/, "the green verdict token, exact bytes (mutation: delete it and the skill reports exit codes without naming what green means, red here)");
  assert.match(skill, /Exit 2 is a usage/, "the usage-vs-red split: exit 2 never reads as a room verdict (mutation: drop it and 'no browser installed' becomes 'the room is red', red here)");
  // Thinness, machine-checked: the skill enumerates NO gate and no number —
  // the legs and thresholds live inside tools/l2-audit.mjs alone.
  for (const gate of ["ci/manifest-lint.mjs", "ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/character-lint.mjs", "ci/layout-lint.mjs", "ci/l1-gate.mjs", "ci/sealed-check.mjs"]) {
    assert.ok(!skill.includes(gate), `the health-check skill must not name ${gate} — it holds no gate logic (mutation: paste a ladder step here and two owners of the step list appear, red here)`);
  }
  assert.ok(!skill.includes("tools/ledger-append.mjs"), "health-check never registers — auditing and placement split cleanly (AD-8)");
  assert.ok(!/\d+\s*(fps|ms|px|m\b|sec)/.test(skill), "no threshold number in the skill — every number lives in the audit tool / core/tuning.ts (mutation: inline a framerate floor here and two sources of the floor drift apart, red here)");
});

// Story 3.9 (DW-135, owner ruling 2026-12-06): the FIFTH Game Factory
// skill — pipeline-init, the thin orchestrator that starts a Game's BMad
// cycle (research, spec, per-game PRD material, epics) and stamps the
// Game-build contract + gate criteria into the epic's acceptance BY
// CITATION. Same text-tier posture as the four sibling legs: skills are
// individually path-pinned, never counted — this leg adds the fifth
// without touching the others.
test("the pipeline-init skill stays a thin cycle orchestrator that stamps the contract by citation (Story 3.9)", () => {
  const pipeline = path.join(REPO, ".claude", "skills", "pipeline-init", "SKILL.md");
  assert.ok(existsSync(pipeline), "the pipeline-init skill exists at .claude/skills/pipeline-init/SKILL.md (mutation: delete the file — the DW-135 fifth-skill deliverable is gone, red here)");
  const skill = readRepoText(pipeline);
  assert.match(skill, /^name:[ \t]*pipeline-init[ \t]*$/m, "the frontmatter slug is pipeline-init (mutation: rename the slug — the host never invokes the skill, red here)");
  // The stamp law: the skill must cite the contract paths (the spine,
  // the Manifest schema, the authoring doc, the factory doc) — the
  // citations ARE the acceptance stamp; the skill holds none of the law.
  assert.ok(skill.includes("ARCHITECTURE-SPINE.md") && skill.includes("AD-8"), "the acceptance stamp cites the architecture spine + AD-8 by path (mutation: inline the contract's hook list here instead of citing it and the skill becomes a second owner of the build law, red here)");
  for (const cite of ["ci/manifest-schema.json", "docs/game-authoring.md", "spec-local-arcade/game-factory.md"]) {
    assert.ok(skill.includes(cite), `the stamp names the contract path ${cite} (mutation: drop one citation and the epic's acceptance no longer stamps the full contract, red here)`);
  }
  // The chained cycle skills: research, spec, PRD material, epics — the
  // skill is named by game-factory.md :19 for the cycle it chains.
  for (const chained of ["bmad-agent-analyst", "bmad-spec", "bmad-prd", "bmad-create-epics-and-stories"]) {
    assert.ok(skill.includes(chained), `the skill names the cycle skill it chains: ${chained} (mutation: delete a step — the BMad cycle loses a leg and the epic's acceptance arrives late, red here)`);
  }
  assert.ok(skill.includes("metadata") && skill.includes("contract-test") && skill.includes("registration"), "the skill hands the game BODY to its thin siblings (metadata/contract-test/registration) — it does not run or restate them (mutation: inline a sibling's command here and two owners of that verb appear, red here)");
  // Thinness, machine-checked (the sibling law, extended per DW-135): no
  // gate script is named — pipeline-init plans a Game, it never runs the
  // ladder — and no verbatim hook shape or threshold number, either: the
  // contract's wording lives in the cited paths, not here.
  for (const gate of ["ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/character-lint.mjs", "ci/l1-gate.mjs", "ci/layout-lint.mjs", "ci/sealed-check.mjs"]) {
    assert.ok(!skill.includes(gate), `the pipeline-init skill must not name ${gate} — it holds no gate logic (mutation: paste a ladder step here and two owners of the step list appear, red here)`);
  }
  for (const hook of ["tick(dt, input)", "tick(dt,input)", "attract()", "autoplay(seed)", "events()", "snapshot()"]) {
    assert.ok(!skill.includes(hook), `the skill must not inline the verbatim hook ${JSON.stringify(hook)} — the hook law lives in docs/game-authoring.md, cited not copied (mutation: inline the hook list and two sources of the contract drift apart, red here)`);
  }
  assert.ok(!/\d+\s*(fps|ms|px|m\b|sec)/.test(skill), "no threshold number in the skill — every number lives in the cited gate paths (health-check idiom; mutation: inline a tick or fps floor here and the two sources drift, red here)");
});

test("npm run build leads with the ledger validator, then the placement lint, then the character lint, then vite, then the seal (Stories 3.3 + 3.4 + 3.5)", () => {
  const pkg = JSON.parse(readRepoText(PKG_JSON)) as { scripts: Record<string, string> };
  assert.match(
    pkg.scripts.build,
    /^node tools\/ledger-validate\.mjs && node ci\/layout-lint\.mjs && node ci\/character-lint\.mjs && vite build && node ci\/sealed-check\.mjs$/,
    "the build chain: the ledger is validated FIRST, then the committed history must replay lint-GREEN (AD-10/FR-17), then the room's lettering must pass the character lint before vite burns (3.5: AD-24/DW-21/UX-DR19 — a red-lettered room never seals) — then the bundle is built, then sealed (mutation: drop the validator step and a hand-edited ledger ships; drop the layout leg and a drifted slot config ships a lint-red room; drop the character leg and attribution smuggled into a marquee ships in the sealed bundle; move any leg after vite and an invalid input burns a full build first — each edit reddens this pin)",
  );
  assert.equal(pkg.scripts.placements, "node tools/gen-placements.mjs", "the placements generator rides the same npm-script seam as the registry generator (mutation: remove it and the story-loop command has no script home — drift gates still pass, but the loop's verb set splits, red here)");
  assert.equal(pkg.scripts.cards, "node tools/gen-cards.mjs", "the card generator rides the same npm-script seam (3.5: third drift-covered artifact — mutation: remove it and the loop has no verb for regenerating cards while the CI drift step still runs it raw, red here)");
  assert.equal(pkg.scripts["layout-lint"], "node ci/layout-lint.mjs", "the placement lint has an npm-script verb beside the build-chain step (mutation: drop or rename it and `npm run layout-lint` silently vanishes from the loop's verb set while the build chain keeps the step, red here)");
  assert.equal(pkg.scripts["character-lint"], "node ci/character-lint.mjs", "the character lint has an npm-script verb beside the build-chain step (3.5: mutation: drop it and the loop loses the lint's verb while the YAML still runs the raw script — two callers, one missing, red here)");
});

test("cadence shape: push + PR triggers, the full ladder, and nothing that pushes/deploys/reaches a model", () => {
  const text = workflowText();
  // This /\n/-spanning pattern faces the normalized text (workflowText),
  // so it holds under either checkout EOL posture; the branches:
  // mutation named below reddens it either way.
  assert.match(text, CADENCE_SHAPE, "per-push + PR cadence (AD-20) (mutation: scope push: to a branches: filter and feature-branch pushes — the ARC-* epic branches — stop gating entirely, red here)");
  assert.match(text, /npm run typecheck/);
  assert.match(text, /npm test/);
  assert.match(text, /npm run build/);
  // The Never-list, machine-checked: no publishing/deploy step, no git
  // writes, no secrets, no model/API reach.
  assert.ok(!/\b(git push|git commit|surge|netlify|vercel|rsync|scp -|aws s3|firebase)\b/.test(text), "no deploy/publish step — 3.15 owns deploy (mutation: add a deploy step and the sealed-static-site law breaks — red here)");
  assert.ok(!/\bllm\b|anthropic|openai|api[_ -]?key/i.test(text), "zero LLM steps (AD-18)");
  assert.ok(!text.includes("secrets."), "no secrets consumed — the gate is sealed machinery");
  assert.ok(!/\bdeploy\b\s*:|steps?\.deploy/i.test(text), "no deploy job");
});

// Story 3.7 (AD-20 cadence + AD-17 enforced targets): the scheduled
// full-room L1–L2 regression beside ci.yml — same pinning discipline,
// and zero gate logic: no shell conditionals, no touched-game selection
// (the whole room is the point), the L2 legs named for BOTH browsers.
test("the scheduled room-regression workflow: pinned like ci.yml, full-room L1, L2 in BOTH browsers, zero gate logic (Story 3.7, AD-17/AD-20)", () => {
  const SCHEDULED = path.join(REPO, ".github", "workflows", "room-regression-scheduled.yml");
  assert.ok(existsSync(SCHEDULED), "the scheduled regression exists beside ci.yml (mutation: delete it and AD-20's full-room cadence is gone, red here)");
  const text = readRepoText(SCHEDULED);
  assert.match(text, /^on:\n\s+schedule:\n\s+- cron:/m, "the cadence is a schedule (mutation: add a push: trigger and the full-room job doubles every push's minutes — red here)");
  assert.ok(!/^on:[\s\S]*?\n\s+push:/m.test(text), "NOT a push cadence — ci.yml owns per-push gating (mutation: add push: and two owners of the push gate appear, red here)");
  // Same Actions law as ci.yml: 40-hex SHA pins, only the two allowed.
  const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)\s*(?:#.*)?$/gm)].map((m) => m[1]!);
  assert.ok(uses.length >= 2, `checkout + setup-node present (${uses.length})`);
  for (const u of uses) {
    assert.ok(/^actions\/(checkout|setup-node)@[0-9a-f]{40}$/.test(u), `uses: "${u}" must be a SHA-pinned allowed Action (mutation: re-pin to @v4 and AD-20's mutable-footprint ban breaks — red here)`);
  }
  const pkg = JSON.parse(readRepoText(PKG_JSON)) as { engines: { node: string } };
  const engineMajor = /\d+/.exec(pkg.engines.node)?.[0];
  const wfNode = /node-version:\s*"?(\d+)/.exec(text)?.[1];
  assert.equal(wfNode, engineMajor, `scheduled Node ${wfNode} must equal engines major ${engineMajor}`);
  // The mirrored chain + the full-room point: bare l1-gate (EVERY game),
  // no selection skeleton.
  for (const step of ["npm run typecheck", "npm test", "node ci/manifest-lint.mjs", "node ci/lint-bans.mjs", "node ci/depcheck.mjs", "node ci/character-lint.mjs", "node tools/gen-registry.mjs", "node tools/gen-placements.mjs", "node tools/gen-cards.mjs", "git diff --exit-code -- generated/", "npm run build"]) {
    assert.ok(text.includes(step), `the scheduled chain mirrors ci.yml — missing ${step} (mutation: drop any chain leg and the scheduled proof no longer proves the sealed room, red here)`);
  }
  const bareRuns = (text.match(/^\s*(?:run:\s*)?node ci\/l1-gate\.mjs\s*$/gm) ?? []).length;
  assert.equal(bareRuns, 1, "exactly ONE bare all-games L1 leg — the scheduled job needs no selection logic at all (mutation: paste ci.yml's selection skeleton here and gate logic enters the YAML, red here)");
  assert.ok(!text.includes("touched-games.mjs"), "no touched-game selection — the whole room is the regression (mutation: import the ci.yml skeleton and the YAML grows an owner of game selection, red here)");
  // AD-17: the L2 legs are the reason this workflow exists — both targets,
  // named explicitly.
  assert.match(text, /node tools\/l2-audit\.mjs --root \. --browser chrome/, "the Chrome L2 leg (mutation: drop it and the scheduled proof stops covering the room, red here)");
  assert.match(text, /node tools\/l2-audit\.mjs --root \. --browser edge/, "the Edge L2 leg — AD-17's enforced targets are BOTH re-proved on the clock (mutation: drop --browser edge and one target silently rots, red here)");
  // Zero gate logic, machine-checked: no shell conditionals anywhere.
  assert.ok(!/if \[|\|\||&& /.test(text), "zero gate logic in the YAML — steps are bare invocations that relay exit codes (mutation: wrap a leg in a shell condition and the YAML starts deciding verdicts, AD-20, red here)");
  // The Never-list again, for this file: no deploy, no git writes, no
  // secrets, no model reach.
  assert.ok(!/\b(git push|git commit|surge|netlify|vercel|rsync|scp -|aws s3|firebase)\b/.test(text), "no deploy/publish step — 3.15 owns deploy");
  assert.ok(!/\bllm\b|anthropic|openai|api[_ -]?key/i.test(text), "zero LLM steps (AD-18)");
  assert.ok(!text.includes("secrets."), "no secrets consumed");
});

// ─── Story 3.15 (AD-20 public posture): the deploy.yml pin tier ──────────────
// Same pinning law as ci.yml, widened ONLY where the one-artifact law needs
// it: the two artifact Actions join the allow-list (upload in the build job,
// download in the deploy job — the name-identity pair and the sealed-before-
// rsync step order live in tools/deploy-posture-qa.test.ts, its companion).
// The launch-gate if-string is byte-pinned HERE (AC5) beside deploy.sh's
// second guard — the never-split pair: the gate dies the day one of the two
// layers drifts alone. ci.yml's Never-list legs above stay BYTE-UNTOUCHED,
// and they can: ci.yml earns its cleanliness by holding zero secrets, zero
// deploy verbs — the authority scan below witnesses exactly that split.

const DEPLOY_YML = path.join(REPO, ".github", "workflows", "deploy.yml");
const SCHEDULED_YML = path.join(REPO, ".github", "workflows", "room-regression-scheduled.yml");

// The gate clause, byte-exact from the spec (AC5/Decided 3): OQ-9's launch
// gate is a GATE (SPEC.md:145, spine:374 Deferred "Marquee name") — an unset
// vars.LAUNCH_GATE refuses by construction, so the repo ships zero
// launch-prep work.
const EXACT_LAUNCH_IF =
  "(github.event_name == 'workflow_dispatch' || (github.event_name == 'push' && github.ref == 'refs/heads/main')) && vars.LAUNCH_GATE == 'open'";

test("deploy.yml: every uses: is a 40-hex commit-SHA pin from the FOUR allowed Actions, and checkout/setup-node ride the SAME commits as ci.yml (mutation: add a fifth Action or re-pin to @v4 — the mutable-footprint ban breaks, red here)", () => {
  assert.ok(existsSync(DEPLOY_YML), "the deploy workflow exists (.github/workflows/deploy.yml) — Story 3.15 lands it (mutation: delete the file and the public posture has no CI home, red here)");
  const text = readRepoText(DEPLOY_YML);
  const uses = [...text.matchAll(/^\s*-?\s*uses:\s*(\S+)\s*(?:#.*)?$/gm)].map((m) => m[1]!);
  assert.ok(uses.length >= 4, `checkout + setup-node + upload-artifact + download-artifact present (${String(uses.length)})`);
  const seen = new Map(); // action name -> pinned commit
  for (const u of uses) {
    const m = /^(actions\/(checkout|setup-node|upload-artifact|download-artifact))@([0-9a-f]{40})$/.exec(u);
    assert.ok(m, `uses: "${u}" must be one of the four allowed Actions pinned to a full 40-hex commit SHA (mutation: re-pin to a mutable tag or introduce any other Action, red here)`);
    seen.set(m[1]!, m[3]!);
  }
  for (const a of ["actions/checkout", "actions/setup-node", "actions/upload-artifact", "actions/download-artifact"]) {
    assert.ok(seen.has(a), `${a} present (mutation: drop download-artifact and the deploy job would BUILD its own dist — AC2(ii)'s one-artifact law, red at the deploy-posture companion too)`);
  }
  // Cross-workflow toolchain drift pin: the gate and the deploy ride ONE
  // checkout/setup interpreter pair, byte-identical commits.
  const ciUses = new Map();
  for (const m of readRepoText(WORKFLOW).matchAll(/^\s*-?\s*uses:\s*(actions\/(?:checkout|setup-node))@([0-9a-f]{40})\s*(?:#.*)?$/gm)) {
    ciUses.set(m[1]!, m[2]!);
  }
  for (const a of ["actions/checkout", "actions/setup-node"]) {
    assert.equal(seen.get(a), ciUses.get(a), `deploy.yml pins ${a} at ${seen.get(a)} but ci.yml rides ${ciUses.get(a)} — one toolchain across the workflows (mutation: bump one workflow's pin alone and this reddens, red here)`);
  }
});

test("the launch-gate if-string is byte-pinned IN the YAML, the deploy job rides the production environment, and deploy.sh guards the SAME gate a second time (the never-split pair — a single-layer gate drifts on the next YAML rewrite, Decided 3)", () => {
  const text = readRepoText(DEPLOY_YML);
  assert.ok(text.includes(`if: ${EXACT_LAUNCH_IF}`), `the deploy job carries \`if: ${EXACT_LAUNCH_IF}\` byte-for-byte (mutation: strip vars.LAUNCH_GATE == 'open' — AC5(i)'s planted witness: the gate silently opens for every main push, red HERE; reorder any clause and this pin reddens too)`);
  assert.match(text, /environment: production/, "the deploy job rides environment: production (the optional owner approval layer lives THERE — owner infra, never repo logic, Decided 3)");
  assert.ok(readRepoText(path.join(REPO, "deploy", "deploy.sh")).includes("LAUNCH_GATE"), "deploy.sh refuses on the same variable — YAML if-string and script guard are ONE pair (mutation: delete either layer and the double-guard law the spec names breaks, red here)");
});

test("deploy.yml: Node == engines major, every npm/node invocation resolves to a real script or ci/ file, and the deploy step runs an existing deploy/ script (mutation: rename sealed-check or deploy.sh in the YAML — AC1(iii) reddens here)", () => {
  const text = readRepoText(DEPLOY_YML);
  const pkg = JSON.parse(readRepoText(PKG_JSON)) as { engines: { node: string }; scripts: Record<string, string> };
  const engineMajor = /\d+/.exec(pkg.engines.node)?.[0];
  const wfNodes = [...text.matchAll(/node-version:\s*"?(\d+)/g)].map((m) => m[1]!);
  assert.ok(wfNodes.length >= 1, "setup-node pins a node-version in BOTH jobs (mutation: parameterize it and the CI toolchain drifts from the pinned interpreter, red here)");
  for (const n of wfNodes) {
    assert.equal(n, engineMajor, `deploy.yml Node ${n} must equal engines major ${engineMajor} (the same cross-check the ci.yml and scheduled legs run — bump one side, all three redden)`);
  }
  for (const m of text.matchAll(/\bnpm (ci|run [a-z-]+|test)\b/g)) {
    const phrase = m[1]!;
    if (phrase === "ci") continue; // npm ci is the installer verb, not a script
    // `npm run <verb>` names the script after "run "; `npm test` IS the
    // script name (CR 3.15 fix: the old slice(4) mapped "test" to "" and
    // reddened a legitimate npm test — planted witness: add `run: npm test`
    // to deploy.yml, it passed the script-name leg before the fix and reds
    // as a ghost).
    const verb = phrase.startsWith("run ") ? phrase.slice(4) : phrase;
    assert.ok(pkg.scripts[verb], `deploy.yml invokes npm ${phrase}, which is not a package.json script (mutation: rename a script in one file only and the YAML calls a ghost, red here)`);
  }
  for (const m of text.matchAll(/\bnode (ci\/[A-Za-z0-9._-]+\.mjs)/g)) {
    assert.ok(existsSync(path.join(REPO, m[1]!)), `deploy.yml runs ${m[1]!}, which does not exist (mutation: rename the gate script in the YAML, red here)`);
  }
  const dep = /bash (deploy\/[A-Za-z0-9._/-]+\.sh)/.exec(text);
  assert.ok(dep && existsSync(path.join(REPO, dep[1]!)), "the deploy step runs an existing deploy/ script (mutation: rename deploy.sh in the YAML, red here — the script's OWN guards are pinned in tools/deploy-posture-qa.test.ts)");
});

test("AC6(ii) explicit scheduled-file legs: the scheduled workflow EXISTS on disk, keeps a numeric cron row, and stays workflow_dispatch-able (the cron-strip witness reddens HERE as well as in the 3.7 block above — two independent nets by design; content pins, never line counts)", () => {
  assert.ok(existsSync(SCHEDULED_YML), "the scheduled full-room regression file exists (AC6(ii) file-existence leg — mutation: delete the file and the scheduled proof is gone, red here AND at the 3.7 leg)");
  const text = readRepoText(SCHEDULED_YML);
  assert.match(text, /- cron: "\d+ \d+ \* \* \*"/, 'the schedule carries a numeric cron row (mutation: strip the cron line — AC6(ii)\'s planted witness: the file exists but never runs, and a bare `schedule:` is not a cadence, red here)');
  assert.match(text, /^\s+workflow_dispatch:/m, "the cadence stays owner-dispatchable (mutation: strip it and the on-demand full-room proof vanishes, red here)");
});

test("cross-workflow authority scan: deploy.yml is the ONLY workflow consuming secrets (and only the four NAMED ones); ci.yml and the scheduled file keep zero secrets and zero deploy verbs (mutation: add a `run: bash deploy/deploy.sh` step to ci.yml — AC9(ii)'s witness — and both this leg and ci.yml's Never-list leg above redden)", () => {
  const deployText = readRepoText(DEPLOY_YML);
  const gateText = readRepoText(WORKFLOW);
  const scheduledText = readRepoText(SCHEDULED_YML);
  for (const [label, text] of [["ci.yml", gateText], ["room-regression-scheduled.yml", scheduledText]] as const) {
    assert.ok(!text.includes("secrets."), `${label} consumes secrets — deploy authority escaped the one workflow allowed to hold it (AC9(i)'s planted witness, red here)`);
    assert.ok(!/\b(rsync|ssh|scp)\b/.test(text), `${label} names a deploy verb — the authority lives in deploy.yml invoking deploy.sh, never inline (red here)`);
    // QA fix (Story 3.15): the 3.2 Never-list (byte-unchanged above) word-
    // matches git push/surge/rsync/... — it does NOT see the script-invocation
    // shape, and the planted `run: bash deploy/deploy.sh` (AC9(ii)) stayed
    // GREEN there. This leg carries the missing teeth: no gate-path workflow
    // may reference a deploy/** script path at all.
    assert.ok(!/deploy\/[A-Za-z0-9._/-]*\.sh/.test(text), `${label} invokes a deploy/** script — deploy authority lives ONLY in deploy.yml running deploy.sh (AC9(ii)'s planted "run: bash deploy/deploy.sh" witness, red here)`);
  }
  const named = new Set(["DROPLET_HOST", "DROPLET_USER", "DROPLET_SSH_KEY", "DROPLET_KNOWN_HOSTS"]);
  const refs = [...deployText.matchAll(/\bsecrets\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]!);
  assert.ok(refs.length > 0, "deploy.yml is the one workflow that consumes secrets (Decided 2 — ci.yml's reserved 'deploy is Story 3.15' is paid here and ONLY here)");
  for (const r of refs) {
    assert.ok(named.has(r), `deploy.yml consumes secrets.${r} — outside the four named droplet secrets (mutation: widen the authority, red here)`);
  }
  assert.match(deployText, /branches: \[main\]/, "the deploy workflow's push trigger is branch-filtered to main (mutation: strip the filter — AC9(iv)'s first net; the byte-pinned if above is the second — both must drift together for an off-main push to reach authority)");
});
