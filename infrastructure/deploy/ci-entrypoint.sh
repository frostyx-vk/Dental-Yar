#!/bin/sh
exec sudo -n /opt/dentalyr/bin/receive-release "${SSH_ORIGINAL_COMMAND:-}"
