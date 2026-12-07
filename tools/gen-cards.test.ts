// Story 3.5 (FR-9/AD-11/AD-9/DW-78): the Instruction Card generator tested —
// real-repo emission VALUE pins (rules verbatim, CONTROLS from the live
// seat-key table, attribution verbatim, winner-ref provenance) + double-emit
// byte identity + equality with the committed artifact (the drift law);
// fixture deaths per the I/O matrix (dead rules bytes, each print budget,
// the row-overflow fit leg, an unbound declared slot) — every death is
// PRE-EMISSION (the --out path stays absent); fixture second winners emit
// with ZERO core/ writes (FR-8 posture: the fixture's OWN seat-key table is
// the source, the repo's Core is never touched); usage exit 2 and the
// anti-vacuous-green guard. Spawn style + startup-crash retry from
// tools/spawn-retry.ts. Rule 19: mutation lines in-assertion.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { manifestRef } from "./ledger-validate.mjs";
import { spawnGate } from "./spawn-retry.ts";

const TOOL = path.resolve(import.meta.dirname, "gen-cards.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

const fixtureRoots: string[] = [];
process.on("exit", () => {
  for (const d of fixtureRoots) rmSync(d, { recursive: true, force: true, maxRetries: 3 });
});

function fixture(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "gen-cards-"));
  // ESM marker (the ledger-append fixture's law): the fixture's own
  // core/input/seat-keys.ts is imported by the generator — without the
  // marker Node parses the .ts as CommonJS and the export dies.
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "gen-cards-fixture", private: true, type: "module" }));
  mkdirSync(path.join(root, "core", "input"), { recursive: true });
  fixtureRoots.push(root);
  return root;
}

// Plant one game + its ledger row + a seat-key row. rules == null skips the
// rules asset (the dead-bytes fixture). seat-keys.ts accumulates one row per
// planted game — the SAME shape core/input/seat-keys.ts has (the generator
// imports it as data; nothing here imports the repo's copy).
const seatRows = new Map<string, string[]>();
// tableButtons/tableAxes override what goes into the seat-key table — the
// unbound-slot fixture declares more slots in the Manifest than the table
// binds, WITHOUT touching the Manifest after its ledger row is hashed (the
// ref stays consistent; the refusal must be the slot leg, not a ledger
// drift red herring).
function plant(root: string, id: string, opts: { title?: string; attribution?: string; rules: string | null; axes?: string[]; buttons?: string[]; tableButtons?: string[]; buttonCodes?: string }): void {
  mkdirSync(path.join(root, "games", id, "assets"), { recursive: true });
  const manifest = {
    id,
    title: opts.title ?? "Mini Machine",
    attribution: opts.attribution ?? "authored by the fixture author (single-author original work)",
    controls: { vocab: 1, axes: opts.axes ?? ["move"], buttons: opts.buttons ?? ["fire"], aim: [] },
    rulesText: "assets/rules.txt",
  };
  const manifestText = JSON.stringify(manifest, null, 2) + "\n";
  writeFileSync(path.join(root, "games", id, "manifest.json"), manifestText);
  if (opts.rules !== null) writeFileSync(path.join(root, "games", id, "assets", "rules.txt"), opts.rules);
  const rows = seatRows.get(root) ?? [];
  rows.push(
    `  ${JSON.stringify(id)}: { axes: {${(opts.axes ?? ["move"]).map((s) => ` ${s}: { minus: ["ArrowLeft"], plus: ["ArrowRight"] },`).join("")} }, buttons: {${(opts.tableButtons ?? opts.buttons ?? ["fire"]).map((s) => ` ${s}: [${JSON.stringify(opts.buttonCodes ?? "KeyZ")}],`).join("")} } },`,
  );
  seatRows.set(root, rows);
  writeFileSync(
    path.join(root, "core", "input", "seat-keys.ts"),
    `export const SEAT_KEYS = {\n${rows.join("\n")}\n};\n`,
  );
  // Ledger row (append-only, one row per game so far).
  const ledgerPath = path.join(root, "arcade-ledger.json");
  const rows2: Array<Record<string, unknown>> = existsSync(ledgerPath) ? (JSON.parse(readFileSync(ledgerPath, "utf8")) as Array<Record<string, unknown>>) : [];
  rows2.push({ gameId: id, seq: rows2.length + 1, revision: 1, manifestRef: manifestRef(manifestText), op: "registered" });
  writeFileSync(ledgerPath, JSON.stringify(rows2, null, 2) + "\n");
}

function genCards(root: string, out: string | null): { status: number | null; stdout: string; stderr: string } {
  const args = ["--root", root, ...(out !== null ? ["--out", out] : [])];
  return spawnGate(TOOL, args);
}

// --- real repo: value pins + byte stability ---------------------------------

test("real repo: the shipped card carries heading/rules/CONTROLS/attribution VERBATIM from the winner's inputs, with winner-ref provenance, and matches the committed artifact (FR-9/AD-12/DW-78)", () => {
  const outA = path.join(fixture(), "card-a.ts");
  const outB = path.join(fixture(), "card-b.ts");
  const runA = genCards(REPO, outA);
  const runB = genCards(REPO, outB);
  assert.equal(runA.status, 0, `first emit must green:\n${runA.stderr}`);
  assert.equal(runB.status, 0, `second emit must green:\n${runB.stderr}`);
  const a = readFileSync(outA, "utf8");
  const b = readFileSync(outB, "utf8");
  assert.equal(a, b, "double-emit is byte-identical — fixed template, no timestamps (mutation: stamp a Date into the template and this equality dies, the drift gate ships churn, red here)");
  assert.equal(a, readFileSync(path.join(REPO, "generated", "game-card-content.ts"), "utf8"), "the committed artifact equals a fresh generation — the third drift-covered generated/ file (mutation: hand-edit generated/game-card-content.ts and `git diff --exit-code -- generated/` reddens; THIS pin reddens first in the loop)");
  const manifest = JSON.parse(readFileSync(path.join(REPO, "games", "moon-patrol", "manifest.json"), "utf8")) as { attribution: string };
  const rulesLines = readFileSync(path.join(REPO, "games", "moon-patrol", "assets", "rules.txt"), "utf8").split(/\r?\n/).filter((l) => l.trim() !== "");
  assert.equal(rulesLines.length, 8, "the shipped asset carries its 8 rules lines");
  assert.ok(a.includes('heading: "MOON PATROL"'), "heading from Manifest.title (uppercased)");
  for (const line of rulesLines) {
    assert.ok(a.includes(JSON.stringify(line)), `rules line ${JSON.stringify(line)} appears VERBATIM in the generated record (mutation: drop the asset read and emit a placeholder line — this substring vanishes, red here)`);
  }
  assert.ok(a.includes('attribution: ' + JSON.stringify(manifest.attribution)), "the Manifest attribution appears VERBATIM — the card exists to carry it (mutation: trim/reword the attribution in the generator and the verbatim pin reddens)");
  for (const control of ["move: LEFT ARROW or A / RIGHT ARROW or D", "start: ENTER", "jump: X or K", "fire: Z or J"]) {
    assert.ok(a.includes(JSON.stringify(control)), `CONTROLS line ${JSON.stringify(control)} names the seat-key table's codes at the matrix's spelled labels (mutation: hand-author the CONTROLS block in the generator and a live-table edit would stop showing up — the deep-equal in core/room/cards.test.ts and this pin reddens)`);
  }
  // Story 3.10 re-anchor: the live winner is now REV 2 / op `refurbished` —
  // the first production ride of 3.8's refurbish op (append-only, highest
  // wins, AD-9); the rev-1/op constant rides the history.
  assert.match(a, /winner moon-patrol rev 2 refurbished ref [0-9a-f]{64}/, "winner provenance: id + revision + canonical manifestRef (AD-9)");
});

// --- fixture deaths: every violation is a pre-emission death ----------------

test("rules bytes dead (missing asset): pre-emission death citing id + path, no emission (the bytes law lives HERE, not in manifest-lint)", () => {
  const root = fixture();
  plant(root, "mini", { rules: null });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1, `dead rules bytes must refuse (mutation: emit an empty rulesLines array on a missing asset and the card prints a heading with no rules — this leg reddens with it)`);
  assert.match(res.stderr, /games\/mini\/assets\/rules\.txt: mini: rules asset missing/, "citation names id AND path:\n" + res.stderr);
  assert.ok(!existsSync(out), "NO bytes emitted — pre-emission death posture");
});

test("rules bytes dead (blank-only asset): refused with the same posture", () => {
  const root = fixture();
  plant(root, "mini", { rules: "\r\n   \n\t\n" });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /carries no non-empty line/, "blank-only is as dead as missing (mutation: treat blank lines as rules and the card prints whitespace, red here)");
  assert.ok(!existsSync(out));
});

test("print budget: an 11th non-empty rule line refuses, naming the line-count budget (CRLF-tolerant count — green on LF proves nothing)", () => {
  const root = fixture();
  const eleven = Array.from({ length: 11 }, (_, i) => `Rule number ${String(i + 1)}.`).join("\r\n");
  plant(root, "mini", { rules: eleven });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /instruction card budget tripped — 11 rule lines exceed the 10-line cap/, "the 10-line budget citation, counted after the CRLF-tolerant split (mutation: split on \\n only — the single CRLF-joined blob counts ONE line and 11 rules ship, red here)\n" + res.stderr);
  assert.ok(!existsSync(out));
});

test("print budget: one line past CARD_RULE_LINE_MAX_CHARS refuses, naming the char budget", () => {
  const root = fixture();
  plant(root, "mini", { rules: "x".repeat(81) });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /rule line 1 is 81 chars, past CARD_RULE_LINE_MAX_CHARS 80/, "line index + measured length + the named budget (mutation: raise the cap past the fixture and the budget leg becomes decorative prose, red here)\n" + res.stderr);
  assert.ok(!existsSync(out));
});

test("rows past the sheet at the floor leading: an unbounded attribution overflows the fit model — 'instruction card overflow' names id, rows, and the sheet (the fit check is the load-bearing budget law)", () => {
  const root = fixture();
  plant(root, "mini", { rules: "Burn the loops.\nGrab the coins.", attribution: "provenance ".repeat(400) });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /generated\/game-card-content\.ts: mini: instruction card overflow/, "overflow citation names the output path + id (mutation: skip the fit check and the generator emits a card the painter throws on at BUILD/scene time — the loud death moves to runtime, red here)");
  assert.match(res.stderr, /the sheet offers 0\.5760 m/, "the counted rows vs the sheet's usable height — which budget tripped is in the citation (mutation: compare against the FULL sheet height and this number moves to 0.6000, red here):\n" + res.stderr);
  assert.ok(!existsSync(out), "no partial artifact");
});

test("unwrappable word: the death NAMES the offending source line — a too-wide heading prints the heading, never folded row counts", () => {
  const root = fixture();
  // "X"x100 as the whole title: at the heading cap the usable width admits
  // 43 model-em chars, so the heading word has no legal wrap point (the
  // fit model zeroes headingRows and passes -1 up — the OLD citation
  // recited "heading 0", pointing at a row group that looked empty).
  plant(root, "mini", { title: "X".repeat(100), rules: "Burn the loops." });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /instruction card overflow — heading "X{100}" carries a single word/, "the citation names WHICH source carries the unwrappable word (mutation: drop unwrappableSource and recite fit.headingRows/bodyRows — the folded 'heading 0' count returns and this citation loses the source, red here):\n" + res.stderr);
  assert.ok(!existsSync(out), "no partial artifact");
});

test("unwrappable citation branches (review pass): rules, CONTROLS, and attribution sources each NAME their own line — the heading branch is one of four, not the whole law (unwrappableSource walks in draw order)", () => {
  // rules branch: a 73-char single word clears the 80-char print budget
  // but passes the model's 72-em-char body width — only the fit leg sees
  // it, and the citation must name the RULES line.
  const rulesRoot = fixture();
  plant(rulesRoot, "mini", { rules: "x".repeat(73) });
  const rulesOut = path.join(rulesRoot, "out.ts");
  const res = genCards(rulesRoot, rulesOut);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /instruction card overflow — rules line 1 "x{73}" carries a single word/, "the rules branch of unwrappableSource (mutation: delete the rulesLines loop from unwrappableSource and the citation falls through to the generic 'a card source line', red here):\n" + res.stderr);
  assert.ok(!existsSync(rulesOut), "no partial artifact");
  // controls branch: an unmapped 73-char seat-table code prints VERBATIM
  // (the card never invents a label), so the CONTROLS line carries the
  // over-wide word.
  const ctrlRoot = fixture();
  plant(ctrlRoot, "mini", { rules: "Burn the loops.", buttonCodes: "Q".repeat(73) });
  const ctrlOut = path.join(ctrlRoot, "out.ts");
  const res2 = genCards(ctrlRoot, ctrlOut);
  assert.equal(res2.status, 1);
  assert.match(res2.stderr, /instruction card overflow — controls line 2 "fire: Q{73}" carries a single word/, "the controls branch, line index included (line 1 is the move axis; mutation: drop the controlsLines loop and the citation names the attribution instead — wrong source named, red here):\n" + res2.stderr);
  assert.ok(!existsSync(ctrlOut), "no partial artifact");
  // attribution branch: one 73-char word, everything else short.
  const attrRoot = fixture();
  plant(attrRoot, "mini", { rules: "Burn the loops.", attribution: "y".repeat(73) });
  const attrOut = path.join(attrRoot, "out.ts");
  const res3 = genCards(attrRoot, attrOut);
  assert.equal(res3.status, 1);
  assert.match(res3.stderr, /instruction card overflow — attribution "y{73}" carries a single word/, "the attribution branch (mutation: drop the attribution check and the citation degrades to 'a card source line', red here):\n" + res3.stderr);
  assert.ok(!existsSync(attrOut), "no partial artifact");
});

test("unbound declared slot (DW-78): a controls slot absent from the seat-key table refuses naming gameId:slot", () => {
  const root = fixture();
  // The Manifest declares fire+jump; the planted table binds only fire. The
  // ledger ref was hashed from THIS manifest, so the only violation is the
  // unbound slot.
  plant(root, "mini", { rules: "Burn the loops.", buttons: ["fire", "jump"], tableButtons: ["fire"] });
  const out = path.join(root, "out.ts");
  const res = genCards(root, out);
  assert.equal(res.status, 1, "a declared-but-unbound slot must refuse generation (mutation: default unbound slots to an empty binding list and the card prints a slot with no keys — paper advertising what the kernel won't route, red here)");
  assert.match(res.stderr, /mini:jump/, "citation names gameId:slot (DW-78):\n" + res.stderr);
  assert.match(res.stderr, /no binding in the seat-key table/, "the refusal points at the one source:\n" + res.stderr);
  assert.ok(!existsSync(out));
});

// --- fixture second winner: generation rides the FIXTURE's own table, zero
// core/ writes (FR-8 posture; the table's Core-home tension is 3.9's) -------

test("fixture second winner: two cards emit from two winners; the fixture's OWN seat-key table is the source and core/ stays byte-identical (FR-8)", async () => {
  const root = fixture();
  plant(root, "mini", { title: "Mini Machine", rules: "Burn the loops.\r\nGrab the coins.\r\n", attribution: "authored by fixture one" });
  plant(root, "mini-two", { title: "Mini Two", rules: "Dodge the pits.", attribution: "authored by fixture two" });
  const hashCore = (): string => {
    const h = createHash("sha256");
    const walk = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true }).sort((x, y) => x.name.localeCompare(y.name))) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else h.update(e.name).update("\0").update(readFileSync(p)).update("\0");
      }
    };
    walk(path.join(root, "core"));
    return h.digest("hex");
  };
  const before = hashCore();
  const res = genCards(root, null); // default --out lands in <root>/generated/
  assert.equal(res.status, 0, `two winners must emit green:\n${res.stderr}`);
  assert.equal(hashCore(), before, "generation wrote NOTHING under core/ — adding a winner needs no Core edit beyond its seat-key row, which the FIXTURE owns (mutation: make the generator import the REPO's core/input/seat-keys.ts instead of --root's and mini-two's row is missing — the emission dies, red here)");
  const emitted = readFileSync(path.join(root, "generated", "game-card-content.ts"), "utf8");
  assert.ok(emitted.includes('heading: "MINI MACHINE"') && emitted.includes('heading: "MINI TWO"'), "one record per live winner, headings from their Manifests");
  assert.ok(emitted.includes('"Burn the loops."') && !emitted.includes("\r"), "the CRLF rules asset composed CRLF-clean — line bytes verbatim, no carriage returns");
  assert.match(emitted, /winner mini rev 1 registered ref [0-9a-f]{64}[\s\S]*winner mini-two rev 1 registered ref [0-9a-f]{64}/, "winner order is gameId order, each with its ref (mutation: emit in ledger/seq order and a second registration reshuffles the bytes — the drift gate churns, red here)");
  const imported = (await import(pathToFileURL(path.join(root, "generated", "game-card-content.ts")).href)) as { gameCardContent: Array<{ gameId: string; kind: string }> };
  assert.deepEqual(imported.gameCardContent.map((c) => c.gameId), ["mini", "mini-two"], "the emitted module is importable, records well-shaped");
  assert.ok(imported.gameCardContent.every((c) => c.kind === "instruction-card"), "every record declares the instruction-card family (AD-24)");
});

// --- Story 3.9 candidate tier (DW-90's zero-Core card + DW-78 on the
// candidate) ---------------------------------------------------------------
//
// The append ladder runs gen-cards with `--candidate <gameId>`: the virtual
// row (hashed off the CURRENT on-disk Manifest, law in tools/candidate-row.mjs)
// joins the winner scan, so the not-yet-registered game's CARD exists for
// the character leg pre-append. A candidate with no seat-key row of its own
// composes its CONTROLS block from the seat table's UNION (DW-90) — Story
// 3.9's Game #2 reaches its own card with ZERO Core edits; the seat-keys
// gap never justifies touching core/input/seat-keys.ts from the pipeline.
// DW-78 survives the tier: a slot NO row binds still dies pre-emission.

function plantCandidate(root: string, id: string, opts: { title?: string; axes?: string[]; buttons?: string[]; rules: string }): void {
  mkdirSync(path.join(root, "games", id, "assets"), { recursive: true });
  const manifest = {
    id,
    title: opts.title ?? "New Game",
    attribution: "authored by the fixture author (single-author original work)",
    controls: { vocab: 1, axes: opts.axes ?? ["move"], buttons: opts.buttons ?? ["fire"], aim: [] },
    rulesText: "assets/rules.txt",
  };
  writeFileSync(path.join(root, "games", id, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  writeFileSync(path.join(root, "games", id, "assets", "rules.txt"), opts.rules);
  // Deliberately NO seat-key row and NO ledger row — the candidate posture.
}

test("candidate tier (DW-90): a candidate with NO seat-key row of its own composes CONTROLS from the seat table's UNION and emits its card pre-append, while the committed path never sees it (additivity) (mutation: require the candidate's OWN seat-key row — the ladder's card leg dies on any game the seat table has no row for, and the Story 3.9 pipeline needs a Core edit per game, killing FR-8's zero-Core admission, red here)", () => {
  const root = fixture();
  plant(root, "mini", { rules: "Burn the loops." });
  plantCandidate(root, "new-game", { rules: "Dodge the dives." });

  const committedOut = path.join(root, "committed.ts");
  const run0 = genCards(root, committedOut);
  assert.equal(run0.status, 0, `committed path must green:\n${run0.stderr}`);
  assert.ok(!readFileSync(committedOut, "utf8").includes("new-game"), "no row, no --candidate: no card — a folder is not a registration (ledger-driven, AD-9)");

  const out = path.join(root, "cand.ts");
  const res = spawnGate(TOOL, ["--root", root, "--candidate", "new-game", "--out", out]);
  assert.equal(res.status, 0, `the candidate leg must green on the union fallback:\n${res.stderr}`);
  const bytes = readFileSync(out, "utf8");
  assert.ok(bytes.includes('heading: "NEW GAME"') && bytes.includes('"Dodge the dives."'), "the candidate's own card lands beside the committed winner's");
  // The DW-90 pin is scoped to the CANDIDATE's own record line: the mini
  // winner's own row already spells these same strings elsewhere in the
  // file, so an unscoped includes could never redden on the candidate.
  const candRec = bytes.split("\n").find((l) => l.includes('gameId: "new-game"')) ?? "";
  assert.ok(
    candRec.includes('"move: LEFT ARROW / RIGHT ARROW"') && candRec.includes('"fire: Z"'),
    "DW-90: the candidate's OWN CONTROLS block composes from the UNION of the other rows' bindings — the candidate takes a seat with zero Core edits (mutation: in unionSeatKeys(), swap the merged axis minus/plus lists on return — the candidate's move line spells RIGHT ARROW / LEFT ARROW while mini's own card keeps the correct spelling, red here)",
  );
  assert.match(bytes, /winner new-game rev 1 registered ref [0-9a-f]{64}/, "the candidate provenance carries the ref hashed off the CURRENT on-disk Manifest — the exact hash the append will land (AD-9 pre-registration content-addressing)");
  assert.ok(bytes.includes('heading: "MINI MACHINE"'), "the committed winner's card rides unchanged through the candidate run");
});

test("witness 3: an unbound slot declared by the CANDIDATE kills the candidate leg BEFORE emission, naming gameId:slot against the union (DW-78 holds on the candidate tier — the union binds what existing rows bind, never a hole) (mutation: let unbound candidate slots default to empty bindings and the pre-append card prints a slot the kernel will not route — the character gate greenlights paper advertising an unreachable control, red here)", () => {
  const root = fixture();
  plant(root, "mini", { rules: "Burn the loops." });
  plantCandidate(root, "new-game", { rules: "Spin the wheel.", buttons: ["fire", "spin"] });
  const out = path.join(root, "cand.ts");
  const res = spawnGate(TOOL, ["--root", root, "--candidate", "new-game", "--out", out]);
  assert.equal(res.status, 1, "a declared-but-unbound candidate slot must refuse generation");
  assert.match(res.stderr, /new-game:spin/, "citation names gameId:slot (DW-78, candidate tier):\n" + res.stderr);
  assert.match(res.stderr, /no binding in the seat-key table/, "the refusal points at the one source — the union is the table, not an escape hatch:\n" + res.stderr);
  assert.ok(!existsSync(out), "pre-emission death — no partial census");

  // Usage: the op vocabulary rides --candidate only, checked pre-row.
  const badOp = spawnGate(TOOL, ["--root", root, "--candidate", "new-game", "--op", "squashed", "--out", out]);
  assert.equal(badOp.status, 2, "--op outside registered|refurbished|removed is a usage error, never a verdict");
  assert.match(badOp.stderr, /--op must be one of: registered, refurbished, removed/);
  assert.ok(!existsSync(out), "usage death writes nothing");
});

// --- CLI postures -----------------------------------------------------------

test("usage exit 2 on flag-without-value; anti-vacuous-green: a root with neither arcade-ledger.json nor games/ verifies nothing", () => {
  const empty = mkdtempSync(path.join(os.tmpdir(), "gen-cards-empty-"));
  fixtureRoots.push(empty);
  const noValue = spawnGate(TOOL, ["--root"]);
  assert.equal(noValue.status, 2, "--root without a value is a usage error, not a verdict");
  assert.match(noValue.stderr, /--root requires a value/);
  const vacuous = genCards(empty, path.join(empty, "out.ts"));
  assert.equal(vacuous.status, 1, "a tree with neither ledger nor games validated NOTHING — red, never silent 0 (mutation: return 'emitted 0 cards' green and CI green-passes an empty checkout, red here)");
  assert.match(vacuous.stderr, /verified nothing/);
  assert.ok(!existsSync(path.join(empty, "out.ts")));
});
