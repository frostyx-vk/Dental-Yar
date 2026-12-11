#!/bin/bash
set -euo pipefail
umask 077
sha=${1:-}; incoming=${2:-}
[[ $sha =~ ^[0-9a-f]{40}$ && $incoming == /opt/dentalyr/releases/incoming-* ]] || exit 2
cd /opt/dentalyr
exec 9>/run/lock/dentalyr-deploy.lock
flock -w 1200 9
previous=''
if [[ -f current.env ]]; then previous=$(sed -n 's/^RELEASE_SHA=//p' current.env); fi
gzip -dc "$incoming/images.tar.gz" | docker load
for image in web api admin; do docker image inspect "dentalyr-$image:$sha" >/dev/null; done
printf 'RELEASE_SHA=%s\n' "$sha" > candidate.env
compose=(docker compose --env-file .env --env-file candidate.env -f compose.production.yaml)
rollback() {
 local status=$?
 if [[ -n $previous ]]; then
  printf 'RELEASE_SHA=%s\n' "$previous" > rollback.env
  docker compose --env-file .env --env-file rollback.env -f compose.production.yaml up -d --no-build --no-deps --wait api web admin || true
 fi
 echo 'Deployment failed; previous application images requested. Database was not automatically downgraded.' >&2
 exit "$status"
}
trap rollback ERR
"${compose[@]}" up -d --no-build --wait db
if [[ -n $previous ]]; then
 "${compose[@]}" stop api
 DENTAL_LOCK_HELD=1 /opt/dentalyr/bin/backup
fi
"${compose[@]}" run --rm --no-deps migrate
"${compose[@]}" up -d --no-build --no-deps --wait api web admin
if [[ ! -f .content-initialized ]]; then
 for script in import-demo; do
  "${compose[@]}" run --rm --no-deps --user 0:0 -w /app -v /opt/dentalyr/.env:/app/.env:ro -e CONTENT_API_URL=http://api:4000/api api node "scripts/content/$script.mjs"
 done
 touch .content-initialized
fi
curl --fail --silent --show-error http://127.0.0.1:3010/dental/api/health >/dev/null
curl --fail --silent --show-error http://127.0.0.1:3013/dental-admin/ >/dev/null
if [[ -n $previous ]]; then printf 'RELEASE_SHA=%s\n' "$previous" > previous.env; fi
mv candidate.env current.env
printf '%s\n' "$sha" > deployed-commit.txt
systemctl enable --now dentalyr-backup.timer
trap - ERR
# Keep only current and previous project images. Never prune other applications.
while read -r repository tag; do
 if [[ $repository =~ ^dentalyr-(api|web|admin)$ && $tag =~ ^[0-9a-f]{40}$ && $tag != "$sha" && $tag != "$previous" ]]; then
  docker image rm "$repository:$tag" >/dev/null || true
 fi
done < <(docker image ls --format '{{.Repository}} {{.Tag}}')
echo "Deployment successful: $sha"
