#!/bin/sh
# Copies the Kestrel in from daren-stanley/Oblivion, which owns it. Never edit kestrel/ here. sh tools/kestrel.sh PATH_TO_OBLIVION
set -e
cd "$(dirname "$0")/.."
rm -rf kestrel; mkdir kestrel; cp "$1"/kestrel/*.js kestrel/
echo "Copied from daren-stanley/Oblivion $(git -C "$1" rev-parse --short HEAD). Do not edit: change it there, then run tools/kestrel.sh." > kestrel/SOURCE
cat kestrel/SOURCE
