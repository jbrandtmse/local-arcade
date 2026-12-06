// Story 3.15 (spec AC2-AC6 + AC9, Decided 1's machine tier): the deploy
// POSTURE suite over the repo-side templates — deploy/nginx/arcade.conf,
// deploy/provision.sh, deploy/deploy.sh,
// deploy/systemd/arcade-report-ingest.service, deploy/README.md and the
// deploy job's step order inside .github/workflows/deploy.yml.
//
// Decided 1 (the outward boundary, ratified): NOTHING here goes outward.
// The suite parses the templates (directive inventories, guard strings,
// systemd ExecStart tokens), compares cross-file numbers it DERIVES
// (conf body cap vs core/tuning.ts's RECORDING_BYTE_BUDGET_BYTES; unit
// --port vs the conf's proxy_pass port; provision's Node major vs
// package.json engines), and reads the git INDEX blobs through the
// hermetic executed-git idiom of ci/ci-config.test.ts (:139-169) for the
// LF law. It never execs a deploy script, never touches ssh/rsync/scp,
// never reaches a droplet — the scans that enforce exactly that (the
// outward-execution scan, the rsync-single-site scan, the authority
// scan) are legs of this file. Story 3.16 (dev-gate ruling 12) adds the
// DW-110 runbook EXECUTION legs: the README's LOCAL verify commands (a
// `node -e` envelope unwrap and `tools/replay.mjs`) are extracted from
// the runbook and run verbatim against a locally-spawned ingest
// (ephemeral port, temp store, own session's process) — every verb is
// repo-local; the outward boundary above stands unchanged and its scans
// still bite (the runbook's scp/ssh/find halves are never execed here —
// the pull is a local copy stand-in, the clear its documented shape).
//
// The pin law is CONTENT, never line counts (lead ruling 9's nit), and
// every checked-out repo file is read through ONE CRLF-normalizing
// reader (the house idiom since 3.10 — the same law keeps this suite
// honest on any checkout platform).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { RECORDING_BYTE_BUDGET_BYTES } from "../core/tuning.ts";
import { stripComments } from "../ci/scan-support.mjs";
import { buildReportPayload } from "../core/report.ts";
import { BUNDLE_REF } from "../generated/build-identity.ts";
import type { RunRecording } from "../core/recorder.ts";

const REPO = path.resolve(import.meta.dirname, "..");

function readRepoText(absPath: string): string {
  return readFileSync(absPath, "utf8").replace(/\r\n/g, "\n");
}

const CONF_PATH = path.join(REPO, "deploy", "nginx", "arcade.conf");
const PROVISION_PATH = path.join(REPO, "deploy", "provision.sh");
const DEPLOY_SH_PATH = path.join(REPO, "deploy", "deploy.sh");
const UNIT_PATH = path.join(REPO, "deploy", "systemd", "arcade-report-ingest.service");
const README_PATH = path.join(REPO, "deploy", "README.md");
const DEPLOY_YML_PATH = path.join(REPO, ".github", "workflows", "deploy.yml");

const conf = () => readRepoText(CONF_PATH);
const provision = () => readRepoText(PROVISION_PATH);
const deploySh = () => readRepoText(DEPLOY_SH_PATH);
const unit = () => readRepoText(UNIT_PATH);

// The launch-gate if-string, byte-exact from the spec (AC5) — the pair of
// ci/ci-config.test.ts's byte pin; this copy exists so the deploy.sh
// double guard and the YAML clause are witnessed TOGETHER (the never-
// split pair: a single-layer gate drifts the day someone rewrites the
// YAML — Decided 3).
const EXACT_IF =
  "(github.event_name == 'workflow_dispatch' || (github.event_name == 'push' && github.ref == 'refs/heads/main')) && vars.LAUNCH_GATE == 'open'";

// The hermetic executed-git idiom of ci/ci-config.test.ts (:139-169,
// reused by AC4(iv) below): a deliberately-ABSENT GIT_CONFIG_GLOBAL /
// GIT_CONFIG_SYSTEM pair plus an explicit core.autocrlf=false — a global
// line-ending or attribute setting on the runner can neither rewrite the
// witnessed bytes nor leak warnings into the run. Shared by the
// index-blob leg (AC4(iv)) and the DW-95 attribute-RESOLUTION leg.
const NO_GIT_CONFIG = path.join(REPO, "ci", "no-such-git-config-hermetic"); // deliberately absent
function gitHermetic(...gitArgs: string[]): string {
  return execFileSync("git", ["-c", "core.autocrlf=false", "-C", REPO, ...gitArgs], {
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: NO_GIT_CONFIG, GIT_CONFIG_SYSTEM: NO_GIT_CONFIG },
  });
}

test("the deploy templates exist (mutation: delete any one — the public posture loses its repo-side home and its owner runbook, red here)", () => {
  for (const [label, p] of [
    ["deploy/nginx/arcade.conf", CONF_PATH],
    ["deploy/provision.sh", PROVISION_PATH],
    ["deploy/deploy.sh", DEPLOY_SH_PATH],
    ["deploy/systemd/arcade-report-ingest.service", UNIT_PATH],
    ["deploy/README.md", README_PATH],
    [".github/workflows/deploy.yml", DEPLOY_YML_PATH],
  ] as const) {
    assert.ok(existsSync(p), `${label} exists — Story 3.15 lands it (mutation: delete it and the posture it pins is aspiration prose, red here)`);
  }
});

test("AC3 HTTPS-only settle: 80 -> 301 https, listen 443 ssl, certbot-managed cert paths (DW-30's https settle beside the mint — mutation: remove the 301 or the 443 listen and a public http origin survives, red here)", () => {
  const text = conf();
  assert.match(text, /listen 80;/, "the port-80 server exists to redirect (mutation: delete it and plain http just 404s at the socket instead of settling to https, red here)");
  assert.match(text, /return 301 https:\/\/\$host\$request_uri;/, "the redirect is a 301 to https at the SAME host (AC3's HTTPS-only; mutation: downgrade to 302 and the settle weakens — red here)");
  assert.match(text, /listen 443 ssl;/, "the 443 ssl listen (mutation: delete it and there is no https server at all, red here)");
  assert.match(text, /ssl_certificate \/etc\/letsencrypt\/live\/arcade\.example\/fullchain\.pem;/, "the cert path rides the certbot live dir under the PLACEHOLDER name (owner sed + certbot --nginx replace it — Decided 3)");
  assert.match(text, /ssl_certificate_key \/etc\/letsencrypt\/live\/arcade\.example\/privkey\.pem;/, "and the key path (mutation: hand-write a self-signed path here and the certbot law breaks, red here)");
});

test("AC3 HSTS + CSP directive set (Decided 6's carve pinned to the shipped surface): the CSP is the single origin's strict set — default-src/script-src/style-src+inline-carve/img-src+data-carve/connect-src/object-src/frame-ancestors/base-uri/upgrade-insecure-requests", () => {
  const text = conf();
  assert.match(text, /add_header Strict-Transport-Security "max-age=\d+/, "HSTS is set with a max-age (mutation: drop the header and the https settle stops being sticky — red at AC8's settle too)");
  const csp = /add_header Content-Security-Policy "([^"]+)"/.exec(text);
  assert.ok(csp, "the CSP header is present (mutation: delete it and the sealed property's runtime mirror is gone, red here)");
  const directives = csp![1]!.split(";").map((d) => d.trim());
  for (const d of [
    "default-src 'self'",
    "script-src 'self'", // zero inline JS — vite injects none beyond the module tags
    "style-src 'self' 'unsafe-inline'", // the Decided 6 carve: index.html's inline envelope style (:8-19, byte-untouched)
    "img-src 'self' data:", // the Decided 6 carve: index.html's data: favicon (:7, byte-untouched)
    "connect-src 'self'", // the /api/report exception is SAME-origin — 'self' covers CAP-13 without widening
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "upgrade-insecure-requests",
  ]) {
    assert.ok(directives.includes(d), `the CSP carries \`${d}\` (mutation: strip this directive and its planted-removal witness reddens right here)`);
  }
  assert.ok(!/https?:\/\//.test(csp![1]!), "no external origin appears in the CSP — single origin (NFR-4); the seal proves zero-external, this header mirrors it");
});

test("AC3 rate limiting + the /api/report proxy pair: limit_req_zone on $binary_remote_addr, limit_req on the one route, proxy_pass to the ingest on 127.0.0.1, and the XFF append the ingest's --trusted-proxy law reads RIGHTMOST (the never-split nginx<->ingest pair — DW-109)", () => {
  const text = conf();
  assert.match(text, /limit_req_zone \$binary_remote_addr zone=report:10m rate=\d+r\/m;/, "the coarse limiter keys the BINARY REMOTE ADDR (mutation: delete the zone and the limit_req below names a nonexistent zone — red here)");
  assert.match(text, /location \/api\/report \{[^}]*limit_req zone=report/, "the limiter is APPLIED at /api/report (mutation: drop the limit_req line and the route is unthrottled at the edge — the ingest's last-line limiter stays alone, red here)");
  assert.match(text, /location \/api\/report \{[^}]*proxy_pass http:\/\/127\.0\.0\.1:8787;/, "the route proxies to the ingest's loopback port (cross-file leg below pins the equality against the systemd unit)");
  assert.match(text, /location \/api\/report \{[^}]*proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;/, "nginx APPENDS the true peer to XFF (the DW-109 pair: without this line the ingest's --trusted-proxy flag has nothing rightmost to read — shipping the forwarder without the flag-aware ingest is the pair's RED, Decided 4)");
});

test("AC3 client_max_body_size DERIVES from the tuning row: the conf cap == 2 x RECORDING_BYTE_BUDGET_BYTES (imported, never a second literal — mutation: flip the conf to 1m and nginx 413-pre-empts a valid report, red naming the conf)", () => {
  const text = conf();
  const size = /client_max_body_size\s+(\d+)m\s*;/.exec(text);
  assert.ok(size, "the conf carries a client_max_body_size <N>m row (mutation: delete it and nginx's 1m default pre-empts the ingest's named 413, red here)");
  const confBytes = Number(size![1]) * 1024 * 1024;
  assert.equal(
    confBytes,
    2 * RECORDING_BYTE_BUDGET_BYTES,
    `the nginx body cap (${size![1]}m = ${String(confBytes)} bytes) equals the ingest's MAX_BODY_BYTES = 2 x RECORDING_BYTE_BUDGET_BYTES (core/tuning.ts:147 — the imported row, this leg is the cross-file drift pin the spec names: a tuning bump or a conf flip without the other reddens HERE)`,
  );
});

test("AC3 the nginx conf is parseable structure (balanced braces, two server blocks, exactly the placeholder server_name) and names no real arcade domain", () => {
  const text = conf();
  const opens = (text.match(/\{/g) ?? []).length;
  const closes = (text.match(/\}/g) ?? []).length;
  assert.ok(opens >= 3 && opens === closes, `braces balance (${String(opens)}/${String(closes)}) — a template that cannot parse is comment-truth in YAML-adjacent form`);
  const names = [...text.matchAll(/^\s*server_name\s+([^;]+);/gm)].map((m) => m[1]!.trim());
  assert.ok(names.length >= 2, "both server blocks declare a server_name (mutation: delete one and the placeholder law stops covering every block)");
  for (const n of names) {
    assert.equal(n, "arcade.example", "every server_name is the arcade.example PLACEHOLDER (Decided 3: the real name is OQ-9 launch-prep, sed-replaced from $ARC_DOMAIN by provision.sh — mutation: commit a real hostname here and AC5(iii) reddens)");
  }
});

test("AC3/AC4 provision.sh: owner-executed posture, set -euo pipefail, the ARC_DOMAIN refuse, upstream NodeSource + nginx.org repo lines, the NGINX_MIN_VERSION=1.30.7 floor + dpkg --compare-versions refuse, certbot issuance + renew-dry-run", () => {
  const text = provision();
  assert.match(text, /^#!\/usr\/bin\/env bash/m, "the shebang lands the rsync'd bash on the droplet (the LF index leg keeps it executable bytes)");
  assert.match(text, /set -euo pipefail/, "the house guard posture (mutation: drop it and a mid-script failure half-provisions a droplet, red here)");
  assert.match(text, /: "\$\{ARC_DOMAIN:\?/, "the ARC_DOMAIN refuse — no silent placeholder provisioning (mutation: delete it and certbot issues for nobody, red here)");
  assert.match(text, /https:\/\/deb\.nodesource\.com\/node_/, "Node from the upstream NodeSource repo line (mutation: delete it and the droplet drifts to distro Node, red here — NFR-6 reproducibility)");
  assert.match(text, /https:\/\/nginx\.org\/packages/, "nginx from the UPSTREAM nginx.org packages repo, never distro backports (Decided 8; mutation: delete this line and the >=1.30.7 law becomes aspiration prose — the planted-removal witness AC3 names)");
  assert.match(text, /NGINX_MIN_VERSION="1\.30\.7"/, "the version floor is repo-pinned verbatim (epics.md:798 falsified at the repo tier — the droplet's live nginx -v is the owner's proof, Decided 8)");
  assert.match(text, /dpkg --compare-versions .* ge "\$NGINX_MIN_VERSION"/, "the refuse compares against the floor (mutation: drop the refuse and a distro backport nginx installs green, red here)");
  assert.match(text, /certbot --nginx -d "\$ARC_DOMAIN"/, "certbot issuance through the installed conf (mutation: delete it and the 443 server points at certs that never exist, red here)");
  assert.match(text, /certbot renew --dry-run/, "renewal is PROVED at provision time (mutation: drop it and the cert silently expires in 90 days — the AC3 planted-removal witness, red here)");
});

test("AC4 cross-file Node major: provision's NODE_MAJOR literal == package.json engines major (mutation: bump engines alone and the droplet provisions the wrong interpreter — the droplet leg REDs naming provision)", () => {
  const pkg = JSON.parse(readRepoText(path.join(REPO, "package.json"))) as { engines: { node: string } };
  const engineMajor = /\d+/.exec(pkg.engines.node)?.[1] ?? /\d+/.exec(pkg.engines.node)![0]!;
  const provisionMajor = /NODE_MAJOR="(\d+)"/.exec(provision())?.[1];
  assert.ok(provisionMajor, "provision.sh carries the NODE_MAJOR literal (mutation: parameterize it away and the droplet's interpreter major has no repo-side home — red here)");
  assert.equal(provisionMajor, engineMajor, `provision NODE_MAJOR ${provisionMajor} must equal engines major ${engineMajor} (the same cross-check the ci-config workflow legs run — bump one, both droplet legs redden)`);
});

test("AC5 deploy.sh double guards: the LAUNCH_GATE refuse names OQ-9, and the main-ref guard carries the OWNER_CONFIRM escape (the never-split pair with deploy.yml's if-string — a single-layer gate drifts on the next YAML rewrite)", () => {
  const text = deploySh();
  assert.match(text, /set -euo pipefail/, "the same house guard posture as provision.sh");
  for (const v of ["DROPLET_HOST", "DROPLET_USER", "DROPLET_SSH_KEY", "DROPLET_KNOWN_HOSTS"]) {
    assert.match(text, new RegExp(`: "\\$\\{${v}:\\?`), `the ${v} refuse — the four named secrets are REQUIRED, never defaulted (mutation: default it to empty and a deploy can half-run against nobody, red here)`);
  }
  assert.match(text, /\$\{LAUNCH_GATE:-\}" != "open"/, "the LAUNCH_GATE refuse (gate layer two — deploy.yml's if: is layer one; Decided 3)");
  assert.match(text, /LAUNCH_GATE[\s\S]{0,400}OQ-9/, "the refusal NAMES OQ-9 so the operator learns WHY launch is gated (SPEC.md:145, spine:374 — mutation: strip OQ-9 from the message and the refuse no longer cites the gate's source, red here)");
  assert.match(text, /refs\/heads\/main/, "the main-ref guard (mutation: delete it and a hand-run off a feature branch can ship, red here)");
  assert.match(text, /OWNER_CONFIRM/, "the owner-dispatch/hand-run escape is EXPLICIT (mutation: remove the escape and owner runbook deploys break — mutation: remove the guard instead and any ref ships, red here)");
});

test("AC4 deploy.sh is a droplet-disposable rsync deploy: rsync -az --delete for BOTH the web root and the service root, the named exclude list, StrictHostKeyChecking=yes, and the nginx -t gate BEFORE the reload", () => {
  const text = deploySh();
  const deletes = (text.match(/rsync -az --delete/g) ?? []).length;
  assert.ok(deletes >= 2, `rsync -az --delete appears for BOTH dist/ -> web root and the repo subset -> service root (found ${String(deletes)}) — NFR-6's droppability law (mutation: strip --delete and the droplet accretes rot — the AC4(i) planted witness, red here)`);
  for (const ex of [".git", "node_modules", "dist", "_bmad-output", "evidence", "report-store"]) {
    assert.ok(text.includes(`--exclude ${ex}`), `the repo-subset exclude list names ${ex} (mutation: drop an exclude and the service root grows build history or store bytes it must not own, red here)`);
  }
  assert.match(text, /StrictHostKeyChecking=yes/, "host-key strictness — no interactive trust prompt in a script (mutation: set =no or drop it and MITM becomes the default posture, red here)");
  const testAt = text.indexOf("nginx -t");
  const reloadAt = text.indexOf("systemctl reload nginx");
  assert.ok(testAt >= 0 && reloadAt >= 0 && testAt < reloadAt, "nginx -t gates the reload (mutation: swap the order and a broken conf takes the site down, red here)");
  assert.match(text, /systemctl restart arcade-report-ingest/, "the ingest unit restarts after the sync (mutation: drop it and the running ingest serves the OLD code tree after rsync --delete replaced it, red here)");
});

test("AC4/AC7 the systemd unit starts the ingest with the DW-109 flag pair: --port 8787, --trusted-proxy 127.0.0.1, and a store OUTSIDE the rsync'd --delete scope (mutation: move the store under the code tree and reports die on the next deploy, red here)", () => {
  const execStart = /^ExecStart=(.*)$/m.exec(unit())?.[1] ?? "";
  assert.ok(execStart.includes("services/report-ingest/server.mjs"), "ExecStart runs THE repo's ingest file — stdlib-only means the rsync'd repo subset IS the runtime (Decided 7)");
  assert.match(execStart, /--port\s+8787/, "the unit names the ingest port (--trusted-proxy/--store ride the house flag convention — server.mjs's exit-2 loop, Decided 4)");
  assert.match(execStart, /--trusted-proxy\s+127\.0\.0\.1/, "the trusted peer is EXACTLY the nginx proxy on the same droplet (Decided 4: the socket-peer gate — flag present but untrusted peer = per-socket, the ingest suite witnesses)");
  const store = /--store\s+(\S+)/.exec(execStart)?.[1];
  assert.ok(store, "the unit names the store dir (mutation: drop --store and the default cwd store sits INSIDE the code tree — the planted store-inside-tree witness, red here)");
  const workDir = /^WorkingDirectory=(.*)$/m.exec(unit())?.[1] ?? "";
  assert.ok(workDir, "the unit declares its WorkingDirectory (the code root the store must sit outside)");
  const remoteDestPaths = [...deploySh().matchAll(/"\$\{REMOTE\}:([^"]+)"/g)].map((m) => m[1]!.replace(/\/$/, ""));
  assert.ok(remoteDestPaths.length >= 2, "both rsync remote destinations parse out of deploy.sh (the delete scope this leg keeps the store OUTSIDE of)");
  for (const dest of remoteDestPaths) {
    assert.ok(!store!.startsWith(`${dest}/`) && store !== dest, `the store ${store} must sit OUTSIDE every rsync'd --delete destination ${dest} (AC4(iii): reports survive the droplet-sync; the retention law settled at DW-110 — the documented bounded store, pinned by the DW-110 leg below)`);
  }
  assert.ok(!store!.startsWith("report-store"), "the store is absolute-path infra, not the excluded cwd default");
});

test("AC2 cross-file port coherence: the conf's proxy_pass port == the unit's --port (mutation: port-drift either side and the proxy talks to nothing, red naming both files)", () => {
  const confPort = /proxy_pass http:\/\/127\.0\.0\.1:(\d+)/.exec(conf())?.[1];
  const unitPort = /--port\s+(\d+)/.exec(/^ExecStart=(.*)$/m.exec(unit())?.[1] ?? "")?.[1];
  assert.ok(confPort && unitPort, "both ports parse (proxy_pass and ExecStart --port)");
  assert.equal(confPort, unitPort, `nginx proxies 127.0.0.1:${confPort} but the unit listens on ${unitPort} — drift is invisible to each file alone, which is why the cross-file leg exists (the AC4(ii) planted port-edit witness)`);
});

test("AC2 one artifact, sealed before it rsyncs: the deploy job downloads arcade-bundle, re-runs sealed-check UNTOUCHED (--root .), and only then runs deploy.sh — and the deploy job contains NO build verb", () => {
  const text = readRepoText(DEPLOY_YML_PATH);
  const deployAt = text.search(/^ {2}deploy:$/m);
  assert.ok(deployAt >= 0, "the deploy.yml carries a deploy job (mutation: rename it and the needs/pin legs redden — red here first)");
  const deployText = text.slice(deployAt);
  const sealedAt = deployText.indexOf("node ci/sealed-check.mjs --root .");
  const rsyncAt = deployText.indexOf("bash deploy/deploy.sh");
  assert.ok(sealedAt >= 0, "the deploy job re-verifies the DOWNLOADED artifact with sealed-check --root (AC2: the re-verify REUSES --root — ci/sealed-check.mjs is byte-untouched)");
  assert.ok(rsyncAt >= 0, "the deploy job runs deploy/deploy.sh (mutation: rename the script in the YAML — the exists-leg reddens, this one too)");
  assert.ok(sealedAt < rsyncAt, "sealed-check runs BEFORE any deploy step (AC2(i): a violation must exit 1 before rsync touches the droplet — mutation: swap the steps and a dirty bundle ships, red here)");
  assert.ok(!/\bnpm (ci|run build|install)\b|\bvite\b/.test(deployText), "the deploy job contains NO build step (AC2(ii): sealing a freshly rebuilt dist would prove NOTHING about the shipped bytes — the same-artifact law is this absence + the download, red here)");
  assert.match(deployText, /environment: production/, "the deploy job rides the production environment (the optional owner-side approval layer, Decided 3)");
});

test("AC5 the launch gate is a GATE, not launch-prep work: the if-string byte-pinned together with deploy.sh's guards, and no real arcade domain anywhere under deploy/**", () => {
  const yml = readRepoText(DEPLOY_YML_PATH);
  assert.ok(yml.includes(EXACT_IF), "deploy.yml carries the EXACT launch-gate if-string (mutation: strip vars.LAUNCH_GATE or reorder the clause — the AC5(i) planted witness reddens at the byte pin, red here too)");
  // No-real-domain scan: server_names (pinned above) + every URL host +
  // any hostname-looking token outside the upstream-repo allow-list.
  const infraAllow = new Set(["nginx.org", "deb.nodesource.com", "127.0.0.1"]);
  for (const rel of ["deploy/nginx/arcade.conf", "deploy/provision.sh", "deploy/deploy.sh", "deploy/systemd/arcade-report-ingest.service", "deploy/README.md"]) {
    const text = readRepoText(path.join(REPO, rel));
    for (const m of text.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)) {
      const host = m[1]!.toLowerCase().replace(/\.$/, "");
      assert.ok(infraAllow.has(host) || host === "arcade.example", `${rel} names host "${host}" — the arcade's own domain/name is OQ-9 launch-prep and stays OUT of the repo (Decided 3; the AC5(iii) planted .com witness reddens right here)`);
    }
    assert.ok(!/server_name\s+(?!arcade\.example)[^;]+;/.test(text), `${rel} carries a non-placeholder server_name (red here)`);
  }
});

test("AC6 no secrets literals or key material in deploy/** (the named-secret indirection is the posture): no PRIVATE KEY blocks, no long base64 runs", () => {
  for (const rel of ["deploy/nginx/arcade.conf", "deploy/provision.sh", "deploy/deploy.sh", "deploy/systemd/arcade-report-ingest.service", "deploy/README.md"]) {
    const text = readRepoText(path.join(REPO, rel));
    assert.ok(!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text), `${rel} embeds a private key block — secrets live in the named GitHub secret indirection, never the repo (mutation: paste a key and this reddens)`);
    assert.ok(!/[A-Za-z0-9+/]{80,}={0,2}/.test(text), `${rel} carries a long base64 run — key material smell (mutation: paste base64 and this reddens)`);
  }
});

test("AC9 authority scan over the workflows: every workflow except deploy.yml holds zero secrets references and zero deploy verbs; deploy.yml names ONLY the four named secrets; ci.yml's gate job stays secret-free (the AC9(i)/(ii) planted witnesses redden here)", () => {
  const wfDir = path.join(REPO, ".github", "workflows");
  // .yaml workflows fire on GitHub exactly like .yml ones — the walk takes
  // both extensions (CR 3.15 fix: the .yml-only filter let a planted
  // ci-evil.yaml carrying secrets.DROPLET_HOST stay GREEN — the authority
  // scan's own vacuity shape).
  const files = readdirSync(wfDir).filter((f) => /\.(?:ya?ml)$/i.test(f)).sort();
  assert.ok(files.includes("ci.yml") && files.includes("room-regression-scheduled.yml") && files.includes("deploy.yml"), `the three workflows exist (${files.join(", ")})`);
  const named = new Set(["DROPLET_HOST", "DROPLET_USER", "DROPLET_SSH_KEY", "DROPLET_KNOWN_HOSTS"]);
  for (const f of files) {
    const text = readRepoText(path.join(wfDir, f));
    if (f !== "deploy.yml") {
      assert.ok(!text.includes("secrets."), `${f} consumes secrets — deploy authority escaped into the gate path (the AC9(i) planted witness; ci-config's own ci.yml pin at its secrets leg redds in lockstep)`);
      assert.ok(!/\b(rsync|ssh|scp)\b/.test(text), `${f} names a deploy verb — the Never-list home for this file (AC9(ii)'s planted "run: bash deploy/deploy.sh" shape; ci-config's Never-list redds with it)`);
      // QA fix (Story 3.15): the 3.2 Never-list words do not cover the
      // "invoke the deploy SCRIPT" shape — a planted `run: bash
      // deploy/deploy.sh` stayed GREEN at 8cd473b. This leg closes it: no
      // gate-path workflow may reference a deploy/** script path.
      assert.ok(!/deploy\/[A-Za-z0-9._/-]*\.sh/.test(text), `${f} invokes a deploy/** script — the deploy verb's single home is deploy.yml running deploy.sh (AC9(ii)'s planted witness; the script-invocation shape the word-lists miss)`);
      continue;
    }
    // deploy.yml: the ONLY home for deploy authority (Decided 2) — and
    // only the four named secrets may appear.
    const refs = [...text.matchAll(/\bsecrets\.([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]!);
    assert.ok(refs.length > 0, "deploy.yml is the one workflow that consumes secrets (Decided 2 pays ci.yml's reserved '3.15 owns deploy' in exactly this file)");
    for (const r of refs) {
      assert.ok(named.has(r), `deploy.yml consumes secrets.${r} — outside the four named secrets (mutation: add a fifth and this reddens — the authority stays exactly scoped)`);
    }
    // Reachability discipline: the jobs are inert off-main by the file's
    // own triggers + gate (the branches filter leg + the byte-pinned if
    // live in ci/ci-config.test.ts — the two suites are the two nets).
    assert.match(text, /branches: \[main\]/, "the push trigger is branch-filtered to main (mutation: strip the filter and the job becomes non-main-reachable WITH its secrets — both nets redden, AC9(iv) states the pair)");
    const deployAt = text.search(/^ {2}deploy:$/m);
    assert.match(text.slice(deployAt, deployAt + 600), /if: .*refs\/heads\/main/, "the deploy job's own if: re-gates the ref (defense-in-depth beside the trigger filter)");
  }
});

test("Decided 1 machine check: no test under tools/** or ci/** execs a deploy script, an ssh/scp/rsync command, or any outward verb", () => {
  const suspects: string[] = [];
  // QA (Story 3.15): the patterns close EVERY command shape the spec's
  // AC9(iii) witness names — string form AND array form. The original pair
  // missed spawnSync("ssh", [...]) (the quoted verb ending at its own
  // quote, not at whitespace) and execFileSync("bash", ["deploy/x.sh"])
  // (a wrapper interpreter whose ARGS name the script — still an exec of
  // it). Both plants stayed GREEN at 8cd473b; the widened pair reddens on
  // all four probe shapes.
  const patterns: Array<[string, RegExp]> = [
    // spawn/exec whose COMMAND argument names a deploy/ script
    ["exec of a deploy/** script", /\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(\s*(?:process\.execPath\s*,\s*\[?\s*)?["'`][^"'`\]]*deploy[\\/]/],
    // spawn/exec carrying a deploy/** script in the ARGS array (the `bash deploy/deploy.sh` shape — the interpreter wrapper does not launder the exec)
    ["exec of a deploy/** script via ARGS", /\b(?:spawn|spawnSync|execFile|execFileSync)\s*\(\s*["'`][^"'`]*["'`]\s*,\s*\[?\s*["'`][^"'`\]]*deploy[\\/]/],
    // spawn/exec of the ssh/scp/rsync verbs directly — string form (verb
    // followed by a space inside the command) OR array form (the quoted
    // verb closed and followed by , or ))
    ["exec of ssh/scp/rsync", /\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\s*\(\s*\[?\s*["'`]?(?:ssh|scp|rsync)(?:["'`]\s*[,)]|\s)/],
    // a quoted command string that IS an outward verb handed to any runner
    ["quoted outward command string", /(?:run|cmd|command)[^\n]{0,40}["'`](?:ssh|scp|rsync)\s/],
  ];
  for (const dir of ["tools", "ci"]) {
    const walk = (d: string): void => {
      for (const e of readdirSync(d)) {
        const p = path.join(d, e);
        if (statSync(p).isDirectory()) { walk(p); continue; }
        if (!/\.(ts|mjs)$/.test(e)) continue;
        const code = stripComments(readRepoText(p));
        for (const [label, re] of patterns) {
          if (re.test(code)) suspects.push(`${path.relative(REPO, p)}: ${label}`);
        }
      }
    };
    walk(path.join(REPO, dir));
  }
  assert.deepEqual(suspects, [], `outward-execution scan (Decided 1): ${suspects.length ? suspects.join("; ") : "clean"} — mutation: add a spawn of deploy/deploy.sh (or an ssh command string) to ANY test under tools/**+ci/** and this leg reddens — the outward boundary is enforced, not documented`);
});

test("rsync appears ONLY in deploy/** — the single deploy verb home (mutation: put an rsync invocation into a tools/ script and this reddens while the deploy.sh legs stay green)", () => {
  // deploy/** must ACTUALLY carry the verb (the scan bites both ways).
  assert.match(deploySh(), /rsync -az --delete/);
  const hits: string[] = [];
  const walk = (d: string): void => {
    for (const e of readdirSync(d)) {
      const p = path.join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(ts|mjs)$/.test(e)) continue;
      // COMMAND shape, not the word: a quoted rsync string within an exec
      // call. (Prose/test-name mentions of "rsync" survive by design — the
      // pin is "no tools/ci/core/games/services script EXECUTES rsync".)
      const code = stripComments(readRepoText(p));
      if (/\b(?:spawn|spawnSync|execFile|execFileSync|exec|execSync)\b[^;\n]{0,40}["'`]rsync/.test(code)) hits.push(path.relative(REPO, p));
    }
  };
  for (const dir of ["tools", "ci", "core", "games", "services"]) walk(path.join(REPO, dir));
  assert.deepEqual(hits, [], `rsync-as-command found under tools/ci/core/games/services: ${hits.join(", ") || "(none)"} — the deploy verb has exactly one home (deploy/deploy.sh), witnessed by the leg above`);
});

test("AC4(iv) the rsync'd scripts carry LF in the INDEX (git show :path — no \\r bytes; the .gitattributes rows below make that true on every checkout — the planted CRLF-commit witness reds here)", () => {
  for (const rel of ["deploy/deploy.sh", "deploy/provision.sh", "deploy/nginx/arcade.conf", "deploy/systemd/arcade-report-ingest.service"]) {
    let blob: string;
    try {
      blob = gitHermetic("show", `:${rel}`);
    } catch {
      assert.fail(`git show :${rel} has no INDEX blob — the file is not staged (mutation witness: a CRLF-staged script without the .gitattributes row carries \\r into the index and the check below reddens — an owner rsyncing CRLF bash dies at the shebang)`);
    }
    assert.ok(!blob.includes("\r"), `the INDEX blob of ${rel} carries no \\r — the rsync'd bash is LF at every checkout (the .gitattributes eol=lf rows below are the mechanism)`);
  }
  const attrs = readRepoText(path.join(REPO, ".gitattributes"));
  for (const row of ["deploy/**/*.sh text eol=lf", "deploy/**/*.conf text eol=lf", "deploy/**/*.service text eol=lf"]) {
    assert.ok(attrs.includes(row), `.gitattributes carries \`${row}\` (mutation: delete the row, stage a CRLF byte, and the index-blob leg above reddens — AC4(iv))`);
  }
});

test("DW-95 the .mjs/.json/.yml EOL pins join the deploy-era set and RESOLVE: the three whole-tree rows (*.mjs / *.json / *.yml, Story 3.16 — DW-95's fixed row set, not every tracked text type) are pinned, and git check-attr says text: set + eol: lf for a representative path of each (the rows exist AND reach their patterns — the resolution leg is what a row-listing pin cannot witness; every blob is already i/lf, so the law adds zero renormalization — the w/crlf count is a DATED observation, never a live census (19 files held w/crlf worktree bytes at DW-95's verification; a single-file re-checkout has since flipped at least one to w/lf — the whole-tree re-checkout flips the rest): the flip rides re-checkout, stated, never asserted against live bytes — an assertion against the current worktree would make the suite checkout-order-dependent, Decided 3; CR 3.16 cr-2: worktree existence is not TRACKEDNESS, and a RESOLVED attribute is not an obeied one — each representative is additionally pinned tracked (git ls-files --error-unmatch) and its INDEX blob carries no \\r (git show :path — the i/lf claim the title states, now witnessed at the index tier) (mutation: delete any row below — the row pin reddens AND that representative's check-attr falls to unspecified, so the resolution leg reddens too — AC2; CR 3.16: delete one of the three representative paths from the worktree and the existsSync pin reddens — check-attr answers attribute questions for NONEXISTENT paths too, so the representative must name a real tracked file or the leg witnesses the rule against a ghost)", () => {
  const attrs = readRepoText(path.join(REPO, ".gitattributes"));
  for (const row of ["*.mjs text eol=lf", "*.json text eol=lf", "*.yml text eol=lf"]) {
    assert.ok(attrs.includes(row), `.gitattributes carries \`${row}\` (DW-95: the tooling + data surface joins the deploy set; mutation: delete the row — the check-attr resolution below reddens with it)`);
  }
  for (const rel of ["services/report-ingest/server.mjs", "ci/l1-budgets.json", ".github/workflows/ci.yml"]) {
    assert.ok(existsSync(path.join(REPO, rel)), `${rel} exists in the worktree (CR 3.16: the check-attr representative below must name a REAL tracked path — mutation: delete this file from the worktree and the leg's resolution evidence is a ghost; RED here; restored via checkout HEAD + hash-object)`);
    // CR 3.16 cr-2: existsSync proves a WORKTREE file, not a tracked one —
    // the eol law binds the INDEX blob, and check-attr happily answers for
    // paths no commit owns. Pin trackedness, then witness the i/lf claim
    // the title states at its own tier: the committed bytes carry no \\r.
    try {
      gitHermetic("ls-files", "--error-unmatch", "--", rel);
    } catch {
      assert.fail(`${rel} is not TRACKED — the resolution below would witness the rule against a path no commit owns (witness: git rm --cached one representative, RED here, restored via git reset HEAD + checkout HEAD)`);
    }
    const blob = gitHermetic("show", `:${rel}`);
    assert.ok(!blob.includes("\r"), `the INDEX blob of ${rel} carries no \\r — eol: lf is not merely RESOLVED (the check-attr leg), the committed bytes already obey it (witness: update-index --cacheinfo a CRLF-stamped blob for one representative, RED here, restored with the HEAD blob's own sha)`);
  }
  const out = gitHermetic("check-attr", "text", "eol", "--", "services/report-ingest/server.mjs", "ci/l1-budgets.json", ".github/workflows/ci.yml");
  for (const [rel, label] of [
    ["services/report-ingest/server.mjs", "*.mjs"],
    ["ci/l1-budgets.json", "*.json"],
    [".github/workflows/ci.yml", "*.yml"],
  ] as const) {
    assert.ok(out.includes(`${rel}: text: set`), `${rel} resolves text: set via the ${label} row (mutation: delete the row — git reports the attribute unspecified and this reddens — AC2's falsifiable leg)`);
    assert.ok(out.includes(`${rel}: eol: lf`), `${rel} resolves eol: lf via the ${label} row (LF in index AND worktree on every author platform)`);
  }
});

test("AC4/AC8 the README is the owner runbook: boundary (owner-executed), the launch-open procedure naming the gate, the report pull from the store dir, and the droplet-rebuild law", () => {
  const text = readRepoText(README_PATH);
  assert.match(text, /provision\.sh/, "the runbook names provision.sh (NFR-6: a bare droplet reproduces from repo + this file)");
  assert.match(text, /deploy\.sh/, "and deploy.sh");
  assert.match(text, /LAUNCH_GATE/, "the launch-open procedure names the gate variable (Decided 3: opening it is owner infra, ZERO repo diff)");
  assert.match(text, /OQ-9/, "and the gate's SOURCE (the marquee-name decision — launch-prep stays Deferred)");
  assert.match(text, /arcade-reports/, "the report pull names the store dir (the scp pull is an owner read, never a repo verb)");
  assert.match(text, /owner/i, "the owner-execution boundary is IN the file (Decided 1's boundary row verbatim where the operator reads it)");
  assert.match(text, /nginx -v/, "the live nginx-version proof is the owner's command (Decided 8: repo floor, owner proof)");
});

test("DW-110 (Story 3.16, Decided 1 ratified): the report store is a DOCUMENTED BOUNDED STORE — the README states the retention law, the never-deletes contract, an EXECUTABLE replay-verify step (unwrap the store envelope, then the real CLI `tools/replay.mjs`), and the explicit clear step (pull -> verify -> clear), and services/report-ingest/server.mjs carries the never-prunes header contract line; content pins, zero behavior change (the store's bound is the owner's runbook cadence, NOT code: a startup/keep-last-N prune would silently destroy reports the owner has not yet pulled — the droplet's ONLY non-reproducible state, README rebuild law). (mutation: delete the README law sentence, the verify-step command, the clear-step command, or the server.mjs contract line and the matching assert below reddens — AC6; rewrite the replay for-loop body to the pre-fix `node tools/replay` shape or delete the unwrap's .rec.json skip guard and the matching assert below reddens — CR 3.16 anchor: the verify-step pin reads the EXECUTABLE for-loop body, a prose citation alone no longer satisfies it; CR 3.16 cr-2: the block's leading `shopt -s nullglob` is pinned too — an EMPTY pull (a quiet day: nothing landed between pull and verify) must be a clean no-op, not a death on the literal `./evidence/*.json` path — planted removal -> RED)", () => {
  const readme = readRepoText(README_PATH);
  assert.match(readme, /DOCUMENTED\s+BOUNDED STORE/, "the README names the settled posture verbatim (Decided 1; mutation: revert to the DW-110 defer sentence and this reddens)");
  assert.match(readme, /NEVER deletes or prunes/i, "the README states the never-deletes contract (planted removal -> RED)");
  assert.match(readme, /do\s+node\s+tools\/replay\.mjs\s+"\$f"/, "the verify step's EXECUTABLE for-loop body names the REAL replay CLI file over the unwrap's outputs — the law's verify half must EXECUTE: `node tools/replay` (no extension) dies MODULE_NOT_FOUND (CR 3.16: anchored to the command line, not a prose citation — the pre-fix shape stayed GREEN on a prose mention; mutation: rewrite the loop body to `node tools/replay` and this reddens)");
  assert.match(readme, /JSON\.stringify\(d\.recording/, "the verify step unwraps the store envelope before replay — the CLI law is one bare recording per file (tools/replay.mjs:29) and loadRecording refuses an envelope at gameId (replayer.ts:88) (mutation: delete the unwrap command and the as-written verify REDs here)");
  assert.match(readme, /if\(f\.endsWith\('\.rec\.json'\)\)continue;/, "the unwrap skips its own .rec.json outputs — the pull -> verify -> clear cadence RE-RUNS the block over the same evidence dir, and re-running must be idempotent (mutation: delete the skip and a re-run dies: the previous outputs parse as envelopes, d.recording is undefined, writeFileSync(undefined) throws — the QA execution leg runs the unwrap over a re-glob and reddens; CR 3.16)");
  assert.match(readme, /find \/srv\/arcade-reports -name "\*\.json" -delete/, "the runbook carries the EXPLICIT clear step — pull, verify, then clear is the whole retention law (planted removal -> RED)");
  assert.match(readme, /^shopt -s nullglob$/m, "the verify block GUARDS its globs (CR 3.16 cr-2): with the store empty the block re-runs as a no-op instead of handing the unwrap the literal `./evidence/*.json` path and dying at readFileSync — the cadence's quiet-day shape (planted removal of the shopt line -> RED here; the QA exec leg's own evidence-dir handling follows the same law)");
  const server = readRepoText(path.join(REPO, "services", "report-ingest", "server.mjs"));
  assert.match(server, /NEVER deletes or prunes/i, "the ingest's header carries the one never-prunes contract line (Decided 1: header line only, zero behavior change; mutation: delete the line and this reddens — the store law loses its falsifiable seat)");
  assert.match(server, /pull → verify → clear/, "the header names the owner's runbook cadence as the store's bound (the never-split pair: README clear step <-> server.mjs contract line)");
});

// QA (Story 3.16, dev-gate ruling 12): fresh eyes on the DW-110 runbook —
// not its WORDS again (the leg above pins them) but its WORK. A locally-
// spawned ingest, Rule 13's named-target discipline end to end: --port 0
// (ephemeral, announced by the process itself), a fresh temp --store,
// readiness = the "listening on" line before any request, the child and
// both temp dirs are this test's own and torn down in finally; no other
// test's leftovers. One shipped-client POST (core/report.ts's payload
// law over plain fetch to the announced base — the runbook verifies a
// CURRENT row, so the committed clean fixture's bundleRef is re-stamped
// to the live BUNDLE_REF, the report-loop-qa same-session posture). The
// pull is store -> temp evidence as a plain local copy: the README's scp
// half is an owner OUTWARD act this suite never execs (Decided 1). Then
// the README's own commands, extracted VERBATIM from the fenced verify
// block, run: the `node -e` unwrap TWICE (the cadence's re-pull half
// re-runs the block over the same evidence dir — idempotence pinned),
// and the `for f in ./evidence/*.rec.json; do node tools/replay.mjs
// "$f"; done` replay — the replay set is a RE-GLOB of the evidence dir
// after the unwrap, the way the shell expands it (CR 3.16: iterating the
// names captured BEFORE the unwrap stayed GREEN while the README's
// literal *.json glob replayed the nonexistent double-suffixed file —
// the leg speaks for the README as written, iteration set included).
// That distinction IS ruling 12's ask: the pre-fix `node tools/replay`
// shape passes every DW-110 CONTENT pin and dies only at execution.

/** Spawn the real ingest over a fresh temp store; resolves on its own
 * "listening on" line (the report-loop-qa readiness idiom). */
async function spawnIngestRb(): Promise<{ base: string; storeDir: string; close: () => Promise<void> }> {
  const storeDir = mkdtempSync(path.join(os.tmpdir(), "arcade-rb-store-"));
  const child = spawn(process.execPath, [path.join(REPO, "services", "report-ingest", "server.mjs"), "--port", "0", "--store", storeDir], {
    cwd: REPO,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stderr = "";
  child.stderr.on("data", (d: Buffer) => { stderr += String(d); });
  const base = await new Promise<string>((resolve, reject) => {
    // CR 3.16 (hermeticity): the reject paths run BEFORE the caller ever
    // holds the handle — the test's finally never executes for them — so
    // a failed startup must not leak a live ingest child plus its temp
    // store for the rest of the suite run.
    // CR 3.16 cr-2 (lifecycle): the readiness handoff DISARMS the
    // pre-handoff listeners. The child outlives this promise (the
    // caller's close() is what kills it), so an armed exit listener
    // fires post-handoff: reject() is inert on a settled promise, but
    // bail()'s rmSync of storeDir runs behind the caller's back while it
    // still holds the handle — the temp-store teardown is the CALLER's
    // finally's job. And 'error' (an ENOENT-class spawn failure) was
    // never armed: it lands as an unhandled event and takes the whole
    // suite down instead of failing one leg.
    const bail = (msg: string): void => {
      if (child.exitCode == null && child.signalCode == null) child.kill("SIGKILL");
      rmSync(storeDir, { recursive: true, force: true });
      reject(new Error(msg));
    };
    const deadline = setTimeout(() => bail(`ingest never announced its port; stderr: ${stderr}`), 15_000);
    let buf = "";
    const onExit = (code: number | null): void => { clearTimeout(deadline); bail(`ingest exited (${String(code)}) before listening; stderr: ${stderr}`); };
    const onError = (err: Error): void => { clearTimeout(deadline); bail(`ingest spawn failed: ${err.message}; stderr: ${stderr}`); };
    const onData = (d: Buffer): void => {
      buf += String(d);
      const m = /listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(buf);
      if (m != null) {
        clearTimeout(deadline);
        child.removeListener("exit", onExit);
        child.removeListener("error", onError);
        resolve(m[1]!);
      }
    };
    child.stdout.on("data", onData);
    child.once("exit", onExit);
    child.once("error", onError);
  });
  return {
    base,
    storeDir,
    async close() {
      // idempotent close (the 3.13 witness lesson): never await a second
      // exit event on an already-dead child.
      if (child.exitCode == null && child.signalCode == null) {
        child.kill("SIGKILL");
        await new Promise((r) => child.once("exit", r));
      }
      rmSync(storeDir, { recursive: true, force: true });
    },
  };
}

test("QA 3.16 (ruling 12) the README Reports runbook EXECUTES as written at this tier: POST through the shipped payload law to a REAL spawned ingest (200) -> exactly ONE store file carrying the README's four envelope keys, tagged current/known -> local pull-copy to an evidence dir -> the README's VERBATIM `node -e` unwrap exits 0 and writes f + \".rec.json\" as a BARE recording (the CLI law: an envelope refuses at gameId, replayer.ts:88) -> the README's replay command (argv parsed from the block: bare `node` + one CLI path) exits 0 'replay: moon-patrol reproduced' on the pulled row. (mutations planted at my tier and restored byte-exact via the checkout-HEAD + hash-object idiom: replay line -> `node tools/replay` (the pre-fix shape — MODULE_NOT_FOUND at execution, exit 1: RED here while every DW-110 CONTENT pin stays GREEN — the executability teeth ruling 12 names); unwrap line -> `node --input-type=module -e` (ESM: require is not defined, exit 1 — RED at the unwrap assert); CR-3.16 witnesses, planted and restored at the CR tier: glob the replay line back to ./evidence/*.json + \"$f.rec.json\" (the shape shipped before this CR) and this leg reddens at the parse pin — the broken runbook replays X.json.rec.json.rec.json, nonexistent, exit 1, and the leg stayed GREEN pre-CR precisely because it iterated the PRE-unwrap names; delete the unwrap's .rec.json skip guard and the SECOND unwrap run dies (writeFileSync(undefined) throws) — the cadence's re-run was not re-runnable pre-CR. Under both plants the DW-110 CONTENT leg reddens with this one (the :410/:412 seats) — the pair is now pinned shape AND work)", { timeout: 120_000 }, async () => {
  const readme = readRepoText(README_PATH);
  const unwrap = /^node\s+(--\S+ -e|-e)\s+"([^"]+)"/m.exec(readme);
  assert.ok(unwrap, "the runbook's unwrap command parses out of the runbook (if this assert names it, the command was restructured past parsing — the runbook lost its machine-readable shape)");
  const replay = /for f in \.\/evidence\/\*\.rec\.json; do\s+(node\s+\S+)\s+"\$f";/.exec(readme);
  assert.ok(replay, "the runbook's replay command parses in the ./evidence/*.rec.json glob -> \"$f\" shape over the unwrap's outputs (the for-loop law the unwrap depends on — CR 3.16: the pre-fix `./evidence/*.json` glob + \"$f.rec.json\" pairing replayed X.json.rec.json.rec.json, nonexistent, exit 1 — mutation-witnessed at the CR tier)");

  // CR 3.16 cr-2 (lifecycle): scratch dir FIRST, child handle captured
  // INSIDE the try. The pre-cr-2 order (spawn, then mkdtemp) left a
  // window where a throwing mkdtemp orphaned a LIVE ingest child plus
  // its temp store — the test's finally never held the handle.
  // Teardown order: close the child first (Windows: never unlink under
  // a live handle), then drop the scratch dir.
  const evidence = mkdtempSync(path.join(os.tmpdir(), "arcade-rb-evidence-"));
  let ing: Awaited<ReturnType<typeof spawnIngestRb>> | undefined;
  try {
    ing = await spawnIngestRb();
    const rec = JSON.parse(readRepoText(path.join(REPO, "tools", "fixtures", "replay-moon-patrol-clean.rec.json"))) as RunRecording;
    rec.bundleRef = BUNDLE_REF; // the runbook's verify half witnesses a CURRENT row (report-loop-qa same-session posture)
    const ack = await fetch(`${ing.base}/api/report`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(buildReportPayload(rec)),
    });
    assert.equal(ack.status, 200, "the shipped payload shape is accepted by the real ingest");
    let names: string[] = [];
    for (let i = 0; i < 100; i += 1) {
      names = readdirSync(ing.storeDir);
      if (names.length > 0) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.equal(names.length, 1, `one file per accepted report, nothing else, nothing pruned (observed: ${names.join(", ")})`);
    const env = JSON.parse(readFileSync(path.join(ing.storeDir, names[0]!), "utf8")) as Record<string, unknown>;
    for (const key of ["receivedAt", "recording", "tags", "ledgerRevision"]) {
      assert.ok(key in env, `the store file IS the README's envelope - key ${key} present (README names exactly these four; the CLI law is one BARE recording per file, tools/replay.mjs:29 - an envelope fed to the CLI refuses at gameId, replayer.ts:88)`);
    }
    const tags = env.tags as { bundle: string; game: string };
    assert.equal(tags.bundle, "current", "the re-stamped row tags current (the tag law beside the runbook)");
    assert.equal(tags.game, "known", "moon-patrol rides the live ledger (AD-9)");
    for (const n of names) copyFileSync(path.join(ing.storeDir, n), path.join(evidence, n));
    const pulled = names.map((n) => path.join(evidence, n));
    const unwrapArgv: string[] = [];
    if (unwrap[1] !== "-e") unwrapArgv.push(unwrap[1]!.replace(" -e", ""));
    unwrapArgv.push("-e", unwrap[2]!, ...pulled); // the bash glob ./evidence/*.json expands to exactly these paths
    const unw = spawnSync(process.execPath, unwrapArgv, { cwd: REPO, encoding: "utf8", timeout: 60_000 });
    assert.equal(unw.status, 0, `the README's unwrap command must RUN, not just parse: stdout ${unw.stdout} stderr ${unw.stderr}`);
    // The caveat's re-pull half re-runs this whole block over the SAME
    // evidence dir — the *.json glob now also matches the first run's
    // .rec.json outputs, so the run happens exactly here, against the
    // re-globbed argv (CR 3.16: the skip guard's teeth live or die in
    // this second run).
    const globNow = readdirSync(evidence).filter((n) => n.endsWith(".json")).sort();
    const unwArgv2 = unwrapArgv.slice(0, unwrapArgv.length - pulled.length).concat(globNow.map((n) => path.join(evidence, n)));
    const unw2 = spawnSync(process.execPath, unwArgv2, { cwd: REPO, encoding: "utf8", timeout: 60_000 });
    assert.equal(unw2.status, 0, `RE-RUNNING the unwrap over the re-globbed evidence dir (the re-pull cadence re-runs the block) must stay GREEN — the .rec.json skip guard is what makes it idempotent (mutation: delete the skip and THIS dies — the previous outputs parse as envelopes, d.recording is undefined, writeFileSync(undefined) throws; RED here, GREEN pre-fix)\nstdout ${unw2.stdout} stderr ${unw2.stderr}`);
    const cliTokens = replay![1]!.split(/\s+/);
    assert.equal(cliTokens[0], "node", "the replay line starts with bare `node` (run here through this interpreter)");
    assert.equal(cliTokens.length, 2, "the replay command is `node <one path> \"$f\"` - two tokens before the file (a third token changes what the README asks the CLI to do; the leg runs the README's words)");
    // The shell expands the replay glob AFTER the unwrap wrote its outputs
    // — the iteration set is a re-glob of the evidence dir, not the names
    // captured before the unwrap (CR 3.16: walking `pulled` here stayed
    // GREEN while the README's literal glob replayed the nonexistent
    // double-suffixed path).
    const recNames = readdirSync(evidence).filter((n) => n.endsWith(".rec.json")).sort();
    assert.deepEqual(recNames, pulled.map((f) => `${path.basename(f)}.rec.json`).sort(), "the replay glob lands on exactly one .rec.json per pulled envelope — the pairing the verify half depends on");
    for (const name of recNames) {
      const full = path.join(evidence, name);
      const bare = JSON.parse(readFileSync(full, "utf8")) as Record<string, unknown>;
      assert.equal(bare.recording, undefined, "the unwrap wrote the BARE recording at f + \".rec.json\" - the pairing law the for-loop depends on (an envelope surviving the unwrap would load-refuse at gameId)");
      assert.equal(typeof bare.gameId, "string", "the bare recording carries its gameId (the CLI's load-law seat)");
      const rp = spawnSync(process.execPath, [path.resolve(REPO, cliTokens[1]!), full], { cwd: REPO, encoding: "utf8", timeout: 120_000 });
      assert.equal(rp.status, 0, `the README's replay step on the pulled row: stdout ${rp.stdout} stderr ${rp.stderr}`);
      assert.match(rp.stdout, /^replay: moon-patrol reproduced/m, "the pulled, unwrapped, replayed row REPRODUCES - the verify half of pull -> verify -> clear is EXECUTABLE as written (AC6/Decided 1's falsifiable cadence)");
    }
  } finally {
    // cr-2: `ing` stays undefined ONLY when spawnIngestRb rejected — its
    // bail() already killed the child and removed the temp store (the
    // hermeticity path above). Nested finally: a throwing close() must
    // never strand the scratch dir.
    try {
      await ing?.close();
    } finally {
      rmSync(evidence, { recursive: true, force: true });
    }
  }
});

test("QA 3.16 (ruling 12) the pull -> clear live-ingest window caveat is IN the runbook, in shape: the ingest stays live throughout the cadence; the caveat names BOTH closure halves (re-pull immediately before the clear, clear only once the re-pull brings nothing new / OR stop the unit -> clear -> start); and the stop/start pair names THIS repo's unit - cross-file equality with the systemd unit's own name, the stop before the start. (mutation: reword 'clear only once that re-pull brings nothing new' out of the README and the caveat loses its closure law - the re-pull-half assert reddens; restored byte-exact via the checkout-HEAD + hash-object idiom)", () => {
  const readme = readRepoText(README_PATH);
  const phrase = (p: string) => new RegExp(p.replace(/\s+/g, "\\s+")); // README prose wraps mid-sentence
  assert.match(readme, /The ingest stays live throughout/, "the runbook states the window the caveat exists for (the ingest is never paused mid-pull by design)");
  assert.match(readme, phrase("a report that lands between the pull and the clear is in the store when the clear runs"), "the harm the caveat names, stated at the owner's seat (the exact loss Decided 1 exists to prevent)");
  assert.match(readme, phrase("pull again immediately before clearing and clear only once that re-pull brings nothing new"), "closure half one: the re-pull cadence (mutation: soften it to 'clear then' and the mid-window wipe of unpulled reports becomes lawful again, red here)");
  const unitName = path.basename(UNIT_PATH, ".service");
  assert.match(readme, phrase(`systemctl stop ${unitName}`), "closure half two names the unit by the SAME name as the repo's own unit file (cross-file: basename of arcade-report-ingest.service — mutation: drift the name in the README and the owner stops nothing, red here)");
  assert.match(readme, phrase(`systemctl start ${unitName}`), "and restarts it after the clear");
  const stopAt = readme.search(phrase(`systemctl stop ${unitName}`));
  const startAt = readme.search(phrase(`systemctl start ${unitName}`));
  assert.ok(stopAt >= 0 && stopAt < startAt, "stop -> clear -> start ordering in the caveat prose (start before stop would close the unit and reopen it around nothing, red here)");
});

test("deploy.yml trigger shape + the one artifact name identity + every invoked script exists (the ci-config suite owns the Actions pins and the if-string byte — this leg owns the artifact identity pair, AC1(ii))", () => {
  const text = readRepoText(DEPLOY_YML_PATH);
  assert.match(text, /^on:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:/m, "triggers: push filtered to main + workflow_dispatch (mutation: drop the branches filter and every feature push could reach the deploy job — AC1(i)'s planted witness, red here and at the authority scan)");
  assert.match(text, /^permissions:\n {2}contents: read$/m, "least privilege at the workflow level (mutation: widen to write and this reddens — the gate's posture)");
  const names = [...text.matchAll(/^ {6,10}name: ([A-Za-z0-9_-]+)$/gm)].map((m) => m[1]!);
  const uploadName = /uses: actions\/upload-artifact@\S+(?:\s*#.*)?\n\s+with:\n\s+name: (\S+)/.exec(text)?.[1];
  const downloadName = /uses: actions\/download-artifact@\S+(?:\s*#.*)?\n\s+with:\n\s+name: (\S+)/.exec(text)?.[1];
  assert.ok(uploadName && downloadName, "both artifact steps exist with a name (mutation: rename one side and the deploy job downloads NOTHING — AC1(ii)'s planted rename, red naming the pair)");
  assert.equal(uploadName, downloadName, "upload name == download name byte-for-byte (the ONE artifact law: arcade-bundle in, arcade-bundle out)");
  assert.ok(names.length > 0, "the job steps carry names (anti-vacuity: the pair regexes above are anchored to real steps)");
  for (const m of text.matchAll(/\bnode ((?:ci|tools)\/[A-Za-z0-9._-]+\.mjs)/g)) {
    assert.ok(existsSync(path.join(REPO, m[1]!)), `deploy.yml invokes ${m[1]!}, which does not exist (mutation: rename sealed-check and AC1(iii) reddens)`);
  }
  const script = /bash (deploy\/[A-Za-z0-9._/-]+\.sh)/.exec(text);
  assert.ok(script && existsSync(path.join(REPO, script[1]!)), "the deploy step runs an existing repo script (mutation: rename it in the YAML — red here)");
});
