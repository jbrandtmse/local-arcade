// QA (Story 3.1): the L0 gate PAIR composes over ONE game tree - the pair-
// level witness the integration AC names ("red gate = game cannot be
// placed"; this story pins exit codes, citations, and runner results).
// Leg 1: a fixture game whose manifest declares exactly the scheme its sim
// reads passes manifest-lint AND lint-bans on the same root - the schema-
// gated artifact IS lint-bans' controls whitelist, and neither gate
// false-reds the other's artifact. Leg 2: drift ONLY the manifest (drop a
// slot from the declaration, sim untouched) and exactly one gate reddens -
// manifest-lint stays green (the schema pins slot grammar, not scheme-
// identity) while lint-bans reds at the sim read with one cited violation.
// The isolation half is what 3.2's "cannot be placed" verdict leans on: a
// schema-valid drift is caught, caught ONCE, and cited at the read.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const MANIFEST_SCRIPT = path.resolve(import.meta.dirname, "manifest-lint.mjs");
const BANS_SCRIPT = path.resolve(import.meta.dirname, "lint-bans.mjs");

function runScript(script: string, rootDir: string): { status: number; stderr: string } {
  try {
    execFileSync(process.execPath, [script, "--root", rootDir], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { status: 0, stderr: "" };
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    return { status: e.status ?? 1, stderr: e.stderr ?? "" };
  }
}

// One tree, two gates: a schema-valid manifest whose controls scheme matches
// the sim's reads exactly; the sim half stays clean of every banned form.
function gateTree(declaredButtons: string[]): string {
  const root = mkdtempSync(path.join(tmpdir(), "l0-gates-"));
  const gameDir = path.join(root, "games", "qa-gate");
  mkdirSync(path.join(gameDir, "sim"), { recursive: true });
  mkdirSync(path.join(gameDir, "presentation"), { recursive: true });
  const manifest = {
    id: "qa-gate",
    title: "QA Gate",
    originalYear: 1983,
    attribution: "QA fixture game, not shipped",
    cabinetType: "stand-up",
    seed: 1,
    busy: 0.5,
    controls: { vocab: 1, axes: ["move"], buttons: declaredButtons, aim: [] },
    scoreHigherIsBetter: true,
    rulesText: "assets/rules.txt",
    buildRef: "0123456789abcdef0123456789abcdef01234567",
  };
  writeFileSync(path.join(gameDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  writeFileSync(
    path.join(gameDir, "sim", "index.js"),
    [
      "export function createSim() { return {",
      "  tick(dt, input) {",
      "    const c = input.controls;",
      "    const move = c.axes.move;",
      "    const jump = c.buttons.jump.down;",
      "    const fire = c.buttons.fire.pressed;",
      "    return { move, jump, fire };",
      "  }, events: () => [], snapshot: () => ({}),",
      "}; }",
    ].join("\n") + "\n",
  );
  writeFileSync(path.join(gameDir, "presentation", "adapter.js"), "export const frame = 0;\n");
  return root;
}

test("QA: one game tree passes BOTH L0 gates - schema-valid manifest, sim reads exactly its declared scheme", () => {
  const root = gateTree(["jump", "fire"]);
  const ml = runScript(MANIFEST_SCRIPT, root);
  assert.equal(ml.status, 0, `manifest-lint green over the pair tree:\n${ml.stderr}`);
  const lb = runScript(BANS_SCRIPT, root);
  assert.equal(
    lb.status,
    0,
    `lint-bans green over the SAME tree - the schema-gated manifest is the controls whitelist, and the pair agrees (mutation: repoint manifestControls' manifest.json path in lint-bans.mjs and every declared read turns undeclared - this leg reddens on the lint-bans side while manifest-lint stays green):\n${lb.stderr}`,
  );
});

test("QA: a manifest-only slot rename is schema-green and gate-red - exactly one violation, cited at the read", () => {
  const root = gateTree(["leap", "fire"]); // "jump" dropped from the declaration; the sim is untouched
  const ml = runScript(MANIFEST_SCRIPT, root);
  assert.equal(ml.status, 0, `the schema pins slot-name grammar, not scheme identity - a renamed declaration is still a valid manifest (mutation: remove the controlsDeclaredHits wiring from lint-bans' legs and the pair goes green-green, the drift walks through):\n${ml.stderr}`);
  const lb = runScript(BANS_SCRIPT, root);
  assert.equal(lb.status, 1, "the drift is caught by the controls-declared gate");
  assert.match(
    lb.stderr,
    /games[/\\]qa-gate[/\\]sim[/\\]index\.js:5:\d+: no-undeclared-controls-read \(controls\.buttons\.jump is not a declared slot/,
    `the undeclared read is cited file:line:col at the chain head (line 5 is c.buttons.jump.down):\n${lb.stderr}`,
  );
  const summaries = [...lb.stderr.matchAll(/lint-bans: (\d+) banned-API use\(s\)/g)];
  assert.equal(summaries.length, 1);
  assert.equal(Number(summaries[0]![1]), 1, "exactly the drifted read, not a cascade (mutation: repoint the manifest path and the count becomes 3 - every read undeclared - red here)");
});
