# deploy/ — the owner runbook for the public posture (Story 3.15)

AD-20's repo-side home for "one sealed bundle to one droplet": the nginx
conf, the provisioning script, the sync script, the ingest's systemd unit,
and this runbook. Everything here is a TEMPLATE plus prose — the outward
acts are OWNER actions (Decided 1's boundary): no CI leg and no test ever
execs these scripts; `tools/deploy-posture-qa.test.ts` parses them and
stops there, and its outward-execution scan reddens any test that tries.

## The gate (OQ-9) — launch is a GATE, not launch-prep work

The marquee-name decision is Deferred (SPEC.md:145; the spine's Deferred
"Marquee name" row): the repo carries only the `arcade.example`
placeholder, and the launch gate stays closed until the owner chooses a
name and decides to launch. Closing means two independent layers refuse —

1. `deploy.yml`'s deploy-job `if:` — with the GitHub repo variable
   `LAUNCH_GATE` unset, the job is skipped by construction.
2. `deploy.sh`'s own refuse — the same variable checked a second time,
   defense-in-depth against a future YAML rewrite.

Opening the gate is an owner infra action with ZERO repo diff: set the
repository variable `LAUNCH_GATE` to `open` (optionally pair it with the
`production` environment's required-reviewers protection — that approval
layer lives in repo settings, never in code).

## First bring-up on a bare droplet (owner-executed)

1. Provision a bare Ubuntu droplet; clone this repo into it as the owner
   user.
2. `ARC_DOMAIN=<the chosen hostname> CERTBOT_EMAIL=<owner contact> bash deploy/provision.sh`
   — installs upstream Node 26 and UPSTREAM nginx from nginx.org's
   packages repo, refuses below the `1.30.7` floor the script pins
   (NFR-4), sed-replaces the placeholder from `$ARC_DOMAIN`, issues the
   cert through certbot, and proves renewal (`certbot renew --dry-run`).
   Prove the version live on the box with `nginx -v` — the repo pins the
   floor; the live proof is the owner's (Decided 8).
3. Open the gate (above) and push to main — CI's deploy job seals nothing
   new: it downloads the artifact the build job uploaded, re-runs
   `node ci/sealed-check.mjs --root .` on those exact bytes, and only
   then syncs. Or hand-run the sync as the owner:

   ```
   OWNER_CONFIRM=yes LAUNCH_GATE=open \
   DROPLET_HOST=<droplet> DROPLET_USER=<user> \
   DROPLET_SSH_KEY=~/.ssh/id_arcade_deploy DROPLET_KNOWN_HOSTS=~/.ssh/known_hosts \
   bash deploy/deploy.sh
   ```

   The script rsyncs `dist/` to the web root and the ingest's code subset
   to `/srv/arcade/` — both `--delete` (the droplet is disposable, NFR-6)
   — then reloads nginx only if `nginx -t` passes, and restarts the
   ingest.

## Reports (FR-18 / AD-26) — where they live and how to pull them

Every structurally-valid submission becomes one JSON file under
`/srv/arcade-reports/` — OUTSIDE the rsync'd code tree, so no deploy's
`--delete` can touch it. Pulling reports is an owner read, never a repo
verb:

```
scp -i ~/.ssh/id_arcade_deploy -o UserKnownHostsFile=~/.ssh/known_hosts \
  <user>@<droplet>:'/srv/arcade-reports/*' ./evidence/
```

The ingest answers `POST /api/report` only; nginx rate-limits the edge
(`limit_req`) and the ingest re-limits the window per client — with the
`--trusted-proxy 127.0.0.1` law keying that window on the RIGHTMOST
`X-Forwarded-For` entry nginx appends (DW-109: the socket-peer gate is
what makes that entry meaningful). Retention/rotation of the store is
DW-110 — a separate burndown concern with its own spec.

## Droplet rebuild (NFR-6: destroy and reproduce)

Destroy the droplet, provision a bare one, repeat "First bring-up",
deploy from main. The reports store is the only state that does not
reproduce from the repo — pull it before the destroy, restore it after.
The ingest unit, the nginx conf, and the certs all rebuild from
`provision.sh` plus the repo; nothing on the droplet is hand-configured
state beyond what this runbook sequences.
