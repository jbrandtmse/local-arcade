// Story 3.7 QA (AD-8 L2, AD-17/AD-18, the gate grammar): the audit CLI's
// hermetic and failure posture under REAL conditions - the rows the
// implement tier could only source-pin or reason about:
//  - two concurrent full-CLI runs prove the ephemeral-port law and the
//    per-launch scratch user-data-dir law survive a race (a shared port or
//    a locked profile would red the second run);
//  - a browser path that EXISTS but fails to launch reddens (exit 1,
//    citation line, executed-leg census) - the never-silent-skip law at the
//    CLI tier, bounded by the launcher's own timeout;
//  - a stale env override falls back to the installed browser (the
//    discovery law's CLI half: it never hijacks a real install);
//  - an unknown flag is a usage error (exit 2).
// Every leg skips LOUDLY (reason string) when no browser binary or no
// dist/ is present; on this machine both exist and the legs execute.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { discoverBrowser } from "./browser/chrome.mjs";
import { spawnGate } from "./spawn-retry.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const AUDIT = path.join(ROOT, "tools", "l2-audit.mjs");

const haveBrowser = discoverBrowser("chrome") != null;
const haveDist = existsSync(path.join(ROOT, "dist", "index.html"));

interface CliRun {
  code: number | null;
  out: string;
  err: string;
}
function spawnAudit(args: readonly string[], env: Record<string, string> = {}): Promise<CliRun> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [AUDIT, ...args], { env: { ...process.env, ...env } });
    let out = "";
    let err = "";
    child.stdout.on("data", (d) => (out += String(d)));
    child.stderr.on("data", (d) => (err += String(d)));
    child.on("close", (code) => resolve({ code, out, err }));
    child.on("error", reject);
  });
}

test("hermetic posture (QA): two CONCURRENT full-CLI audits both go GREEN over the same dist/ - each served its own EPHEMERAL loopback port (cited in its boot line, the two ports differ) and each browser got its own scratch user-data-dir (a locked shared profile would red the second launch) - the fixed dev ports belong to no one here", { timeout: 300_000, skip: haveBrowser && haveDist ? false : "loud skip: this leg needs a browser binary AND dist/ (run npm run build) - it never runs silently" }, async () => {
  const [a, b] = await Promise.all([
    spawnAudit(["--root", ROOT, "--quick"]),
    spawnAudit(["--root", ROOT, "--quick"]),
  ]);
  assert.equal(a.code, 0, `audit A must go green concurrently\n${a.stderr}`);
  assert.equal(b.code, 0, `audit B must go green concurrently\n${b.stderr}`);
  assert.match(a.out, /L2 GREEN/u, "A cited its green verdict");
  assert.match(a.out, /5 legs \(quick smoke subset\)/u, "A executed exactly its five quick-subset legs");
  assert.match(b.out, /L2 GREEN/u, "B cited its green verdict");
  assert.match(b.out, /5 legs \(quick smoke subset\)/u, "B executed exactly its five quick-subset legs");
  const portOf = (out: string): string | undefined => /http:\/\/127\.0\.0\.1:(\d+)/.exec(out)?.[1];
  const pa = portOf(a.out);
  const pb = portOf(b.out);
  assert.ok(pa != null && pb != null, "both boot lines cite their served http://127.0.0.1:<port>/ base");
  assert.notEqual(pa, pb, `the two audits served distinct ephemeral ports (${pa} vs ${pb}) - listen(0) never collides (mutation: hardcode a port in serveDist and the second run's server errors or hijacks the first - red here)`);
  assert.notEqual(pa, "5174");
  assert.notEqual(pb, "5174");
});

test("launch-failure grammar (spawned, QA): a browser path that exists but fails to launch - an exe that exits before publishing DevToolsActivePort (calc.exe) and a non-exe file (package.json) - reddens with exit 1, a citation line, and the executed-leg census, NEVER a silent skip and NEVER usage-2 (bounded by the launcher's own timeout)", { timeout: 180_000, skip: haveDist ? false : "loud skip: dist/ missing - run npm run build first" }, async () => {
  const notBrowser = path.join(ROOT, "package.json");
  const gui = await spawnAudit(["--root", ROOT, "--quick"], { ARCADE_CHROME: "C:\\Windows\\System32\\calc.exe", ARCADE_EDGE: "C:\\Windows\\System32\\calc.exe" });
  assert.equal(gui.code, 1, `a present-but-unlaunchable browser is a RED verdict (exit 1), not a skip and not a usage error (stderr: ${gui.err.slice(0, 300)})`);
  assert.match(gui.err, /l2-audit: harness: L2 red/u, "the failure carries the citation grammar");
  assert.match(gui.err, /DevToolsActivePort/u, "the message names what the launch never published");
  assert.match(gui.err, /legs executed before the red/u, "the executed-leg census prints even at this early red");
  const nonExe = await spawnAudit(["--root", ROOT, "--quick"], { ARCADE_CHROME: notBrowser, ARCADE_EDGE: notBrowser });
  assert.equal(nonExe.code, 1, "a non-executable override also reddens (exit 1), never exits 0");
  assert.match(nonExe.err, /l2-audit: harness: L2 red/u, "and it too rides the citation grammar, not a bare uncaught crash");
});

test("stale env override (spawned, QA): a bogus ARCADE_CHROME never hijacks the installed browser - the audit falls back to the standard path and goes GREEN, and the bogus path appears nowhere (the discovery law at the CLI tier, not just the pure tier)", { timeout: 180_000, skip: haveBrowser && haveDist ? false : "loud skip: needs a real installed browser + dist/ to prove the FALLBACK" }, async () => {
  const stale = await spawnAudit(["--root", ROOT, "--quick"], { ARCADE_CHROME: "C:\\arcade-qa\\no-such-browser.exe" });
  assert.equal(stale.code, 0, `a stale override falls back to the installed Chrome and proves the room (stderr: ${stale.err.slice(0, 300)})`);
  assert.ok(!stale.out.includes("no-such-browser") && !stale.err.includes("no-such-browser"), "the stale override path is never used, so it is never cited");
  assert.match(stale.out, /L2 GREEN/u, "the fallback run went green over the installed browser");
  assert.match(stale.out, /5 legs \(quick smoke subset\)/u, "and executed the full quick census");
});

test("unknown flag grammar (spawned, QA): --nope is a usage error (exit 2, names the flag and the USAGE line) - every gate flag is enumerated or the audit could grow silent options", () => {
  const r = spawnGate(AUDIT, ["--root", ROOT, "--nope"]);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /unknown flag --nope/u);
  assert.match(r.stderr, /usage: node tools\/l2-audit\.mjs/u);
});
