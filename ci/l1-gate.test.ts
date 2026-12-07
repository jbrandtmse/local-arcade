// Story 3.2 pinning: the per-game L1 headless gate (AD-8/AD-18, DW-80).
// One leg per I/O matrix row and per defect class, all against mkdtemp
// fixture trees (manifest + generated/game-registry.ts + ci/l1-budgets.json
// + a sim in the conformance.test.ts fixture shape): green fixture names
// the four laws; dead attract, never-ending/cap overrun, twin divergence,
// missing autoplay (non-presentationOnly), and the poisoned-network sims
// each go red with their citation; presentationOnly skips autoplay only.
// The manifest-seed-witness leg pins WHICH seed L1 consumed (AD-9: the
// manifest seed runs, the registry entry's drifted copy is ignored). The
// real-repo leg runs moon-patrol green inside its recorded budget, and a
// budgets-file leg pins the recorded numbers and their interpreter label.
// The sandbox leg traps all five poisoned globals (fetch, XMLHttpRequest,
// WebSocket, EventSource, sendBeacon), and a default-cap leg pins that a
// game WITHOUT a recorded budget entry runs under the budgets file's
// defaultAutoplayCap — never the hard 40000 fallback. (QA pass 2026-11-30.)
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dirname, "l1-gate.mjs");
const REPO = path.resolve(import.meta.dirname, "..");

interface RunResult {
  status: number;
  stdout: string;
  stderr: string;
}

function runAt(rootDir: string, extraArgs: string[] = []): RunResult {
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, "--root", rootDir, ...extraArgs], { encoding: "utf8" });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stdout?: string; stderr?: string };
    return { status: e.status ?? 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
  }
}

// The fixture sim, in the conformance.test.ts fixture shape: gated state,
// per-tick attract advance (liveness), seed-derived rng roll (identical
// across twins), roundBreak at a fixed autoplay tick. `kind` plants exactly
// one defect per red leg. The registry seed (9999) deliberately DIFFERS
// from the manifest seed (4242) in every fixture: any leg that cites the
// manifest seed proves AD-9's sole-seed-source.
function simSource(kind = "green"): string {
  const attractBody = kind === "dead" ? "return;" : "state.attractT += 1; return;";
  const endAt = kind === "never" ? "999999999" : "6";
  const autoplayHook = kind === "noautoplay" || kind === "presentationOnly" ? "" : "    autoplay() { mode = \"autoplay\"; },\n";
  const poisonCall =
    kind === "poison-fetch" ? "globalThis.fetch(\"http://l1-poison.invalid/\"); "
    : kind === "poison-xhr" ? "new XMLHttpRequest(); "
    : kind === "poison-ws" ? "new WebSocket(\"ws://l1-poison.invalid/\"); "
    : kind === "poison-es" ? "new EventSource(\"http://l1-poison.invalid/\"); "
    : kind === "poison-beacon" ? "navigator.sendBeacon(\"/l1-poison\"); "
    : "";
  const shared = kind === "twin" ? "let shared = { n: 0 };\n" : "";
  const snapshotBody =
    kind === "twin"
      ? "shared.n += 1; return { t: state.t, attractT: state.attractT, roll: state.roll, n: shared.n };"
      : "return { t: state.t, attractT: state.attractT, roll: state.roll };";
  return (
    `// fixture sim (kind: ${kind})\n${shared}` +
    `export function createSim(ctx) {\n` +
    `  const state = ctx.gated({ t: 0, attractT: 0, roll: 0 });\n` +
    `  let mode = "attract";\n` +
    `  let out = [];\n` +
    `  return {\n` +
    `    tick() {\n` +
    `      ${poisonCall}if (mode === "attract") { ${attractBody} }\n` +
    `      state.t += 1;\n` +
    `      state.roll = ctx.rng.uniform();\n` +
    `      if (state.t === ${endAt}) out.push({ type: "roundBreak", payload: { at: state.t } });\n` +
    `    },\n` +
    `    events() { const p = out; out = []; return p; },\n` +
    `    snapshot() { ${snapshotBody} },\n` +
    `    attract() { mode = "attract"; },\n` +
    autoplayHook +
    `  };\n` +
    `}\n`
  );
}

function manifestJson(over: Record<string, unknown> = {}): string {
  return JSON.stringify(
    { id: "mini", title: "Mini", originalYear: 1980, attribution: "fixture", cabinetType: "stand-up", seed: 4242, busy: 0.5, controls: { vocab: 1, axes: ["move"], buttons: ["fire"], aim: [] }, scoreHigherIsBetter: true, rulesText: "assets/rules.txt", buildRef: "0123456789abcdef0123456789abcdef01234567", ...over },
    null,
    2,
  );
}

function fixtureTree(simKind = "green", manifest: Record<string, unknown> = {}, cap = 50): string {
  const root = mkdtempSync(path.join(tmpdir(), "l1-gate-"));
  // The temp tree is outside the repo, so it needs its own ESM marker —
  // without package.json "type": "module" Node parses the fixture's .js
  // sim as CommonJS and the registry import dies on `export`.
  writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "l1-gate-fixture", private: true, type: "module" }));
  const simDir = path.join(root, "games", "mini", "sim");
  mkdirSync(simDir, { recursive: true });
  writeFileSync(path.join(simDir, "index.js"), simSource(simKind));
  writeFileSync(path.join(root, "games", "mini", "manifest.json"), manifestJson(manifest));
  mkdirSync(path.join(root, "generated"), { recursive: true });
  writeFileSync(
    path.join(root, "generated", "game-registry.ts"),
    "// fixture registry (deliberate seed drift 9999 vs the manifest's 4242 — AD-9 witness)\n" +
      "import { createSim as mini } from \"../games/mini/sim/index.js\";\n" +
      "export const gameRegistry = [{ id: \"mini\", seed: 9999, createSim: mini }];\n",
  );
  mkdirSync(path.join(root, "ci"), { recursive: true });
  writeFileSync(
    path.join(root, "ci", "l1-budgets.json"),
    JSON.stringify({ defaultAutoplayCap: 1000, games: { mini: { autoplayCap: cap, measuredEndTick: 5, measuredOn: "node" } } }, null, 2),
  );
  return root;
}

const GREEN_LAWS = ["attract-liveness", "end-event", "twin-determinism", "sandbox-clean"];

test("green fixture: exit 0 and the report names attract-liveness, end-event tick, twin determinism, sandbox-clean", () => {
  const res = runAt(fixtureTree(), ["--game", "mini"]);
  assert.equal(res.status, 0, `expected green, stderr:\n${res.stderr}(mutation: flip simSource to any defect kind and the same leg reddens — the red legs below)`);
  for (const law of GREEN_LAWS) {
    assert.ok(res.stdout.includes(law), `the green report must name ${law}:\n${res.stdout}`);
  }
  assert.ok(res.stdout.includes("roundBreak at tick 5"), "end-event tick recorded:\n" + res.stdout);
  assert.ok(res.stdout.includes("budget 50 ticks"), "the recorded budget is cited next to the tick (DW-80):\n" + res.stdout);
});

// L1 seed source row: manifest seed 4242, registry entry seed 9999 (the
// fixture's deliberate drift — the 3.1 parity leg reds that drift at the
// repo level; here it pins WHICH seed the runner consumed).
test("the manifest seed runs, never the registry entry's copy (AD-9 sole-seed-source)", () => {
  const res = runAt(fixtureTree(), ["--game", "mini"]);
  assert.equal(res.status, 0, res.stderr);
  assert.ok(res.stdout.includes("seed 4242 read from games/mini/manifest.json"), `the green report names the manifest seed:\n${res.stdout}`);
  assert.ok(!res.stdout.includes("seed 9999"), `the registry entry's seed must never be the seed L1 ran (mutation: read entry.seed in l1-gate.mjs and this witness flips — red here):\n${res.stdout}`);
});

test("dead attract: an attract tick that mutates nothing reddens the liveness law", () => {
  const res = runAt(fixtureTree("dead"), ["--game", "mini"]);
  assert.equal(res.status, 1, "the dead-attract fixture must red (mutation: relax the liveness throw in core/contract/conformance.ts and the Dead Machine citation disappears — this fixture greens, red here)");
  assert.match(res.stderr, /mini: L1 red.*Dead Machine/, `liveness law cited (AD-8/AD-15):\n${res.stderr}`);
});

// DW-80's single leg: the end-state law and the cost law are one — a sim
// that never reaches gameEnded/roundBreak within its RECORDED budget is
// red, citing the game id, the tick and the budget.
test("never-ending autoplay reddens at the recorded tick budget, citing game id + tick + budget", () => {
  const res = runAt(fixtureTree("never", {}, 10), ["--game", "mini"]);
  assert.equal(res.status, 1);
  assert.match(res.stderr, /mini: L1 red.*no canonical gameEnded\/roundBreak within 10 ticks/, "cap overrun cited:\n" + res.stderr);
  assert.ok(res.stderr.includes("game mini, tick budget 10"), "the budget line names the game id and the budget (mutation: raise the fixture cap past the sim's end tick and this leg goes green — the budget IS the bound):\n" + res.stderr);
});

test("twin divergence: a run-visibility counter in the snapshot reddens twin determinism", () => {
  const res = runAt(fixtureTree("twin"), ["--game", "mini"]);
  assert.equal(res.status, 1, "twin divergence must red (mutation: skip the second-twin hash comparison in core/contract/conformance.ts and a module-shared counter in snapshot() ships determinism-by-luck — red here)");
  assert.match(res.stderr, /twin autoplay determinism diverged at tick/, `twin law cited (AD-4):\n${res.stderr}`);
});

test("missing autoplay for a non-presentationOnly game is red (AD-8: the hook is legal only for museum class)", () => {
  const res = runAt(fixtureTree("noautoplay"), ["--game", "mini"]);
  assert.equal(res.status, 1, "a non-presentationOnly game without autoplay() must red (mutation: delete the autoplay-absent throw in core/contract/conformance.ts and L1 silently runs zero autoplay ticks for that game — red here)");
  assert.match(res.stderr, /autoplay\(seed\) hook absent/, "the autoplay law is cited:\n" + res.stderr);
});

test("presentationOnly skips the autoplay legs only — liveness and sandbox still run", () => {
  const res = runAt(fixtureTree("presentationOnly", { presentationOnly: true }), ["--game", "mini"]);
  assert.equal(res.status, 0, `museum-class games stay placeable (mutation: drop presentationOnly from the manifest and the missing-autoplay red rides this fixture — red here):\n${res.stderr}`);
  assert.ok(res.stdout.includes("autoplay skipped"), "the green report names the skipped legs:\n" + res.stdout);
  assert.ok(res.stdout.includes("attract-liveness") && res.stdout.includes("sandbox-clean"), "the surviving laws are still named:\n" + res.stdout);
});

// AD-8 sandbox law: the gate poisons fetch/XMLHttpRequest/WebSocket/
// EventSource/sendBeacon BEFORE the registry import, so any contact — even
// from module-init or tick code — is a red, never a silent outbound call.
// All five traps are pinned: the spec's Always-clause names the whole list.
const POISON_TRAPS: [string, RegExp][] = [
  ["poison-fetch", /sandbox-clean broken.*poisoned global fetch/],
  ["poison-xhr", /sandbox-clean broken.*poisoned global XMLHttpRequest/],
  ["poison-ws", /sandbox-clean broken.*poisoned global WebSocket/],
  ["poison-es", /sandbox-clean broken.*poisoned global EventSource/],
  ["poison-beacon", /sandbox-clean broken.*poisoned global navigator\.sendBeacon/],
];
test("poisoned-network sims red the sandbox law: all five poisoned globals are booby-trapped (QA)", () => {
  for (const [kind, citation] of POISON_TRAPS) {
    const res = runAt(fixtureTree(kind), ["--game", "mini"]);
    assert.equal(res.status, 1, `${kind}: the sim reached a network global and the gate stayed green (mutation: neuter the poison thrower in ci/l1-gate.mjs — the contact passes untrapped, no citation — every trap's leg reddens):\n` + res.stdout + res.stderr);
    assert.match(res.stderr, citation, `${kind}: the poisoned global must be named by citation (AD-8/AD-16/AD-26):\n${res.stderr}`);
  }
});

// Sibling guard conventions (lint-bans/manifest-lint posture).
test("guards: --root/--game without values exit 2; a root without games/ or a --game naming none is red NOTHING", () => {
  const dir = fixtureTree();
  let rootUsage = 0;
  try {
    execFileSync(process.execPath, [SCRIPT, "--root"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    rootUsage = (err as { status?: number }).status ?? 1;
  }
  assert.equal(rootUsage, 2, "--root without a value is a usage error (mutation: delete the guard and path.resolve(undefined) crashes with exit 1, blurring usage vs red)");
  let gameUsage = 0;
  let gameErr = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--root", dir, "--game"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    gameUsage = e.status ?? 1;
    gameErr = e.stderr ?? "";
  }
  assert.equal(gameUsage, 2, `--game without a value is a usage error:\n${gameErr}`);
  assert.match(gameErr, /--game requires a value/);
  const emptyRoot = mkdtempSync(path.join(tmpdir(), "l1-gate-nogames-"));
  const noGames = runAt(emptyRoot, ["--game", "mini"]);
  assert.equal(noGames.status, 1, "a walk over a root without games/ validated NOTHING (mutation: delete the guard and this exits 0 — a vacuous green)");
  assert.match(noGames.stderr, /no games\/ directory under/);
  const unknown = runAt(dir, ["--game", "nosuch"]);
  assert.equal(unknown.status, 1, "a --game naming no game validated NOTHING (mutation: treat a missing game dir as an empty scope and this exits 0)");
  assert.match(unknown.stderr, /no games\/nosuch\//);
});

test("a corrupt ci/l1-budgets.json is red, never a silent fall back to the default cap", () => {
  const dir = fixtureTree();
  writeFileSync(path.join(dir, "ci", "l1-budgets.json"), "{ not json");
  const res = runAt(dir, ["--game", "mini"]);
  assert.equal(res.status, 1, "a budget typo that would silently unbind the cost law reddens (mutation: swallow the JSON parse and the default 40000 cap hides it — this fixture would then take 1000-tick default legs):\n" + res.stdout + res.stderr);
  assert.match(res.stderr, /l1-budgets\.json is not valid JSON/);
});

// Shape law beyond syntax: JSON that parses to a NON-OBJECT (null, [], a
// bare number) is valid JSON and would chain `budgets?.games` into a silent
// default-cap fallback — the same unbounded-cost failure the corrupt-file
// leg reddens, one shape over.
test("a budgets file that parses to a non-object is red, not a silent default", () => {
  const dir = fixtureTree();
  writeFileSync(path.join(dir, "ci", "l1-budgets.json"), "null");
  const res = runAt(dir, ["--game", "mini"]);
  assert.equal(res.status, 1, "JSON-valid but shape-wrong budgets must red (mutation: delete the non-object guard in ci/l1-gate.mjs — `null` parses clean, the optional chain falls to the 40000 default, and this fixture greens with unbounded legs — red here)");
  assert.match(res.stderr, /l1-budgets\.json must be a JSON object with defaultAutoplayCap\/games/);
});

// Default-cap law (the task's "default cap = the current 40000"): a game
// WITHOUT a games/ entry in ci/l1-budgets.json runs under the budgets file's
// defaultAutoplayCap — the file's number, not the hard 40000 fallback. The
// red-citation side is the falsifier: an unrecorded game under a tiny
// default cap reddens citing THAT cap, so a fall-through to 40000 breaks
// the citation, not just an unused number. (QA pass.)
test("a game without a budget entry runs under the budgets file's defaultAutoplayCap (QA)", () => {
  const greenRoot = fixtureTree("never", {}, 10);
  writeFileSync(path.join(greenRoot, "ci", "l1-budgets.json"), JSON.stringify({ defaultAutoplayCap: 10, games: {} }, null, 2));
  const red = runAt(greenRoot, ["--game", "mini"]);
  assert.equal(red.status, 1, "an unrecorded game must still be bounded (mutation: delete the `?? budgets?.defaultAutoplayCap` clause in ci/l1-gate.mjs and the 40000 fallback answers instead of 10 — the budget citation here reddens)");
  assert.match(red.stderr, /no canonical gameEnded\/roundBreak within 10 ticks/, "the DEFAULT cap is the bound cited:\n" + red.stderr);
  assert.ok(red.stderr.includes("game mini, tick budget 10"), "the citation names the default cap as this game's budget:\n" + red.stderr);
});

// Recorded-number law (DW-80): every budget entry names the interpreter it
// was measured on, and the endTick*2 <= 30000 discipline carries.
test("the real ci/l1-budgets.json records moon-patrol honestly (numbers label their interpreter)", () => {
  const budgets = JSON.parse(readFileSync(path.join(REPO, "ci", "l1-budgets.json"), "utf8")) as {
    defaultAutoplayCap: number;
    games: Record<string, { autoplayCap: number; measuredEndTick: number; measuredOn: string }>;
  };
  const mp = budgets.games["moon-patrol"];
  assert.ok(mp, "moon-patrol carries a recorded budget (mutation: delete the entry and the default 40000 cap hides an unbounded L1 cost — red here)");
  assert.equal(mp!.autoplayCap, mp!.measuredEndTick * 2, "the endTick*2 headroom discipline (conformance.test.ts) carries into the recorded cap");
  assert.ok(mp!.autoplayCap <= 30000, `cap stays seconds-cheap (${mp!.autoplayCap})`);
  assert.match(mp!.measuredOn, /node v\d/, "every number names the interpreter it was measured on");
  assert.ok(Number.isInteger(budgets.defaultAutoplayCap) && budgets.defaultAutoplayCap > 0);
});

// Story 3.9: the pin is per-game, not per-repo — Game #2 lands with its own
// honest row the same day it lands in the room (the DW-80 law binds every
// entry; a missing row would hide galaga's L1 cost behind the 40000 default).
test("the real ci/l1-budgets.json records galaga honestly (the per-game law, Story 3.9)", () => {
  const budgets = JSON.parse(readFileSync(path.join(REPO, "ci", "l1-budgets.json"), "utf8")) as {
    games: Record<string, { autoplayCap: number; measuredEndTick: number; measuredOn: string }>;
  };
  const gl = budgets.games["galaga"];
  assert.ok(gl, "galaga carries a recorded budget (mutation: delete the entry and the default 40000 cap hides an unbounded L1 cost — red here)");
  assert.equal(gl!.autoplayCap, gl!.measuredEndTick * 2, "the endTick*2 headroom discipline carries into galaga's recorded cap");
  assert.ok(gl!.autoplayCap <= 30000, `galaga's cap stays seconds-cheap (${gl!.autoplayCap})`);
  assert.match(gl!.measuredOn, /node v\d/, "galaga's numbers name their interpreter");
});

// Story 3.9 review (BH-4): a recorded endTick alone hides WHICH canonical
// event it names — moon-patrol's 5843 is a gameEnded, galaga's 1391 is a
// wave-clear roundBreak. The real gate run answers: the entry's number names
// the roundBreak, and the run's later gameover stays inside the cap unused.
test("the real repo runs galaga L1 GREEN and its recorded end is the wave-clear roundBreak (the budgets number names its event class)", () => {
  const res = runAt(REPO, ["--game", "galaga"]);
  assert.equal(res.status, 0, `real galaga L1 red:\n${res.stderr}`);
  assert.ok(res.stdout.includes("galaga L1 GREEN"), res.stdout);
  assert.ok(res.stdout.includes("seed 1981 read from games/galaga/manifest.json"), "the manifest seed ran (AD-9):\n" + res.stdout);
  assert.match(res.stdout, /end-event: roundBreak at tick 1391 \(budget 2782 ticks\)/, "the gate's end event IS the recorded endTick's class — roundBreak, not gameEnded (mutation: in games/galaga/sim/index.js drainedEvents(), map BOTH 'clear' and 'gameover' to non-canonical names — no canonical end within the cap: the gate reds and this leg reddens with it — red here):\n" + res.stdout);
  for (const law of GREEN_LAWS) assert.ok(res.stdout.includes(law), `real report names ${law}:\n${res.stdout}`);
});

// CR pass: the guard branches between the green path and the run
// (manifest JSON/seed/controls, registry presence/shape/entry/createSim)
// had no legs — the sibling gates pin every guard, one leg each now.
test("L1 reds an invalid-JSON manifest, a non-finite seed, and a controls block without the slot arrays (AD-9/AD-7)", () => {
  const badJson = fixtureTree();
  writeFileSync(path.join(badJson, "games", "mini", "manifest.json"), "{ not json");
  const r1 = runAt(badJson, ["--game", "mini"]);
  assert.equal(r1.status, 1, "a manifest that will not parse must red, not crash (mutation: delete the manifest parse guard in ci/l1-gate.mjs and JSON.parse throws inside the loop — exit 1 with a stack, no citation — red here)");
  assert.match(r1.stderr, /manifest\.json is not valid JSON/);
  const badSeed = fixtureTree("green", { seed: "4242" });
  const r2 = runAt(badSeed, ["--game", "mini"]);
  assert.equal(r2.status, 1, "a string seed must red — L1 never coerces or invents a seed (mutation: drop the finite-number check and \"4242\" becomes a seed via the registry's own number math — the AD-9 citation disappears and this fixture greens, red here)");
  assert.match(r2.stderr, /seed is not a finite number/);
  const badControls = fixtureTree("green", { controls: { vocab: 1 } });
  const r3 = runAt(badControls, ["--game", "mini"]);
  assert.equal(r3.status, 1, "controls without axes/buttons/aim arrays must red (mutation: drop the controls guard and the seat maps no slots — the fixture sim ignores input and greens, red here)");
  assert.match(r3.stderr, /controls must carry axes\/buttons\/aim arrays/);
});

test("L1 reds a missing generated registry, a non-array gameRegistry, a registry without the game's entry, and a non-callable createSim (AD-1/AD-9)", () => {
  const noReg = fixtureTree();
  rmSync(path.join(noReg, "generated", "game-registry.ts"));
  const r1 = runAt(noReg, ["--game", "mini"]);
  assert.equal(r1.status, 1, "no registry means no createSim surface — the run validated NOTHING (mutation: delete the existsSync guard and the dynamic import dies with an ERR_MODULE_NOT_FOUND stack — exit 1 as a crash, not the citation, red here)");
  assert.match(r1.stderr, /no generated\/game-registry\.ts under/);
  const badExport = fixtureTree();
  writeFileSync(path.join(badExport, "generated", "game-registry.ts"), "export const gameRegistry = { mini: 1 };\n");
  const r2 = runAt(badExport, ["--game", "mini"]);
  assert.equal(r2.status, 1, "a non-array gameRegistry must red (mutation: drop the Array.isArray guard and gameRegistry.find throws TypeError — a crash without the AD-9 citation, red here)");
  assert.match(r2.stderr, /does not export a gameRegistry array/);
  const noEntry = fixtureTree();
  writeFileSync(path.join(noEntry, "generated", "game-registry.ts"), "export const gameRegistry = [];\n");
  const r3 = runAt(noEntry, ["--game", "mini"]);
  assert.equal(r3.status, 1, "a registry without the game's entry must red, not skip silently (mutation: delete the entry===undefined guard and entry.createSim throws on undefined — crash, red here)");
  assert.match(r3.stderr, /has no entry for this game/);
  const badSim = fixtureTree();
  writeFileSync(path.join(badSim, "generated", "game-registry.ts"), "export const gameRegistry = [{ id: \"mini\", seed: 4242, createSim: \"notafunction\" }];\n");
  const r4 = runAt(badSim, ["--game", "mini"]);
  assert.equal(r4.status, 1, "a non-callable createSim must red before the wrapper touches it (mutation: delete the typeof check and the contract wrapper dies mid-sandbox with a stack instead of the citation, red here)");
  assert.match(r4.stderr, /createSim is not a function/);
});

// CR pass, DW-80 entry-shape law: the budgets guards stopped at the top
// level — a scalar per-game entry chained ?.autoplayCap to undefined and
// fell to the default cap in silence, the same unbounded-cost failure the
// corrupt-file and non-object legs close one shape over.
test("a scalar budgets entry, a non-object games field, and an entry without autoplayCap all red (DW-80 entry-shape law)", () => {
  const scalar = fixtureTree("never", {}, 10);
  writeFileSync(path.join(scalar, "ci", "l1-budgets.json"), JSON.stringify({ defaultAutoplayCap: 10, games: { mini: 11686 } }));
  const r1 = runAt(scalar, ["--game", "mini"]);
  assert.equal(r1.status, 1, "the most likely budget typo — a bare number entry — must not fall to the default cap in silence (mutation: delete the entry-shape guard in ci/l1-gate.mjs and (11686).autoplayCap is undefined, the default 10 answers, and this fixture redds with the CAP-OVERRUN citation instead of the entry-shape one — the message match here dies, red)");
  assert.match(r1.stderr, /entry for this game must be an object with an autoplayCap/);
  const gamesField = fixtureTree();
  writeFileSync(path.join(gamesField, "ci", "l1-budgets.json"), JSON.stringify({ defaultAutoplayCap: 10, games: "mini" }));
  const r2 = runAt(gamesField, ["--game", "mini"]);
  assert.equal(r2.status, 1, "a games field that is a string must red, not index into a default (mutation: delete the games-shape guard and this greens with the default cap, red here)");
  assert.match(r2.stderr, /"games" must be a JSON object mapping game ids to budget entries/);
  const noCap = fixtureTree();
  writeFileSync(path.join(noCap, "ci", "l1-budgets.json"), JSON.stringify({ defaultAutoplayCap: 10, games: { mini: { measuredEndTick: 5 } } }));
  const r3 = runAt(noCap, ["--game", "mini"]);
  assert.equal(r3.status, 1, "an entry present but cap-less must red, not take the default silently (mutation: keep the pre-CR `?.autoplayCap ?? defaultAutoplayCap` chain and 10 answers with a green — the entry-shape law dies, red here)");
  assert.match(r3.stderr, /recorded tick budget is not a positive integer \(got undefined\)/);
});

// Real-repo leg (matrix: "the moon-patrol L1 leg passes inside its
// recorded budget using the MANIFEST seed"). ~35 s measured on node
// v24.16.0 — the only leg that pays real sim seconds.
test("REAL repo: moon-patrol L1 is green inside its recorded budget (seed 1982, endTick 5843 <= 11686)", () => {
  const res = runAt(REPO, ["--game", "moon-patrol"]);
  assert.equal(res.status, 0, `real moon-patrol L1 red:\n${res.stderr}(mutation: lower the recorded cap in ci/l1-budgets.json below the measured endTick and the cap-overrun red rides this leg — the recorded budget is load-bearing, red here)`);
  assert.ok(res.stdout.includes("moon-patrol L1 GREEN"), res.stdout);
  assert.ok(res.stdout.includes("seed 1982 read from games/moon-patrol/manifest.json"), "the manifest seed ran (AD-9):\n" + res.stdout);
  assert.ok(res.stdout.includes("5843"), "the measured endTick:\n" + res.stdout);
  assert.ok(res.stdout.includes("budget 11686"), "the recorded budget:\n" + res.stdout);
  for (const law of GREEN_LAWS) assert.ok(res.stdout.includes(law), `real report names ${law}:\n${res.stdout}`);
});
