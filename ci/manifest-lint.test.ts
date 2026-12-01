// Story 3.1 pinning: the L0 manifest schema gate (AD-12). One leg per I/O
// matrix row — valid seeded manifest green, id≠dir red, unknown key red (top
// and nested), controls.vocab≠1 red, missing manifest red, type/bound/enum/
// pattern reds — each red citing the dotted field path (the citation law).
// A real-repo-green leg keeps the shipped moon-patrol manifest honest, and a
// parity leg pins manifest ↔ generated/game-registry.ts agreement on
// id/seed/controls so the derived entry can't drift from its source.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dirname, "manifest-lint.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

interface RunResult {
  status: number;
  stderr: string;
}

function runAt(rootDir: string): RunResult {
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", rootDir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    return { status: e.status ?? 1, stderr: e.stderr ?? "" };
  }
}

// Fixture tree: <tmp>/games/<id>/manifest.json (manifest-lint walks only the
// manifest — no sim/presentation needed for the schema legs).
function fixtureRoot(manifests: Record<string, unknown> | undefined, dirs: string[] = []): string {
  const root = mkdtempSync(path.join(tmpdir(), "manifest-lint-"));
  for (const [id, doc] of Object.entries(manifests ?? {})) {
    const dir = path.join(root, "games", id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(doc, null, 2));
  }
  for (const id of dirs) {
    mkdirSync(path.join(root, "games", id), { recursive: true });
  }
  return root;
}

const VALID = {
  id: "sample-game",
  title: "Sample Game",
  originalYear: 1984,
  attribution: "authored for the arcade by the build-time pipeline",
  cabinetType: "stand-up",
  seed: 4242,
  busy: 0.5,
  controls: { vocab: 1, axes: ["move"], buttons: ["start", "fire"], aim: [] },
  scoreHigherIsBetter: true,
  rulesText: "assets/rules.txt",
  buildRef: "0123456789abcdef0123456789abcdef01234567",
};

test("a valid seeded manifest passes the schema gate", () => {
  const res = runAt(fixtureRoot({ "sample-game": VALID }));
  assert.equal(res.status, 0, `expected green, stderr:\n${res.stderr}(mutation: delete any required field from this fixture and the same run reddens citing that field path)`);
});

test("the real repo is green: every game directory carries a valid manifest", () => {
  let res: RunResult;
  try {
    execFileSync(process.execPath, [SCRIPT], { cwd: REPO, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    res = { status: 0, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    res = { status: e.status ?? 1, stderr: e.stderr ?? "" };
  }
  assert.equal(res.status, 0, `the shipped moon-patrol manifest must stay green (mutation: corrupt its seed to a string and this leg reddens with a seed: citation)`);
});

test("id not equal to the directory name is red, citing the id field path", () => {
  const res = runAt(fixtureRoot({ "wrong-dir": { ...VALID, id: "sample-game" } }));
  assert.equal(res.status, 1, "AD-9/AD-12 id = dir name law");
  assert.match(
    res.stderr,
    /games[/\\]wrong-dir[/\\]manifest\.json: id: id must equal the game directory name "wrong-dir", got "sample-game"/,
    `citation names the file AND the dotted field path (mutation: make id equal the dir name and the run goes green):\n${res.stderr}`,
  );
});

test("unknown keys are red at every object level, citing the full field path", () => {
  const doc = {
    ...VALID,
    extraField: 1,
    controls: { ...VALID.controls, spinners: ["paddle"] },
  };
  const res = runAt(fixtureRoot({ "sample-game": doc }));
  assert.equal(res.status, 1);
  assert.match(res.stderr, /: extraField: unknown key "extraField" \(known: /, "top-level unknown key");
  assert.match(res.stderr, /: controls\.spinners: unknown key "spinners" \(known: /, "nested unknown key cites the nested path (mutation: drop either unknown key and its citation disappears)");
});

test("controls.vocab other than 1 is red, citing controls.vocab", () => {
  const res = runAt(fixtureRoot({ "sample-game": { ...VALID, controls: { ...VALID.controls, vocab: 2 } } }));
  assert.equal(res.status, 1);
  assert.match(
    res.stderr,
    /: controls\.vocab: must be exactly 1 /,
    `the vocabulary is pinned at 1; a bump adds a schema row, never retypes this one (mutation: vocab back to 1 and the leg greens):\n${res.stderr}`,
  );
});

test("a game directory without manifest.json is red", () => {
  const res = runAt(fixtureRoot({ "sample-game": VALID }, ["ghost-game"]));
  assert.equal(res.status, 1);
  assert.match(
    res.stderr,
    /games\/ghost-game: no manifest\.json \(every game directory carries one, written against ci\/manifest-schema\.json; AD-12\)/,
    `AD-12: the manifest is the game's registration, no opt-out (mutation: remove ghost-game from the fixture and the run greens):\n${res.stderr}`,
  );
});

test("type, bound, enum, and pattern violations each cite their field path", () => {
  const doc = {
    ...VALID,
    seed: "1982", // string where integer is declared
    busy: 1.5, // out of [0, 1]
    cabinetType: "cocktail", // outside the stand-up|sit-down|pinball enum
    buildRef: "deadbeef", // not a full 40-hex commit SHA
    controls: { ...VALID.controls, axes: ["Move!", 7] },
  };
  const res = runAt(fixtureRoot({ "sample-game": doc }));
  assert.equal(res.status, 1);
  for (const re of [
    /: seed: must be an integer, got "1982"/,
    /: busy: must be in \[0, 1\], got 1\.5/,
    /: cabinetType: must be one of: stand-up, sit-down, pinball \(got "cocktail"\)/,
    /: buildRef: must match the commit pattern/,
    /: controls\.axes\[0\]: must match the slot pattern, got "Move!"/,
    /: controls\.axes\[1\]: must be a string, got 7/,
  ]) {
    assert.match(res.stderr, re, `citation ${re} missing:\n${res.stderr}`);
  }
  assert.match(res.stderr, /manifest-lint: \d+ manifest schema violation\(s\) \(AD-12\)/, "the summary counts the violations (mutation: fix all six and the summary line disappears)");
});

test("asset paths that traverse upward are red, citing the field path", () => {
  const res = runAt(fixtureRoot({ "sample-game": { ...VALID, rulesText: "assets/../outside.txt" } }));
  assert.equal(res.status, 1, "AD-12: an asset path stays inside the game directory");
  assert.match(
    res.stderr,
    /: rulesText: asset paths stay inside the game directory \(no "\.\." segment\), got "assets\/\.\.\/outside\.txt"/,
    `the assetPath character class admits dots, so the segment check owns the no-escape half of the law (mutation: delete the ".."-segment check from manifest-lint.mjs and this run exits 0 — red here):\n${res.stderr}`,
  );
});

test("a root without a games/ directory is red — the gate never green-passes nothing", () => {
  const root = mkdtempSync(path.join(tmpdir(), "manifest-lint-nogames-"));
  const res = runAt(root);
  assert.equal(res.status, 1, "a walk that validated NOTHING must not exit 0");
  assert.match(
    res.stderr,
    /games\/: no games\/ directory/,
    `the missing walk root is cited (mutation: delete the else-leg from manifest-lint.mjs and this run exits 0 — a vacuous green):\n${res.stderr}`,
  );
});

test("a root whose games/ exists but holds no game directories is red — the empty case of the anti-vacuous-green law", () => {
  const root = mkdtempSync(path.join(tmpdir(), "manifest-lint-emptygames-"));
  mkdirSync(path.join(root, "games"), { recursive: true });
  const res = runAt(root);
  assert.equal(res.status, 1, "an existing-but-empty games/ validated NOTHING either");
  assert.match(
    res.stderr,
    /games\/: no game directories under/,
    `the empty walk root is cited (mutation: delete the empty-games push from manifest-lint.mjs and this run exits 0 — a vacuous green):\n${res.stderr}`,
  );
});

test("--root without a value exits 2 with a usage error, not a crash", () => {
  let status = 0;
  let stderr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    status = e.status ?? 1;
    stderr = e.stderr ?? "";
  }
  assert.equal(status, 2, "usage error, a distinct exit from a schema red (mutation: delete the --root guard and the script dies on path.resolve(undefined) with a stack trace, exit 1)");
  assert.match(stderr, /--root requires a value/, `usage line cited:\n${stderr}`);
});

// Story 3.2: --game narrows the walk to one game directory (the touched-game
// CI leg). A --game naming no game validated NOTHING — the same anti-vacuous
// law as a missing games/ root (red, exit 1, not green); a --game with no
// value is a usage error (exit 2). Mirrors ci/lint-bans.mjs's posture.
function runAtArgs(rootDir: string, extraArgs: string[]): RunResult {
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", rootDir, ...extraArgs], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    return { status: e.status ?? 1, stderr: e.stderr ?? "" };
  }
}

test("--game <id> scopes the walk to one game; unknown id is red NOTHING; missing value exits 2", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "manifest-lint-game-"));
  mkdirSync(path.join(dir, "games", "alpha"), { recursive: true });
  writeFileSync(path.join(dir, "games", "alpha", "manifest.json"), JSON.stringify({ ...VALID, id: "alpha" }, null, 2));
  mkdirSync(path.join(dir, "games", "beta"), { recursive: true });
  writeFileSync(path.join(dir, "games", "beta", "manifest.json"), JSON.stringify({ ...VALID, id: "WRONG-ID" }, null, 2));
  // scoped run over the good game is green (mutation: drop the --game continue
  // in manifest-lint.mjs and the bad sibling id≠dir manifest reddens — red here):
  const scoped = runAtArgs(dir, ["--game", "alpha"]);
  assert.equal(scoped.status, 0, `--game alpha must skip the bad sibling:\n${scoped.stderr}`);
  const scopedBad = runAtArgs(dir, ["--game", "beta"]);
  assert.equal(scopedBad.status, 1);
  assert.match(scopedBad.stderr, /games[/\\]beta[/\\]manifest\.json.*id/, "the bad game's id is cited");
  const unknown = runAtArgs(dir, ["--game", "nosuch"]);
  assert.equal(unknown.status, 1, `a --game naming no game validated NOTHING — red (mutation: treat a missing game dir as an empty scope and this exits 0):\n${unknown.stderr}`);
  assert.match(unknown.stderr, /no games\/nosuch\//, "the unknown game id is cited");
  let usage = 0;
  let usageErr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", dir, "--game"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    usage = e.status ?? 1;
    usageErr = e.stderr ?? "";
  }
  assert.equal(usage, 2, `--game without a value is a usage error, distinct from a schema red (mutation: default onlyGame past the missing value and the whole tree is scanned unscoped, exit 1):\n${usageErr}`);
  assert.match(usageErr, /--game requires a value/, "the usage line is cited");
});

// QA (Story 3.1 gap-hunt): five unpinned halves of the schema law. (1) The
// one OPTIONAL field: no fixture carried presentationOnly, so the gate could
// have reddened museum-class games (or accepted a mistyped flag) unnoticed.
// (2) The nonEmpty law: no fixture carried an empty required string. (3) The
// duplicate-slot law: the seen-set never ran. (4) The file-level JSON-shape
// law: a half-written manifest and a JSON array manifest had no witness.
// (5) rulesText existence + the <=10-line law: the gates validate the path
// SHAPE only - no tier resolved the path against the filesystem.
test("QA: presentationOnly is the one optional field - accepted when present, red when mistyped", () => {
  const present = runAt(fixtureRoot({ "sample-game": { ...VALID, presentationOnly: true } }));
  assert.equal(
    present.status,
    0,
    `AD-8 museum-class games carry presentationOnly; the gate must accept it (mutation: delete presentationOnly from ci/manifest-schema.json fields and this fixture reddens as an unknown key - no other leg carries the field, so the optional-field branch walks free):\n${present.stderr}`,
  );
  const mistyped = runAt(fixtureRoot({ "sample-game": { ...VALID, presentationOnly: "yes" } }));
  assert.equal(mistyped.status, 1);
  assert.match(mistyped.stderr, /: presentationOnly: must be a boolean, got "yes"/, "an optional field's type law is as binding as a required one's");
});

test("QA: empty title/attribution trip the nonEmpty law, citing each field path", () => {
  const res = runAt(fixtureRoot({ "sample-game": { ...VALID, title: "", attribution: "" } }));
  assert.equal(res.status, 1);
  assert.match(res.stderr, /: title: must not be empty/, "title nonEmpty citation");
  assert.match(res.stderr, /: attribution: must not be empty/, "attribution nonEmpty citation (AD-12 provenance is required content, not just a key)");
  assert.match(res.stderr, /manifest-lint: 2 manifest schema violation\(s\)/, "both citations count (mutation: delete the nonEmpty branch from checkScalar and this run exits 0 - no other leg carries an empty string)");
});

test("QA: a duplicate slot in a declared list is red, citing the duplicate's index", () => {
  const res = runAt(fixtureRoot({ "sample-game": { ...VALID, controls: { ...VALID.controls, buttons: ["start", "fire", "fire"] } } }));
  assert.equal(res.status, 1);
  assert.match(res.stderr, /: controls\.buttons\[2\]: duplicate slot "fire"/, `a slot declared twice is a scheme that lies about its size (mutation: delete the seen-set check in checkStringArray and this run exits 0 - the duplicate law has no other witness)`);
});

test("QA: a manifest that is not valid JSON, and valid JSON that is not an object, are red at the file level", () => {
  const root = mkdtempSync(path.join(tmpdir(), "manifest-lint-badjson-"));
  for (const [id, body] of [["broken", "{ oops"], ["shaped", "[]"]]) {
    const dir = path.join(root, "games", id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, "manifest.json"), body);
  }
  const res = runAt(root);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /games[/\\]broken[/\\]manifest\.json: not valid JSON: /, "a half-written manifest cites the file and the parse failure (mutation: delete the try/catch and the script dies on a SyntaxError stack instead of citing - no citation, red)");
  assert.match(res.stderr, /games[/\\]shaped[/\\]manifest\.json: manifest must be a JSON object/, "a JSON array is not a manifest (mutation: delete the isPlainObject guard and the array cascades eleven missing-required citations - this file-level citation is absent, red)");
  assert.match(res.stderr, /manifest-lint: 2 manifest schema violation\(s\)/, "one violation per bad file, not a cascade");
});

test("QA: the manifest's rulesText asset exists on disk and stays within the 10-line law", () => {
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as { rulesText: string };
  const asset = path.join(REPO, "games", "moon-patrol", manifest.rulesText);
  const lines = readFileSync(asset, "utf8").split(/\r?\n/).filter((l) => l.trim() !== "");
  assert.ok(lines.length > 0, "rulesText resolves to a non-empty asset (3.5's Instruction Cards read these bytes; 3.1 shipped them)");
  assert.ok(lines.length <= 10, `the spec's law: at most 10 short diegetic lines, got ${lines.length} (mutation: rename the asset file and no shipped gate reddens - manifest-lint validates the path SHAPE only; this read is the existence witness)`);
});

test("parity: the moon-patrol manifest agrees with its generated/game-registry.ts entry", () => {
  // Story 3.3 re-anchor: the registry-list input is gone — the Manifest (via
  // its arcade-ledger.json winner row) is the generator's only input, and
  // generated/game-registry.ts is the derived artifact. This leg re-checks
  // the committed derivation against its source without running the
  // generator (the drift gate does that in the loop commands).
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as Record<string, unknown>;
  const registryText = readFileSync(path.join(REPO, "generated", "game-registry.ts"), "utf8");
  assert.ok(registryText.includes(`id: "moon-patrol"`), "the generated registry carries the moon-patrol entry");
  assert.ok(registryText.includes(`seed: ${String(manifest.seed)},`), "seed parity: the entry's seed is the Manifest's — the Manifest is the sole seed source (AD-9; mutation: change one side and this containment reddens; the generator's own legs pin the emission law)");
  const c = manifest.controls as { vocab: number; axes: string[]; buttons: string[]; aim: string[] };
  const controlsText = JSON.stringify({ vocab: c.vocab, axes: c.axes, buttons: c.buttons, aim: c.aim });
  assert.ok(registryText.includes(`controls: ${controlsText}`), `controls parity: the entry embeds the Manifest's declared scheme verbatim (mutation: rename a button on either side and the whole arcade's key-mapping law breaks here):\n${controlsText}`);
  // The spec-pinned manifest content (AD-12 required fields):
  assert.equal(manifest.title, "Moon Patrol");
  assert.equal(manifest.originalYear, 1982);
  assert.equal(manifest.cabinetType, "stand-up");
  assert.equal(manifest.busy, 0.5);
  assert.equal(manifest.scoreHigherIsBetter, true);
  assert.equal(manifest.rulesText, "assets/rules.txt");
  assert.ok(typeof manifest.attribution === "string" && manifest.attribution.length > 0, "attribution is required and non-empty");
  assert.equal(
    manifest.buildRef,
    "15749fb2b81e4bc33df8577a6ed1af08d393ec1c",
    "buildRef is the introducing commit of games/moon-patrol/ (AD-11; derived via `git log --reverse -- games/moon-patrol/` at authoring time — mutation: change this constant or the manifest and they drift apart)",
  );
});

// QA (Story 3.3) — the metadata skill's acceptance step, executed: the skill
// is text-tier until an executed host drives it (3.9), but its acceptance
// command is a machine artifact. Extracted from SKILL.md verbatim and run
// from the authored root (no --root — the skill's cwd posture), it pins the
// skill↔gate CLI contract: the quoted script exists, the quoted flags are
// sufficient, and a valid authored Manifest greens it. Hermetic: own temp
// tree, removed in finally.
test("QA: the metadata skill's acceptance command is an executable invocation of this gate from the authored root", () => {
  const skill = readFileSync(path.join(REPO, ".claude", "skills", "metadata", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const m = /`node\s+(\S+)\s+(--\S+)\s+(<game-id>)`/.exec(skill);
  assert.ok(m, "the skill quotes its acceptance command as `node <script> --<flag> <game-id>` (mutation: restyle the acceptance line and the host-facing contract becomes unextractable — red here)");
  const [, scriptRel, flag, placeholder] = m;
  assert.equal(scriptRel, "ci/manifest-lint.mjs", "the acceptance step names THIS gate, path verbatim (mutation: rename the script in the skill and the acceptance becomes a wish — this pin reddens, red here)");
  assert.equal(flag, "--game", "the acceptance scopes to the authored game via --game (mutation: drop the scoping flag and acceptance silently walks (and reddens on) other games' manifests — red here)");
  assert.equal(placeholder, "<game-id>", "the placeholder is the game id — the skill authors for one game (mutation: hardcode an id and the skill stops being a thin per-game orchestrator, red here)");
  const root = fixtureRoot({ [VALID.id as string]: VALID });
  try {
    let status = 0;
    let stderr = "";
    try {
      execFileSync(process.execPath, [path.join(REPO, scriptRel), flag, VALID.id as string], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    } catch (err) {
      const e = err as { status?: number; stderr?: string };
      status = e.status ?? 1;
      stderr = e.stderr ?? "";
    }
    assert.equal(status, 0, `the skill's acceptance command, run from the authored root, must green a valid Manifest:\n${stderr}`);
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
});
