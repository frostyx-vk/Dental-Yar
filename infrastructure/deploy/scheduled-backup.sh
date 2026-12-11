#!/bin/bash
set -euo pipefail
cd /opt/dentalyr
exec 9>/run/lock/dentalyr-deploy.lock
flock -w 600 9
compose=(docker compose --env-file .env --env-file current.env -f compose.production.yaml)
trap '"${compose[@]}" start api >/dev/null' EXIT
"${compose[@]}" stop api
DENTAL_LOCK_HELD=1 /opt/dentalyr/bin/backup
