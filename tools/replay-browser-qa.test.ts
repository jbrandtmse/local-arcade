// Story 3.12 DW-7 closure (epics:756): the recorded hash LIST matches
// ACROSS ENGINES — the same committed fixture recording, the same shipped
// sim bytes, re-driven by the shipped core/contract/replayer.ts under Node
// AND under a real Chrome (CDP), the two engines' sample lists compared
// entry-for-entry. The determinism is structural (AD-4: the sim takes
// ctx.math/ctx.rng from the hand-written contract — moon-patrol/sim/index.js
// imports no engine transcendentals), and the transcendental battery leg
// below measures the V8 parity the DW-7 finding actually warned about, so
// the cross-engine claim rests on a measurement, not only on the import
// scan. Serve tier: the real Vite DEV graph on an ephemeral loopback port
// (the page imports the SAME source bytes the build seals — the fixture's
// bundleRef equals the served replayer's BUNDLE_REF constant); browser tier:
// launch()'s headless ephemeral-port + scratch-profile law, never 4639/
// 4641/5174. The page loads a module document (a served .ts source view),
// NOT the app boot — WebGL/loop noise stays out of this leg; only the
// three-free contract + sim graphs are dynamic-imported.
// Loud-skip idiom (l2-audit-qa): the browser legs skip with a REASON string
// when no Chrome binary exists; on a browser box they must execute.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createServer } from "vite";

import { discoverBrowser, launch } from "./browser/chrome.mjs";
import { CdpClient } from "./browser/cdp.mjs";
import { loadRecording, replayRecording, type ReplayRecording } from "../core/contract/index.ts";
import { gameRegistry } from "../generated/game-registry.ts";

const REPO = path.resolve(import.meta.dirname, "..");
const FIX_CLEAN = path.join(REPO, "tools", "fixtures", "replay-moon-patrol-clean.rec.json");
const haveBrowser = discoverBrowser("chrome") != null;

// The transcendental battery: the exact expressions run in BOTH engines,
// compared bit-for-bit on JSON round-trip (shortest-round-trip decimal —
// two engines that print the same number ARE bit-identical doubles). Every
// input avoids NaN/±Infinity (JSON cannot carry them); the battery is the
// DW-7 finding's subject, NOT the sim's determinism path (AD-4 keeps the
// shipped sims on hand-written contract math regardless of what this leg
// measures).
const BATTERY_EXPR = `(() => [
  Math.sin(0.5), Math.sin(Math.PI / 3), Math.cos(1), Math.tan(0.75),
  Math.asin(0.3), Math.exp(1.25), Math.log(7.5), Math.atan2(3.5, 4.25),
  Math.sqrt(2.5), Math.cbrt(9.75), Math.hypot(3, 4.5), Math.pow(1.1, 7),
  Math.PI, Math.sin(1e-9), Math.log1p(0.5), Math.sinh(0.5), Math.cosh(1.5),
])()`;
const nodeBattery: number[] = eval(BATTERY_EXPR) as number[];

const ENTRY = gameRegistry.find((e) => e.id === "moon-patrol")!;
const fixtureRaw = readFileSync(FIX_CLEAN, "utf8");

test("DW-7 battery: V8 parity measured, not assumed — the transcendental battery under Node and under the launched Chrome is BIT-IDENTICAL (every JSON-printed double round-trips equal)", { timeout: 120_000, skip: haveBrowser ? false : "loud skip: no Chrome binary on the standard paths or ARCADE_CHROME — the cross-engine claim needs a real second engine" }, async () => {
  const page = await withPage(async (evaluate) => {
    return (await evaluate(BATTERY_EXPR)) as number[];
  });
  assert.equal(page.length, nodeBattery.length);
  for (let i = 0; i < nodeBattery.length; i += 1) {
    assert.equal(JSON.stringify(page[i]), JSON.stringify(nodeBattery[i]), `battery entry ${String(i)} diverges between engines — DW-7 REOPENED at the engine tier (mutation: any real V8 divergence shows here as differing printed doubles)`);
  }
});

test("DW-7 cross-engine: the committed clean fixture re-driven by the SERVED core/contract/replayer.ts under Chrome reproduces the recording's hash list entry-for-entry — and equals Node's samples list (the DW-7 comparison object)", { timeout: 180_000, skip: haveBrowser ? false : "loud skip: no Chrome binary — cross-engine leg cannot run" }, async () => {
  // Node side FIRST: the same code path tools/replay.mjs takes.
  const nodeRec = loadRecording(fixtureRaw);
  const nodeRes = replayRecording(ENTRY.createSim, nodeRec);
  assert.equal(nodeRes.ok, true, "the Node side reproduces (the loop-command tier already pins this)");
  assert.deepEqual(nodeRes.samples, nodeRec.stateHashes, "the recorded list IS the Node samples list");

  const expr = `(async () => {
    const raw = ${JSON.stringify(fixtureRaw)};
    const idx = await import("/core/contract/index.ts");
    const simMod = await import("/games/moon-patrol/sim/index.js");
    const rec = idx.loadRecording(raw);
    const res = idx.replayRecording(simMod.createSim, rec);
    return { ok: res.ok, endReason: res.endReason, endTick: res.endTick, samples: res.samples, divergence: res.firstDivergence ?? null, recorded: rec.stateHashes, bundleRef: rec.bundleRef };
  })()`;
  const page = await withPage(async (evaluate) => {
    return (await evaluate(expr)) as {
      ok: boolean;
      endReason: string;
      endTick: number | null;
      samples: { tick: number; hash: string }[];
      divergence: unknown;
      recorded: { tick: number; hash: string }[];
      bundleRef: string;
    };
  });
  assert.equal(page.ok, true, `Chrome re-drive diverged: ${JSON.stringify(page.divergence)}`);
  assert.equal(page.endReason, "final");
  assert.equal(page.endTick, nodeRes.endTick, "the clean end lands at the same cycle in both engines");
  assert.deepEqual(page.samples, nodeRes.samples, "the two engines' sample lists are ENTRY-FOR-ENTRY equal (the DW-7 comparison)");
  assert.deepEqual(page.samples, page.recorded, "the Chrome drive matched every recorded hash — the committed fixture reproduces across engines");
});

/** Serves the repo over Vite DEV on an ephemeral loopback port, launches
 * Chrome, attaches a session, navigates to a served SOURCE document (module
 * text — the app boot never runs, three is never fetched), and hands the
 * leg an evaluate helper on that page. Teardown is total: session detach,
 * browser close (scratch profile removal), server close — each awaited. */
async function withPage<T>(fn: (evaluate: (expr: string) => Promise<unknown>) => Promise<T>): Promise<T> {
  const server = await createServer({
    configFile: path.join(REPO, "vite.config.ts"),
    root: REPO,
    logLevel: "error",
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  const addr = server.httpServer?.address();
  if (addr == null || typeof addr === "string") {
    // Close-before-rethrow (wedge postmortem law, room-voices idiom, Story
    // 3.17 rework): a throw with the listen socket open keeps this file's
    // runner child alive after its verdict and `node --test` never exits.
    await server.close().catch(() => undefined);
    throw new Error("vite dev server has no TCP address");
  }
  const base = `http://127.0.0.1:${String(addr.port)}`;
  // launch() moved INSIDE the try with a null-guarded close: before the fix
  // a launch() throw sat between the handle opens and the try, stranding
  // the open server (launch() itself cleans up its own child on a failed
  // boot — chrome.mjs timeout/exit branches — but nothing closed vite).
  let b: Awaited<ReturnType<typeof launch>> | null = null;
  try {
    b = await launch("chrome");
    const cdp = await CdpClient.connect(b.wsUrl);
    const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
    const session = await cdp.attachTo(targetId);
    await cdp.pageEnable(session);
    await cdp.runtimeEnable(session);
    const load = cdp.waitFor("Page.loadEventFired", 20_000, session);
    await cdp.pageNavigate(`${base}/generated/build-identity.ts`, session);
    await load;
    return await fn(async (expr) => cdp.evaluate(expr, session, { awaitPromise: true }));
  } finally {
    if (b != null) await b.close().catch(() => undefined);
    await server.close();
  }
}
