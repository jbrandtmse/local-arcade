// Story 3.7 (AD-17/AD-18, DW-44/DW-12 tier): browser-binary discovery and
// lifecycle for the L2 room audit — ZERO new dependencies (no
// puppeteer/playwright/chrome-launcher: a new package is an escalation,
// not a shortcut). Discovery: standard install paths per kind, each kind
// overridable by env (ARCADE_CHROME / ARCADE_EDGE); a miss exits 2 naming
// EVERY probed path — never a silent skip (the gate grammar: usage 2 /
// red 1 / green 0).
// Lifecycle law (hermetic runtime): the audit starts its OWN browser —
// --headless=new, --remote-debugging-port=0 (EPHEMERAL: the fixed dev
// ports 4639/4641 belong to app-serve and the owner's :5174 dev server,
// the audit never binds them), a scratch --user-data-dir under the OS
// temp dir (never the developer's profile), and the DevToolsActivePort
// file inside that dir answers the port + websocket path question. Teardown
// is guaranteed: launch() returns a handle whose close() kills the process
// (kill + await exit) and removes the scratch dir, whatever the caller did
// in between.

import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import process from "node:process";

/** The enforced targets (AD-17): Chrome AND Edge. */
export const BROWSER_KINDS = ["chrome", "edge"];

/** Standard install paths, probed IN ORDER, per kind. Linux paths ride for
 * the droplet/CI posture (the scheduled regression runs headless Chrome
 * there); Windows paths are this machine's. Env override names are exact. */
export const STANDARD_PATHS = {
  chrome: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
  ],
  edge: [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/microsoft-edge",
    "/usr/bin/microsoft-edge-stable",
  ],
};

export const ENV_OVERRIDE = { chrome: "ARCADE_CHROME", edge: "ARCADE_EDGE" };

/** Pure discovery helper (pinned at the l2-audit.test.ts tier): env
 * override wins ONLY when that path exists (a stale override must not
 * hijack a real install into a spawn failure — the miss message still
 * names it), else the FIRST existing standard path; null = miss. */
export function discoverBrowser(kind, env = process.env, exists = existsSync) {
  const fromEnv = env[ENV_OVERRIDE[kind]];
  if (typeof fromEnv === "string" && fromEnv !== "" && exists(fromEnv)) return fromEnv;
  return STANDARD_PATHS[kind].find((p) => exists(p)) ?? null;
}

/** The probed-path citation for the exit-2 line: every standard path AND
 * the env override name, per kind — the miss message names all of them. */
export function probedPathsMessage(kinds) {
  const parts = kinds.map(
    (k) => `${k}: env ${ENV_OVERRIDE[k]} or ${STANDARD_PATHS[k].join(" | ")}`,
  );
  return `no browser binary found — ${parts.join("; ")}`;
}

/** Parse the DevToolsActivePort file: line 1 = port, line 2 = ws path. */
export function parseDevToolsActivePort(text) {
  const lines = text.split(/\r?\n/);
  const port = Number.parseInt(lines[0] ?? "", 10);
  const wsPath = (lines[1] ?? "").trim();
  if (!Number.isInteger(port) || port <= 0 || wsPath === "") return null;
  return { port, wsPath };
}

/** Launch one headless browser instance. args extends the fixed flags
 * (the WebGL2-less failure-block leg passes --disable-3d-apis). Returns
 * { wsUrl, close }; close() is guaranteed-safe (double close no-ops). */
export async function launch(kind, { args = [], timeoutMs = 20000 } = {}) {
  const exe = discoverBrowser(kind);
  if (exe == null) throw new Error(probedPathsMessage([kind]));
  const userDataDir = mkdtempSync(path.join(os.tmpdir(), "arcade-l2-profile-"));
  const child = spawn(exe, [
    "--headless=new",
    "--remote-debugging-port=0", // ephemeral, loopback: never 4639/4641/5174
    `--user-data-dir=${userDataDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    ...args,
  ], { stdio: "ignore" });
  // One exit latch, registered at spawn: a signal-death still resolves it
  // (the event fires once), so close() and the timeout branch can await a
  // dead process without hanging on an exit event that already happened.
  const exitLatch = new Promise((resolve) => child.once("exit", resolve));
  const portFile = path.join(userDataDir, "DevToolsActivePort");
  const deadline = Date.now() + timeoutMs;
  let parsed = null;
  while (parsed == null) {
    if (child.exitCode != null) {
      rmSync(userDataDir, { recursive: true, force: true });
      throw new Error(
        `${kind} (pid ${child.pid}) exited (${String(child.exitCode)}) before publishing DevToolsActivePort at ${portFile}`,
      );
    }
    if (Date.now() > deadline) {
      // Await the exit BEFORE rmSync: on Windows the dying process still
      // grips the profile dir and the rmSync races it into EBUSY.
      child.kill("SIGKILL");
      await exitLatch;
      rmSync(userDataDir, { recursive: true, force: true });
      throw new Error(`${kind} did not write DevToolsActivePort under ${userDataDir} within ${String(timeoutMs)} ms`);
    }
    if (existsSync(portFile)) {
      try {
        parsed = parseDevToolsActivePort(readFileSync(portFile, "utf8"));
      } catch {
        parsed = null; // the file is mid-write; keep polling
      }
    }
    if (parsed == null) await new Promise((r) => setTimeout(r, 50));
  }
  let closed = false;
  const wsUrl = `ws://127.0.0.1:${String(parsed.port)}${parsed.wsPath}`;
  return {
    kind,
    pid: child.pid,
    wsUrl,
    async close() {
      if (closed) return;
      closed = true;
      // signalCode joins the null test: a process killed by a signal keeps
      // exitCode null while its exit event has ALREADY fired — the old
      // once("exit") wait would then hang forever.
      if (child.exitCode == null && child.signalCode == null) {
        child.kill("SIGKILL");
        await exitLatch;
      }
      rmSync(userDataDir, { recursive: true, force: true });
    },
  };
}
