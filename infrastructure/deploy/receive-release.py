#!/usr/bin/python3
"""Fixed SSH deployment entrypoint: accepts only a SHA and a bounded release stream."""
import hashlib, json, os, re, shutil, subprocess, sys, tarfile, tempfile
from pathlib import Path

command = sys.argv[1] if len(sys.argv) == 2 else ''
if not re.fullmatch(r'release [0-9a-f]{40}', command):
    sys.exit('Only release <commit-sha> is allowed')
sha = command.split()[1]
root = Path('/opt/dentalyr')
directory = Path(tempfile.mkdtemp(prefix='incoming-', dir=root / 'releases'))
try:
    seen = set()
    with tarfile.open(fileobj=sys.stdin.buffer, mode='r|') as archive:
        for member in archive:
            if member.name not in {'manifest.json', 'images.tar.gz'} or member.name in seen or not member.isfile():
                raise ValueError('Unexpected release member')
            limit = 4096 if member.name == 'manifest.json' else 3 * 1024**3
            if not 0 < member.size <= limit:
                raise ValueError('Release size limit exceeded')
            seen.add(member.name)
            with archive.extractfile(member) as src, (directory / member.name).open('xb') as dst:
                shutil.copyfileobj(src, dst)
    if seen != {'manifest.json', 'images.tar.gz'}:
        raise ValueError('Incomplete release')
    manifest = json.loads((directory / 'manifest.json').read_text())
    if manifest.get('sha') != sha:
        raise ValueError('Commit mismatch')
    with (directory / 'images.tar.gz').open('rb') as src:
        digest = hashlib.file_digest(src, 'sha256').hexdigest()
    if digest != manifest.get('imagesSha256'):
        raise ValueError('Image archive checksum mismatch')
    subprocess.run([str(root / 'bin/deploy-release'), sha, str(directory)], check=True)
finally:
    shutil.rmtree(directory)
