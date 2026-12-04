// Story 3.3 pinning: the AD-9 ledger validator — one leg per I/O matrix row
// and per defect class, all against mkdtemp fixture trees (arcade-ledger.json
// + games/<id>/manifest.json): green fixture exits 0 and names the winners;
// manifest tamper (content drift with no new row) redds citing gameId + hash
// mismatch; hand-inserted rows (seq gap, reversed seq, duplicate (gameId,
// revision), decreasing revision) redd with row-indexed citations; row-shape
// laws (exact key set, kebab id, op vocabulary, 64-hex manifestRef) each red;
// a `removed` winner is legal (no live manifest obligation); highest revision
// wins; a CRLF-materialized manifest validates green (the canonical-JSON hash
// is checkout-line-ending immune — the 3.2 fresh-check law); missing ledger =
// red (tamper posture, never vacuous green); EMPTY ledger = green with zero
// winners (the 1.1 empty-registry posture). The real-repo leg witnesses the
// append-tool bootstrap: moon-patrol is the single winner, hash matching.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dirname, "ledger-validate.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runAt(rootDir: string, extraArgs: string[] = []): RunResult {
  let result: RunResult;
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, "--root", rootDir, ...extraArgs], { encoding: "utf8" });
    result = { status: 0, stdout, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    result = { status: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
  // Fixture hygiene (registry-e2e.test.ts's law): a temp tree this suite
  // created is deleted after its run — every leg asserts only on the
  // captured stdout/stderr afterward; the REAL-repo witnesses stay untouched.
  if (path.resolve(rootDir) !== REPO) rmSync(rootDir, { recursive: true, force: true, maxRetries: 3 });
  return result;
}

// Local canonical-hash witness (independent of the tool under test: fixtures
// plant row hashes this suite computes itself, so a validator that computes
// its hash differently would false-red its own green legs).
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}
function refOf(doc: unknown): string {
  return createHash("sha256").update(JSON.stringify(canonicalize(doc)), "utf8").digest("hex");
}

function manifestJson(id: string, over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id,
    title: "Mini",
    originalYear: 1980,
    attribution: "fixture",
    cabinetType: "stand-up",
    seed: 4242,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
    ...over,
  };
}

interface RowFix {
  gameId: string;
  revision: number;
  op?: "registered" | "refurbished" | "removed";
  ref?: string; // default: refOf the on-disk manifest (manifest must exist)
  [key: string]: unknown; // extra keys land verbatim (shape-violation legs)
}

// fixtureLedger: writes <root>/arcade-ledger.json with seq dense from 1 and
// default refs from each game's on-disk manifest.
function fixtureLedger(rows: RowFix[], manifests: Record<string, Record<string, unknown>> = {}): string {
  const root = mkdtempSync(path.join(tmpdir(), "ledger-validate-"));
  for (const [id, doc] of Object.entries(manifests)) {
    mkdirSync(path.join(root, "games", id), { recursive: true });
    writeFileSync(path.join(root, "games", id, "manifest.json"), JSON.stringify(doc, null, 2));
  }
  const out = rows.map((r, i) => ({
    gameId: r.gameId,
    seq: r.seq ?? i + 1,
    revision: r.revision,
    manifestRef: r.ref ?? refOf(JSON.parse(readFileSync(path.join(root, "games", r.gameId, "manifest.json"), "utf8"))),
    op: r.op ?? "registered",
    ...Object.fromEntries(Object.entries(r).filter(([k]) => !["gameId", "seq", "revision", "ref", "manifestRef", "op"].includes(k))),
  }));
  writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify(out, null, 2) + "\n");
  return root;
}

test("green fixture: one registered row, exit 0, the report names the winner", () => {
  const root = fixtureLedger([{ gameId: "mini", revision: 1 }], { mini: manifestJson("mini") });
  const res = runAt(root);
  assert.equal(res.status, 0, `expected green, stderr:\n${res.stderr}(mutation: plant one defect below — tamper, seq gap, bad op — and the same run reddens; red legs follow)`);
  assert.match(res.stdout, /GREEN — 1 winner\(s\), 1 live: mini rev 1/, `the green report names winner + revision:\n${res.stdout}`);
});

// The append-tool bootstrap witness (real repo): moon-patrol registered via
// tools/ledger-append.mjs, never hand-written; hash matches the Manifest.
test("REAL repo: moon-patrol is the single live winner with a matching manifestRef", () => {
  const res = runAt(REPO);
  assert.equal(res.status, 0, `the real repo's ledger must validate green (mutation: edit games/moon-patrol/manifest.json content without a new row and the hash-match law reddens the build chain — the fixture tamper leg below is the executed witness):\n${res.stderr}`);
  // The bootstrap law is per-id, not repo-wide: moon-patrol is a live winner
  // with a matching hash. 3.9's proof-game registrations grow this file with
  // more winners and this leg must NOT false-red on that.
  // Story 3.10 re-anchor: moon-patrol is live at REV 2 — the first
  // production ride of 3.8's refurbish op put the second row on this id
  // (append-only, highest wins, AD-9); the rev-N constant rides the history.
  assert.match(res.stdout, /live: [^\n]*moon-patrol rev 2/, `moon-patrol is the live rev-2 winner:\n${res.stdout}`);
});

// Matrix row "manifest tamper": registered game, manifest content changed
// with no new row -> red citing the gameId and the hash mismatch.
test("manifest tamper (content drift, no new row) is red citing the gameId and both hashes (AD-9)", () => {
  const root = fixtureLedger([{ gameId: "mini", revision: 1 }], { mini: manifestJson("mini") });
  writeFileSync(path.join(root, "games", "mini", "manifest.json"), JSON.stringify(manifestJson("mini", { seed: 1999 }), null, 2));
  const res = runAt(root);
  assert.equal(res.status, 1, "a changed manifest without a new row must red (mutation: hash raw BYTES instead of canonical JSON and any re-format false-reds — the CRLF leg below reddens too; delete the hash check and this greens — red here)");
  assert.match(res.stderr, /row 0 \(mini\): manifestRef does not match sha256 of games\/mini\/manifest\.json canonical JSON/, `gameId + row index + mismatch cited:\n${res.stderr}`);
  assert.match(res.stderr, /row carries [0-9a-f]{64}, manifest hashes to [0-9a-f]{64}/, "both hashes in the citation (drift is a fact, not a mystery):\n" + res.stderr);
});

// Matrix row "hand-inserted ledger": non-monotonic seq, duplicate
// (gameId,revision) — which is also the split-winner shape — and a
// decreasing revision. Each red with row-indexed citations.
test("hand-inserted rows redden: seq gap, seq out of order, duplicate (gameId,revision), decreasing revision", () => {
  const hex = "0".repeat(64);
  const gap = fixtureLedger(
    [
      { gameId: "mini", revision: 1, ref: hex },
      { gameId: "mini", revision: 2, seq: 3, ref: hex },
    ],
    { mini: manifestJson("mini") },
  );
  const r1 = runAt(gap);
  assert.equal(r1.status, 1, "a seq gap is a deleted row in an append-only history (mutation: accept any strictly-increasing seq and a hand-deleted middle row validates green — the history lies — red here)");
  assert.match(r1.stderr, /arcade-ledger\.json row 1 \(mini\): seq must be exactly 2/, `row-indexed citation:\n${r1.stderr}`);

  const reversed = fixtureLedger(
    [
      { gameId: "mini", revision: 2, seq: 2, ref: hex },
      { gameId: "mini", revision: 1, seq: 1, ref: hex },
    ],
    { mini: manifestJson("mini") },
  );
  const r2 = runAt(reversed);
  assert.equal(r2.status, 1, "seq must start at 1 and be dense");
  assert.match(r2.stderr, /row 0 \(mini\): seq must be exactly 1/, `the first row cites row 0:\n${r2.stderr}`);

  const dupRev = fixtureLedger(
    [
      { gameId: "mini", revision: 1, ref: hex },
      { gameId: "mini", revision: 1, seq: 2, ref: hex }, // split winner: two rows at the same top revision
    ],
    { mini: manifestJson("mini") },
  );
  const r3 = runAt(dupRev);
  assert.equal(r3.status, 1, "one winner per id is an AD-9 law — equal revisions split it (mutation: let the last row win silently and two contradictory revisions become a coin flip — red here)");
  assert.match(r3.stderr, /row 1 \(mini\): duplicate \(gameId, revision\) 1/, `duplicate cited with row index:\n${r3.stderr}`);

  const decreasing = fixtureLedger(
    [
      { gameId: "mini", revision: 5, ref: hex },
      { gameId: "mini", revision: 2, seq: 2, ref: hex },
    ],
    { mini: manifestJson("mini") },
  );
  const r4 = runAt(decreasing);
  assert.equal(r4.status, 1, "revision must strictly increase per id");
  assert.match(r4.stderr, /row 1 \(mini\): revision must strictly increase per id/, `decreasing revision cited:\n${r4.stderr}`);
});

test("row-shape laws each red, citing the row index: unknown key, missing key, bad op, short manifestRef, bad kebab id, non-object row", () => {
  const hex = "0".repeat(64);
  const badRow = (over: Record<string, unknown>, drop?: string) => {
    const root = mkdtempSync(path.join(tmpdir(), "ledger-validate-shape-"));
    mkdirSync(path.join(root, "games", "mini"), { recursive: true });
    writeFileSync(path.join(root, "games", "mini", "manifest.json"), JSON.stringify(manifestJson("mini"), null, 2));
    const row: Record<string, unknown> = { gameId: "mini", seq: 1, revision: 1, manifestRef: hex, op: "registered", ...over };
    if (drop) delete row[drop];
    writeFileSync(path.join(root, "arcade-ledger.json"), JSON.stringify([row], null, 2) + "\n");
    return root;
  };
  const unknown = runAt(badRow({ tampered: true }));
  assert.equal(unknown.status, 1, "ledger rows carry exactly the AD-9 key set (mutation: accept extra fields and planted per-row junk rides the build unexamined)");
  assert.match(unknown.stderr, /arcade-ledger\.json row 0: unknown row field "tampered"/, `unknown key cited (row-indexed, the gen-registry entry-indexed law's ledger edition):\n${unknown.stderr}`);
  const missing = runAt(badRow({}, "op"));
  assert.equal(missing.status, 1, "every AD-9 key is required");
  assert.match(missing.stderr, /missing row field "op"/, `missing key cited:\n${missing.stderr}`);

  const badOp = runAt(badRow({ op: "decommissioned" }));
  assert.equal(badOp.status, 1, "op ∈ registered|refurbished|removed — the vocabulary is pinned (mutation: accept any string and 3.8's flows arrive with no grammar to bind)");
  assert.match(badOp.stderr, /op must be one of: registered, refurbished, removed/, `op vocabulary cited:\n${badOp.stderr}`);

  const shortRef = runAt(badRow({ manifestRef: "abc" }));
  assert.equal(shortRef.status, 1, "manifestRef is a sha256 hex — 64 chars");
  assert.match(shortRef.stderr, /manifestRef must be a 64-char lowercase-hex sha256/, `manifestRef shape cited:\n${shortRef.stderr}`);

  const badId = runAt(badRow({ gameId: "Mini_Patrol" }));
  assert.equal(badId.status, 1, "gameId kebab law (AD-9/AD-12 id stability)");
  assert.match(badId.stderr, /gameId must be kebab-case/, `kebab citation:\n${badId.stderr}`);

  const badType = runAt(badRow({ gameId: 7 }));
  assert.equal(badType.status, 1, "a non-string gameId reddens the row-shape law cleanly, never as a crash");
  assert.match(badType.stderr, /gameId must be kebab-case/, `the kebab citation still lands:\n${badType.stderr}`);
  assert.ok(!badType.stderr.includes("TypeError"), `the winner manifest-obligation loop skips non-string ids instead of walking them into path.join (mutation: delete the typeof guard in tools/ledger-validate.mjs's winner loop and this clean citation becomes a TypeError stack — red here):\n${badType.stderr}`);

  const root = mkdtempSync(path.join(tmpdir(), "ledger-validate-nonobj-"));
  writeFileSync(path.join(root, "arcade-ledger.json"), '[ "not-a-row" ]');
  const nonObj = runAt(root);
  assert.equal(nonObj.status, 1, "a bare string row must red, not crash or skip");
  assert.match(nonObj.stderr, /row 0: each ledger row must be a JSON object/, `row-shape citation:\n${nonObj.stderr}`);
});

// AD-9/AD-11: `removed` is legal in the vocabulary today (the FLOWS land at
// 3.8); the validator stays green and the id carries no live obligation —
// the manifest may be gone. The registry omission is pinned in
// gen-registry.test.ts (the room-presence seam).
test("a `removed` winner validates green with no live manifest obligation", () => {
  const root = fixtureLedger(
    [
      { gameId: "mini", revision: 1 },
      { gameId: "mini", revision: 2, op: "removed", ref: "f".repeat(64) }, // arbitrary ref legal: no obligation to check
    ],
    { mini: manifestJson("mini") },
  );
  rmSync(path.join(root, "games", "mini", "manifest.json")); // the refurbish-era manifest is gone
  const res = runAt(root);
  assert.equal(res.status, 0, `removed winner stays green (mutation: demand a manifest for removed rows and 3.8's de-registration flow can never validate — red here):\n${res.stderr}`);
  assert.match(res.stdout, /1 winner\(s\), 0 live: none/, `the report counts the winner as not-live:\n${res.stdout}`);
});

test("the highest revision wins at validation: a stale rev1 row hash is not checked, the rev2 winner is", () => {
  const root = fixtureLedger(
    [
      { gameId: "mini", revision: 1, op: "registered", ref: "0".repeat(64) }, // rev1's manifest is long gone — its stale ref must NOT be checked
      { gameId: "mini", revision: 2, op: "refurbished" }, // ref defaults to the on-disk manifest
    ],
    { mini: manifestJson("mini") },
  );
  const res = runAt(root);
  assert.equal(res.status, 0, `only the winner row carries a manifest obligation (mutation: hash-check EVERY row and a refurbish history reds on its historical rows — red here):\n${res.stderr}`);
  assert.match(res.stdout, /mini rev 2/, "the winner is the highest revision (QA mutation: drop the winner-replacement in validateLedger's higher-revision branch so the FIRST row wins — the stale rev1 row's planted bogus ref becomes the winner and its manifest hash fails, this leg reds, and the gen-registry highest-wins emission leg reddens with it; observed red here, reverted, tree byte-identical):\n" + res.stdout);
});

// Story 3.8 (DW-86): the op-history TIE — a `refurbished`/`removed` row
// requires the id STANDING at its moment. Without the tie, a refurbished
// row for a not-standing id falls through layoutRoom's fill scan and
// claims a FRESH slot: relocation smuggled through op history, which
// AD-9 (same id, SAME slot) and AD-10 (never-move) forbid outright. This
// is the build-tier pin (the layout-lint and append tiers mirror it).
// Witness 1: delete the standing tie from validateLedger and the
// refurbish-first fixture below reddens.
test("a planted refurbish-first history reddens citing the op-history tie with seq and gameId (DW-86)", () => {
  const root = fixtureLedger([{ gameId: "mini", revision: 1, op: "refurbished" }], { mini: manifestJson("mini") });
  const res = runAt(root);
  assert.equal(res.status, 1, "a refurbish of a never-registered id is red (mutation: delete the validator's standing tie and this planted history validates GREEN — the build consumes it, layoutRoom fills a fresh slot for the refurbish, and DW-86's relocation walks back in, red here)");
  assert.ok(res.stderr.includes("row 0 (mini)"), `the citation is row-indexed and names the gameId:\n${res.stderr}`);
  assert.ok(res.stderr.includes("seq 1"), `the citation names the offending seq:\n${res.stderr}`);
  assert.ok(res.stderr.includes("op-history tie — DW-86"), `the refusal names the tie law:\n${res.stderr}`);
  // QA anti-vacuity (Story 3.8 gap b): the planted row must be the ONLY law
  // break — a pile of shape errors would let the tie citation hide among
  // unrelated reds and the leg would prove only that SOMETHING is wrong.
  // (mutation: add an unknown field to the planted row (`tampered: true` via
  // the RowFix spread) and the count reds at 2 — the tie still fires, but the
  // fixture stops being a single-defect witness; observed red, restored
  // byte-identical)
  assert.match(res.stderr, /1 ledger violation\(s\)/, "the planted refurbish-first row is the only law break — the tie red stands alone");
});

test("a removed row for an id that never stood reddens with the same tie", () => {
  const root = fixtureLedger([{ gameId: "ghost", revision: 1, op: "removed", ref: "f".repeat(64) }], {});
  const res = runAt(root);
  assert.equal(res.status, 1, "removing an absent id is red, symmetric with refurbish");
  assert.ok(res.stderr.includes("row 0 (ghost)") && res.stderr.includes("op-history tie — DW-86"), `tie citation:\n${res.stderr}`);
});

test("a refurbish AFTER a removed row reddens — a departed id does not stand", () => {
  const root = fixtureLedger(
    [
      { gameId: "mini", revision: 1 },
      { gameId: "mini", revision: 2, op: "removed", ref: "f".repeat(64) },
      { gameId: "mini", revision: 3, op: "refurbished" }, // the smuggling attempt: reland via refurbish
    ],
    { mini: manifestJson("mini") },
  );
  const res = runAt(root);
  assert.equal(res.status, 1, "refurbishing a departed id is red — a NEW admission needs a registered row");
  assert.ok(res.stderr.includes("row 2 (mini)") && res.stderr.includes("op-history tie — DW-86"), `the third row carries the tie citation:\n${res.stderr}`);
});

// The green-side mirror of the tie: the legitimate lifecycle history stays
// green — refurbish of a STANDING id (same-slot law, AC1 continuity) and a
// registered row after a removal (the freed slot is reclaimed through fill,
// never through op history — the matrix's re-register-after-removed row).
test("the tie's green halves: refurbish-of-standing and registered-after-removed validate green", () => {
  const root = fixtureLedger(
    [
      { gameId: "mini", revision: 1, op: "registered", ref: "0".repeat(64) }, // stale historical ref: not the winner, never checked
      { gameId: "mini", revision: 2, op: "refurbished" },
      { gameId: "mini", revision: 3, op: "removed", ref: "f".repeat(64) },
      { gameId: "mini", revision: 4 }, // re-registration: legal, the id stands again
    ],
    { mini: manifestJson("mini") },
  );
  const res = runAt(root);
  assert.equal(res.status, 0, `a full lifecycle history validates (mutation: require EVERY row's manifest to match on-disk bytes and refurbish-era rows red on their historical refs — lifecycle can never land, red here):\n${res.stderr}`);
  assert.match(res.stdout, /mini rev 4/, "the winner is the re-registration");
});

// The 3.2 fresh-check lesson made executable at the ledger seam: the hash is
// content-addressed, checkout-line-ending immune.
test("a CRLF-materialized manifest validates green — the canonical-JSON hash is EOL immune", () => {
  const root = fixtureLedger([{ gameId: "mini", revision: 1 }], { mini: manifestJson("mini") });
  const manifestPath = path.join(root, "games", "mini", "manifest.json");
  const lf = readFileSync(manifestPath, "utf8");
  writeFileSync(manifestPath, lf.replace(/\n/g, "\r\n")); // simulate a core.autocrlf=true checkout
  const res = runAt(root);
  assert.equal(res.status, 0, `hash over canonical JSON survives CRLF bytes (mutation: hash the raw file BYTES and this fixture redds on checkout posture alone — a false-red the hermeticity law forbids, red here):\n${res.stderr}`);
});

test("a missing ledger is RED with a citation — build tamper posture, never a vacuous green", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ledger-validate-nofile-"));
  mkdirSync(path.join(root, "games", "mini"), { recursive: true });
  writeFileSync(path.join(root, "games", "mini", "manifest.json"), JSON.stringify(manifestJson("mini"), null, 2));
  const res = runAt(root);
  assert.equal(res.status, 1, "a root with no arcade-ledger.json validated NOTHING — exit-0 would be vacuous green (QA mutation: delete the existsSync tamper-posture guard so a missing file falls through to the JSON reader — the citation loses its tamper wording and this leg's citation match reddens (the gen-registry missing-ledger leg reddens too); observed red here, reverted, tree byte-identical)");
  assert.match(res.stderr, /arcade-ledger\.json: no ledger file at the repo root/);
});

test("an EMPTY ledger ([]) validates green with zero winners — the 1.1 empty-registry posture", () => {
  const root = mkdtempSync(path.join(tmpdir(), "ledger-validate-empty-"));
  writeFileSync(path.join(root, "arcade-ledger.json"), "[]");
  const res = runAt(root);
  assert.equal(res.status, 0, `the bootstrap posture: a root that has registered nothing yet is honest, not tampered (mutation: red an empty ledger and the pre-bootstrap repo — and any legitimately empty arcade — cannot build, red here):\n${res.stderr}`);
  assert.match(res.stdout, /GREEN — 0 winner\(s\), 0 live: none/, `the empty winner set is named, not silently passed:\n${res.stdout}`);
});

test("a ledger that is not JSON, and JSON that is not an array, are red at the file level", () => {
  const broken = mkdtempSync(path.join(tmpdir(), "ledger-validate-broken-"));
  writeFileSync(path.join(broken, "arcade-ledger.json"), "{ not json");
  const r1 = runAt(broken);
  assert.equal(r1.status, 1, "a half-written ledger must red, not crash (mutation: delete the try/catch and the script dies on a SyntaxError stack without the AD-9 citation)");
  assert.match(r1.stderr, /not valid JSON/);
  const shaped = mkdtempSync(path.join(tmpdir(), "ledger-validate-shaped-"));
  writeFileSync(path.join(shaped, "arcade-ledger.json"), '{"rows": []}');
  const r2 = runAt(shaped);
  assert.equal(r2.status, 1, "an object wrapper is not a ledger (mutation: read data.rows and the hand-wrapped tamper greens — red here)");
  assert.match(r2.stderr, /ledger must be a JSON array of rows/);
});

test("a live winner with a missing or unparseable manifest is red citing the obligation", () => {
  const noManifest = fixtureLedger([{ gameId: "mini", revision: 1, ref: "0".repeat(64) }]);
  const r1 = runAt(noManifest);
  assert.equal(r1.status, 1, "a registered winner without its Manifest is drift of the worst kind (mutation: skip missing manifests and seedless games boot with invented seeds — the AD-9 sole-source law dies, red here)");
  assert.match(r1.stderr, /live winner has no games\/mini\/manifest\.json/);
  const brokenManifest = fixtureLedger([{ gameId: "mini", revision: 1, ref: "0".repeat(64) }], { mini: manifestJson("mini") });
  writeFileSync(path.join(brokenManifest, "games", "mini", "manifest.json"), "{ oops");
  const r2 = runAt(brokenManifest);
  assert.equal(r2.status, 1, "an unparseable winner manifest must red, not crash");
  assert.match(r2.stderr, /manifest\.json is not valid JSON/);
});

// The CLI self-guard must survive a junction/symlinked invocation path:
// Node resolves import.meta.url through the real path, so an invoked path
// that reaches this file via a link would NOT match a raw-path comparison —
// and a skipped main() exits 0 having validated NOTHING: the vacuous green
// this tool exists to refuse (AD-9 tamper posture).
test("invoked through a linked (junction/symlink) path, the CLI still runs and reports — never a silent exit-0", () => {
  const root = fixtureLedger([{ gameId: "mini", revision: 1 }], { mini: manifestJson("mini") });
  const linkDir = mkdtempSync(path.join(tmpdir(), "ledger-validate-link-"));
  const link = path.join(linkDir, "tools-link");
  let res: RunResult;
  try {
    symlinkSync(path.dirname(SCRIPT), link, "junction");
    try {
      const stdout = execFileSync(process.execPath, [path.join(link, "ledger-validate.mjs"), "--root", root], { encoding: "utf8" });
      res = { status: 0, stdout, stderr: "" };
    } catch (err) {
      const e = err as { status?: number; stdout?: string; stderr?: string };
      res = { status: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
    }
  } finally {
    rmSync(linkDir, { recursive: true, force: true, maxRetries: 3 });
    rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
  assert.equal(res.status, 0, `the linked invocation must run the validator, not fall off the self-guard:\n${res.stderr}`);
  assert.match(res.stdout, /GREEN — 1 winner\(s\), 1 live: mini rev 1/, `exit 0 with an empty report is the vacuous green this leg pins against — the tamper gate validated nothing on a linked checkout (mutation: revert the guard to pathToFileURL(path.resolve(process.argv[1])) — no realpathSync — and this leg greens open: exit 0, no report; with the guard the run reports and greens; observed red here, fixed, reverted the mutation, tree byte-identical):\n${res.stdout}`);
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
  assert.equal(status, 2, "usage error, a distinct exit from a ledger red (mutation: delete the guard and the script dies on path.resolve(undefined) with a stack trace, exit 1)");
  assert.match(stderr, /--root requires a value/, `usage line cited:\n${stderr}`);
});
