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
// orchestrator over the same gate scripts; and nothing pushes, deploys, or
// reaches a model — the cadence is pure repo machinery.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO = path.resolve(import.meta.dirname, "..");
const WORKFLOW = path.join(REPO, ".github", "workflows", "ci.yml");

function workflowText(): string {
  assert.ok(existsSync(WORKFLOW), "AD-20 cadence file exists (.github/workflows/ci.yml) — Story 3.2 lands it (mutation: delete the file and every pin below is moot — this leg reddens first)");
  return readFileSync(WORKFLOW, "utf8");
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
  const pkg = JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8")) as { engines: { node: string } };
  const engineMajor = /\d+/.exec(pkg.engines.node)?.[0];
  const wfNode = /node-version:\s*"?(\d+)/.exec(text)?.[1];
  assert.ok(engineMajor, "engines names a major");
  assert.equal(wfNode, engineMajor, `workflow Node ${wfNode} must equal engines major ${engineMajor} (mutation: bump engines alone and CI runs the wrong interpreter — red here)`);
});

test("every npm/node invocation in the YAML resolves to an existing script", () => {
  const text = workflowText();
  const pkg = JSON.parse(readFileSync(path.join(REPO, "package.json"), "utf8")) as { scripts: Record<string, string> };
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
  for (const gate of ["ci/manifest-lint.mjs", "ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/l1-gate.mjs", "ci/touched-games.mjs"]) {
    assert.ok(nodeInvocations.includes(gate), `the cadence must run ${gate} (AD-1/AD-12/AD-8/DW-80)`);
  }
  // sealed-check rides the build chain (package law), not a YAML step:
  assert.ok(pkg.scripts.build.includes("ci/sealed-check.mjs"), "npm run build chains the sealed gate");
  // Registry drift is a cadence leg too — the same command pair the story
  // loop runs, so a hand-edited generated/ tree cannot ship green (AD-9/
  // AD-18; Story 3.2 review).
  assert.match(text, /node tools\/gen-registry\.mjs/, "the cadence regenerates the registry (mutation: delete the registry-drift step — a hand-edited generated/ now ships green, and this pin reddens)");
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
// repo (hermetic: own temp dir, own commits, -c identities; no repo
// history, no global git config). This is the script-side half no text
// pin can see (the YAML-side half is pinned above).
test("executed glue: git diff BASE..HEAD, comma-joined, selects exactly the touched game through touched-games", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "ci-glue-"));
  const git = (...gitArgs: string[]) => execFileSync("git", ["-C", dir, ...gitArgs], { encoding: "utf8" });
  const id = ["-c", "user.email=ci-pin@invalid", "-c", "user.name=ci-pin"];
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
});

test("the contract-test skill stays a thin orchestrator over the gate scripts (AC6)", () => {
  const skillPath = path.join(REPO, ".claude", "skills", "contract-test", "SKILL.md");
  assert.ok(existsSync(skillPath), "the AC6 deliverable exists at .claude/skills/contract-test/SKILL.md (mutation: delete the file — the AC6 deliverable is gone and this leg reddens)");
  const skill = readFileSync(skillPath, "utf8");
  assert.match(skill, /^name:[ \t]*contract-test[ \t]*$/m, "the frontmatter slug is contract-test (mutation: rename the slug — the host never invokes the skill, red here)");
  for (const gate of ["ci/manifest-lint.mjs", "ci/lint-bans.mjs", "ci/depcheck.mjs", "ci/l1-gate.mjs", "ci/sealed-check.mjs"]) {
    assert.ok(skill.includes(gate), `the skill step list must name ${gate} — the gate ladder IS the contract (mutation: delete one step line and the skill silently skips that gate, red here)`);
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

test("cadence shape: push + PR triggers, the full ladder, and nothing that pushes/deploys/reaches a model", () => {
  const text = workflowText();
  assert.match(text, /^on:\n\s+push:\n\s+pull_request:/m, "per-push + PR cadence (AD-20) (mutation: scope push: to a branches: filter and feature-branch pushes — the ARC-* epic branches — stop gating entirely, red here)");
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
