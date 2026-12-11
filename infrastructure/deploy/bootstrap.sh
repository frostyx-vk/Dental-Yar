#!/bin/bash
set -euo pipefail
umask 077
[[ $(id -u) == 0 ]] || { echo 'Run as root'; exit 1; }
root=/opt/dentalyr
install -d -m 755 "$root" "$root/bin" "$root/releases" "$root/backups"
if ! command -v docker >/dev/null; then
 export DEBIAN_FRONTEND=noninteractive
 apt-get -o Acquire::ForceIPv4=true -o Acquire::Retries=1 -o Acquire::http::Timeout=25 update -qq
 apt-get -o Acquire::ForceIPv4=true -o Acquire::Retries=1 -o Acquire::http::Timeout=25 install -y --no-install-recommends docker.io docker-compose-v2
 systemctl enable --now docker
fi
if [[ $(swapon --noheadings --show | wc -l) == 0 && ! -e /swapfile-dentalyr ]]; then
 fallocate -l 1G /swapfile-dentalyr
 chmod 600 /swapfile-dentalyr
 mkswap /swapfile-dentalyr >/dev/null
 swapon /swapfile-dentalyr
 echo '/swapfile-dentalyr none swap sw 0 0' >> /etc/fstab
fi
if ! id dental-deploy >/dev/null 2>&1; then
 useradd -m -s /bin/bash dental-deploy
fi
install -d -o dental-deploy -g dental-deploy -m 700 /home/dental-deploy/.ssh
install -m 755 infrastructure/deploy/receive-release.py "$root/bin/receive-release"
for name in ci-entrypoint deploy-release backup scheduled-backup; do install -m 755 "infrastructure/deploy/$name.sh" "$root/bin/$name"; done
install -m 644 infrastructure/compose.production.yaml "$root/compose.production.yaml"
install -m 644 infrastructure/deploy/nginx.locations.conf "$root/nginx.locations.conf"
install -m 644 infrastructure/deploy/dentalyr-backup.service /etc/systemd/system/
install -m 644 infrastructure/deploy/dentalyr-backup.timer /etc/systemd/system/
if [[ ! -e "$root/.env" ]]; then
 python3 - <<'PY'
from pathlib import Path
import secrets, os
p=Path('/opt/dentalyr/.env')
values={'ALLOWED_ORIGINS':'https://clinic.example.com','POSTGRES_USER':'dentalyr','POSTGRES_DB':'dentalyr','POSTGRES_PASSWORD':secrets.token_hex(24),'ADMIN_EMAIL':'admin@dentalyr.local','ADMIN_PASSWORD':secrets.token_urlsafe(24)}
fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
with os.fdopen(fd,'w') as f:f.write(''.join(k+'='+v+'\n' for k,v in values.items()))
PY
fi
printf '%s\n' 'dental-deploy ALL=(root) NOPASSWD: /opt/dentalyr/bin/receive-release *' > /etc/sudoers.d/dentalyr-deploy
chmod 440 /etc/sudoers.d/dentalyr-deploy
visudo -cf /etc/sudoers.d/dentalyr-deploy
systemctl daemon-reload
echo 'Docker and isolated deployment directories prepared; Nginx and SSH key not yet activated.'
