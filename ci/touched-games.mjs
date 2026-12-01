#!/usr/bin/env node
// Touched-game mapping (Story 3.2, AD-20 cadence): a changed-path list in,
// the per-game L1 selection out. Paths under games/<id>/ map to that game
// id (deduped, sorted); ANY other changed path (core/**, ci/**, generated/,
// package.json, ...) means the per-game scoping can no longer be trusted
// and the script emits the run-all signal `ALL` alongside the ids. The CI
// job reads `ALL` to run every game's L1 leg; otherwise it runs the named
// ids. Thin mapping only — no git dependency here (the workflow supplies
// the changed paths), no verdict, no gate logic.
//
// Conventions: `--files <p1,p2,...>` (comma-separated; the workflow joins
// git's line output with tr), a flag without its value is a usage error
// (exit 2), and running WITHOUT --files is a usage error too — a forgotten
// argument must not silently green as "nothing touched". Paths are
// normalized to forward slashes. Empty list => no output, exit 0: nothing
// changed, nothing to run.
//
// Protocol limitation (CR pass): a changed path containing a comma,
// quote, or newline is emitted git-QUOTED and sliced wrong by this comma
// protocol. Every failure mode there lands on the safe side — a phantom
// id the caller's `games/$g` dir check skips, or a non-mapping fragment
// that flips the run-all signal — and repo paths stay comma-free
// (kebab-case ids, AD-12; no quoted path has ever crossed this seam).

import process from "node:process";

const args = process.argv.slice(2);
const filesIdx = args.indexOf("--files");
if (filesIdx < 0) {
  console.error("touched-games: --files <path,path,...> is required (the changed-path list; the caller owns where it comes from)");
  process.exit(2);
}
if (args[filesIdx + 1] === undefined) {
  console.error("touched-games: --files requires a value (the comma-separated changed-path list)");
  process.exit(2);
}
const raw = args[filesIdx + 1];
const paths = raw === "" ? [] : raw.split(",");

const ids = new Set();
let runAll = false;
for (const p0 of paths) {
  const p = p0.trim().replace(/\\/g, "/").replace(/^\.\//, "");
  if (p === "") continue;
  const parts = p.split("/").filter((s) => s !== "");
  // games/<id>… maps to that game (a whole-game path is still
  // attributable); a bare `games` entry is an unattributable change to the
  // whole tree.
  if (parts.length >= 2 && parts[0] === "games" && parts[1] !== "") {
    ids.add(parts[1]);
  } else {
    runAll = true;
  }
}

const sorted = [...ids].sort();
if (runAll) console.log("ALL");
for (const id of sorted) console.log(id);
