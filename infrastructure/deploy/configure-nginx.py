#!/usr/bin/python3
"""Validate and reload a manually prepared Nginx virtual host; no private host assumptions."""
import argparse
from pathlib import Path
import subprocess
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('site',help='Path to your already reviewed Nginx site configuration')
args=parser.parse_args()
if not Path(args.site).is_file():raise SystemExit('Nginx site configuration not found')
subprocess.run(['nginx','-t'],check=True)
subprocess.run(['systemctl','reload','nginx'],check=True)
print('Nginx configuration validated and reloaded')
