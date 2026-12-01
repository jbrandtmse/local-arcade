// Story 3.2 pinning: the touched-game mapping helper — changed-path list
// (explicit --files, no git dependency) to game ids + the run-all signal.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dirname, "touched-games.mjs");

function run(files: string): { status: number; lines: string[] } {
  try {
    const out = execFileSync(process.execPath, [SCRIPT, "--files", files], { encoding: "utf8" });
    return { status: 0, lines: out.split("\n").filter((l) => l !== "") };
  } catch (err) {
    const e = err as { status?: number; stdout?: string };
    return { status: e.status ?? 1, lines: (e.stdout ?? "").split("\n").filter((l) => l !== "") };
  }
}

// I/O matrix row, verbatim: games/moon-patrol/sim/… + core/loop.ts.
test("a game path plus a core path yields the touched id AND the run-all signal", () => {
  const res = run("games/moon-patrol/sim/world_physics.js,core/loop.ts");
  assert.deepEqual(res.lines, ["ALL", "moon-patrol"], "ALL + the id (mutation: treat core paths as ignorable and the run-all signal disappears — a core change would then skip untouched-but-dependent games):\n" + res.lines.join("\n"));
});

test("pure game changes name the games only — sorted, deduped, no run-all", () => {
  const res = run("games/zeta/sim/a.js,games/alpha/manifest.json,games/zeta/presentation/adapter.js");
  assert.deepEqual(res.lines, ["alpha", "zeta"], `sorted unique ids, no ALL (mutation: key runAll off ids.size and the ALL line rides this fixture — red here):\n${res.lines.join("\n")}`);
});

test("core-only and root-file changes are the run-all signal alone", () => {
  assert.deepEqual(run("core/loop.ts").lines, ["ALL"]);
  assert.deepEqual(run("package.json,ci/lint-bans.mjs").lines, ["ALL"]);
  assert.deepEqual(run("generated/game-registry.ts").lines, ["ALL"], "a rebuilt registry can touch every game's L1 (mutation: map generated/ to nothing and registry drift runs no L1 in CI — red here)");
});

test("back-slash and ./ spellings normalize; a bare games entry is run-all; the whole-game path is the id", () => {
  assert.deepEqual(run("games\\moon-patrol\\sim\\world.js").lines, ["moon-patrol"], "windows-spelled paths normalize (mutation: drop the back-slash normalization in touched-games.mjs and this path maps to ALL — the deepEqual reddens; a windows-spelled CI list would then run every game's L1 forever)");
  assert.deepEqual(run("./games/moon-patrol/manifest.json").lines, ["moon-patrol"]);
  assert.deepEqual(run("games").lines, ["ALL"], "the tree itself is unattributable");
  assert.deepEqual(run("games/moon-patrol").lines, ["moon-patrol"]);
});

test("empty list is silent green (nothing changed, nothing to run); the flag is required and needs a value", () => {
  assert.deepEqual(run("").lines, [], "no changed paths — no selection (mutation: make the empty list emit ALL and a docs-only push burns every game's L1 every time — red here)");
  let noFlag = 0;
  try {
    execFileSync(process.execPath, [SCRIPT], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    noFlag = (err as { status?: number }).status ?? 1;
  }
  assert.equal(noFlag, 2, "running without --files must not silently mean 'nothing touched' (mutation: default the list to empty and a forgotten CI argument greens every run)");
  let noValue = 0;
  let errText = "";
  try {
    execFileSync(process.execPath, [SCRIPT, "--files"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (err) {
    const e = err as { status?: number; stderr?: string };
    noValue = e.status ?? 1;
    errText = e.stderr ?? "";
  }
  assert.equal(noValue, 2, `--files without a value is a usage error:\n${errText}`);
  assert.match(errText, /--files requires a value/);
});
