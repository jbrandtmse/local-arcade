// Story 3.1 pinning: the L0 manifest schema gate (AD-12). One leg per I/O
// matrix row — valid seeded manifest green, id≠dir red, unknown key red (top
// and nested), controls.vocab≠1 red, missing manifest red, type/bound/enum/
// pattern reds — each red citing the dotted field path (the citation law).
// A real-repo-green leg keeps the shipped moon-patrol manifest honest, and a
// parity leg pins manifest ↔ tools/registry-list.json agreement on
// id/seed/controls so the two seeds of truth can't drift apart.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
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

test("parity: the moon-patrol manifest agrees with its tools/registry-list.json entry", () => {
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as Record<string, unknown>;
  const entries = JSON.parse(readFileSync(path.join(REPO, "tools", "registry-list.json"), "utf8")) as Array<Record<string, unknown>>;
  const entry = entries.find((e) => e.id === "moon-patrol");
  assert.ok(entry, "registry-list carries the moon-patrol entry");
  assert.equal(manifest.id, entry!.id, "id parity");
  assert.equal(manifest.seed, entry!.seed, "seed parity: the manifest and the provisional list agree — gen-registry still reads the LIST today (3.3 rewires it onto manifests), so this leg pins the two sources against drift until then (mutation: change one side and this equality reddens)");
  assert.deepEqual(manifest.controls, entry!.controls, "controls parity: same declared scheme in both files (mutation: rename a button on one side and the whole arcade's key-mapping law breaks here)");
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
