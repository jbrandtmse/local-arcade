// Windows spawn-load law for the gate-spawn suites — ONE owner (Story 3.4
// review: three suites had hand-triplicated this retry with divergent
// null-status edges). Under test-runner load a spawned node process can
// abort AT STARTUP with an NTSTATUS crash code (0xC0000000+ — 0xC0000409
// observed), i.e. the leg never RAN, so the code is not a verdict: retry the
// deterministic leg. A real gate code (0/1/2) and a signal kill (status
// null) are returned exactly as spawned — never coerced, never a silent
// pass; after the retry budget the crash status is returned so the caller's
// assertion reds with the code visible. Callers that contract "green or
// throw" map the returned shape themselves.
import { spawnSync } from "node:child_process";
import process from "node:process";

export interface SpawnedGate {
  status: number | null;
  stdout: string;
  stderr: string;
}

export function spawnGate(script: string, args: readonly string[]): SpawnedGate {
  let last: SpawnedGate = { status: null, stdout: "", stderr: "" };
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
    last = { status: res.status, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
    if (last.status === null || last.status < 0xc0000000) return last;
  }
  return last;
}
