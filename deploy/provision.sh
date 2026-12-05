#!/usr/bin/env bash
# Story 3.15 (NFR-4 + NFR-6, Decided 8): droplet provisioning — the OWNER-
# executed runbook for a bare Ubuntu droplet (Decided 1's outward boundary:
# no CI leg and no test EVER execs this file; tools/deploy-posture-qa.test.ts
# parses it and stops there). The droplet is disposable: this script + the
# repo + $ARC_DOMAIN reproduce the whole box.
#
# The upstream-version law lives HERE as repo truth (NFR-4: nginx >=
# 1.30.7): the floor is pinned and refused below; the live `nginx -v` on
# the droplet is the owner's proof (Decided 8 — repo floor, owner proof;
# epics.md's falsifiable clause).
set -euo pipefail

# The hostname is LAUNCH-PREP and stays an owner decision (OQ-9): the repo
# carries ONLY the arcade.example placeholder, and this refuse is what
# keeps a placeholder cert from ever being issued by accident.
: "${ARC_DOMAIN:?provision: ARC_DOMAIN is required — the real arcade hostname is an owner launch decision (OQ-9), never a repo default}"
: "${CERTBOT_EMAIL:?provision: CERTBOT_EMAIL is required — the contact certbot renews through (an owner address, never a repo value)}"

apt-get update
apt-get install -y curl ca-certificates gnupg

# Node from the UPSTREAM NodeSource repo. The major cross-checks against
# package.json `engines` (the deploy-posture-qa cross-file leg reddens on
# drift — bump one side, the droplet leg reddens naming this line).
NODE_MAJOR="26"
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_${NODE_MAJOR}.x nodistro main" > /etc/apt/sources.list.d/nodesource.list

# nginx from the UPSTREAM nginx.org packages repo — NEVER distro backports
# (mutation: delete this repo line and the version floor below becomes
# un-satisfiable fiction; the planted-removal witness AC3 names, red at the
# suite AND red here at runtime).
curl -fsSL https://nginx.org/keys/nginx_signing.key | gpg --dearmor -o /etc/apt/keyrings/nginx.gpg
echo "deb [signed-by=/etc/apt/keyrings/nginx.gpg] https://nginx.org/packages/ubuntu jammy nginx" > /etc/apt/sources.list.d/nginx.list
apt-get update
apt-get install -y nodejs nginx

# NFR-4's version floor, repo-pinned verbatim.
NGINX_MIN_VERSION="1.30.7"
INSTALLED_NGINX="$(nginx -v 2>&1 | sed 's|nginx version: nginx/||')"
if ! dpkg --compare-versions "$INSTALLED_NGINX" ge "$NGINX_MIN_VERSION"; then
  echo "provision: nginx ${INSTALLED_NGINX} is below the ${NGINX_MIN_VERSION} floor (NFR-4) — is the nginx.org packages repo actually enabled? distro backports do NOT satisfy the floor." >&2
  exit 1
fi

# TLS through certbot: issuance through the conf we just install, plus the
# renewal PROOF (mutation: drop the dry-run and the cert silently expires
# 90 days after launch — the AC3 planted-removal witness, red here).
apt-get install -y certbot python3-certbot-nginx
sed "s/arcade\.example/${ARC_DOMAIN}/g" deploy/nginx/arcade.conf > /etc/nginx/conf.d/arcade.conf
certbot --nginx -d "$ARC_DOMAIN" --non-interactive --agree-tos -m "$CERTBOT_EMAIL" --redirect
certbot renew --dry-run

# The ingest unit + its store dir OUTSIDE the rsync'd code tree: deploy.sh
# --delete owns /srv/arcade/, and reports are state (retention law —
# DW-110 settled: documented bounded store, the ingest NEVER deletes and
# the owner's pull → verify → clear cadence in deploy/README.md bounds it
# — deliberately NOT this script's job).
install -d /srv/arcade /srv/arcade-reports
install -m 644 deploy/systemd/arcade-report-ingest.service /etc/systemd/system/arcade-report-ingest.service
systemctl daemon-reload
systemctl enable arcade-report-ingest

echo "provision: Node ${NODE_MAJOR}, nginx ${INSTALLED_NGINX} (floor ${NGINX_MIN_VERSION}), cert issued for ${ARC_DOMAIN}, ingest unit enabled. Next: open the launch gate if (and only if) that is the owner's decision (deploy/README.md), then deploy."
