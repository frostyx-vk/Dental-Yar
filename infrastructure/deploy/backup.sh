#!/bin/bash
set -euo pipefail
umask 077
cd /opt/dentalyr
exec 9>/run/lock/dentalyr-deploy.lock
if [[ ${DENTAL_LOCK_HELD:-0} != 1 ]]; then flock -w 600 9; fi
set -a; source .env; source current.env; set +a
compose=(docker compose --env-file .env --env-file current.env -f compose.production.yaml)
stamp=$(date -u +%Y%m%dT%H%M%SZ)
directory="/opt/dentalyr/backups/$stamp"
mkdir -p "$directory"
"${compose[@]}" exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "$directory/database.dump"
# The deploy caller has stopped API writes. Scheduled backup does so briefly too.
"${compose[@]}" cp api:/app/uploads "$directory/uploads"
printf '%s\n' "$RELEASE_SHA" > "$directory/release.txt"
find /opt/dentalyr/backups -mindepth 1 -maxdepth 1 -type d -mtime +7 -exec rm -rf -- {} +
echo "Backup saved: $directory"
