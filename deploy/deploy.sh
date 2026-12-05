#!/usr/bin/env bash
# Story 3.15 (AD-20, NFR-6): the droplet sync. TWO runtimes, one law —
#  - CI: the deploy.yml deploy job runs `bash deploy/deploy.sh` ONLY when
#    the launch gate is open (the byte-pinned if: + branches: [main] in
#    deploy.yml, pinned by ci/ci-config.test.ts).
#  - OWNER: a hand-run deploy needs OWNER_CONFIRM=yes (off CI there is no
#    GITHUB_EVENT_NAME to prove intent — the escape is explicit, never a
#    silent default).
# Decided 1: no test and no CI leg execs this file beyond the deploy job's
# own gated step — the deploy-posture-qa outward-execution scan enforces
# that law over tools/** and ci/**.
set -euo pipefail

: "${DROPLET_HOST:?deploy: DROPLET_HOST is required — the droplet hostname/IP (the named CI secret; an owner sets it in their shell)}"
: "${DROPLET_USER:?deploy: DROPLET_USER is required — the ssh user on the droplet}"
: "${DROPLET_SSH_KEY:?deploy: DROPLET_SSH_KEY is required — path to the private key for the droplet}"
: "${DROPLET_KNOWN_HOSTS:?deploy: DROPLET_KNOWN_HOSTS is required — path to a known_hosts file (StrictHostKeyChecking=yes below; a script never gets an interactive trust prompt)}"

# Gate layer 2 of 2 (Decided 3): deploy.yml's if: already skipped this job
# when vars.LAUNCH_GATE != 'open' — this refuse is defense-in-depth for the
# day the YAML is rewritten. Public launch stays gated on the marquee-name
# decision: OQ-9 (SPEC.md:145 + the spine:374 Deferred "Marquee name" row).
# Opening the gate is an OWNER infra action — the repo variable
# LAUNCH_GATE=open — a zero-diff decision by posture, and this script must
# refuse while it stays closed.
if [ "${LAUNCH_GATE:-}" != "open" ]; then
  echo "deploy: refusing — LAUNCH_GATE is not open. Public launch is gated on OQ-9 (the marquee-name decision); opening the gate is the owner's infra action (the GitHub repo variable / the LAUNCH_GATE env — see deploy/README.md)." >&2
  exit 1
fi

# Off-branch refuse (the branches: [main] filter's twin): a push deploy
# must ride refs/heads/main — the sealed artifact that ships is main's
# (AD-20). A workflow_dispatch on main arrives with GITHUB_REF set by the
# runner; a hand-run off CI carries neither and must say so with
# OWNER_CONFIRM=yes.
if [ "${GITHUB_REF:-}" != "refs/heads/main" ] && [ "${OWNER_CONFIRM:-}" != "yes" ]; then
  echo "deploy: refusing — not riding refs/heads/main (GITHUB_REF=${GITHUB_REF:-unset}) and OWNER_CONFIRM is not yes. A feature-branch deploy is not the posture; an owner hand-run must opt in explicitly." >&2
  exit 1
fi

SSH=(ssh -o StrictHostKeyChecking=yes -o "UserKnownHostsFile=${DROPLET_KNOWN_HOSTS}" -i "${DROPLET_SSH_KEY}" -n)
REMOTE="${DROPLET_USER}@${DROPLET_HOST}"

# --delete on BOTH trees: the droplet is disposable (NFR-6 — destroy it,
# re-provision from repo + provision.sh; the repo plus its sealed output is
# the state). The web root gets the DOWNLOADED, re-sealed dist/ — deploy.yml
# ran `node ci/sealed-check.mjs --root .` on these exact bytes BEFORE this
# step (AC2's order; mutation: swap those steps and a dirty bundle ships).
rsync -az --delete dist/ "${REMOTE}:/srv/arcade/dist/"

# The ingest is stdlib-only (Decided 7): the repo subset below IS its
# runtime. The excludes keep the service root at exactly what the ingest
# imports plus the ledger — never build history, never store bytes, never
# the planning tree. (The store lives at /srv/arcade-reports — outside
# every destination below, so --delete never touches reports; the systemd
# unit names it. Retention law (DW-110 settled — documented bounded
# store): --delete never reaches it and the ingest never prunes it; the
# owner's pull → verify → clear cadence (deploy/README.md) bounds it.)
rsync -az --delete \
  --exclude .git --exclude node_modules --exclude dist \
  --exclude _bmad-output --exclude evidence --exclude report-store \
  ./ "${REMOTE}:/srv/arcade/"

# nginx reload rides the config test (mutation: swap the order and one
# typo'd directive takes the site down — the reload gate is the whole
# point). The reload re-reads the conf deploy/provision.sh installed.
"${SSH[@]}" "$REMOTE" 'sudo nginx -t && sudo systemctl reload nginx'

# The ingest restarts AFTER the sync: rsync --delete has already replaced
# the code tree under the running process — an un-restarted ingest serves
# the old law against new bytes (AC7's restart law).
"${SSH[@]}" "$REMOTE" 'sudo systemctl restart arcade-report-ingest'

echo "deploy: web root + service root synced from the sealed artifact, nginx reloaded behind nginx -t, ingest restarted — one artifact, dev -> CI -> prod (NFR-6)."
