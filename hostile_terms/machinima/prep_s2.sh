#!/bin/bash
# prep_s2.sh <name> <source glb>: decimate a Hunyuan3D soldier for rigging -> web/chars/raw/<name>.glb + <name>_lo.glb
set -e
cd /home/claude/ht
cp "$2" web/chars/raw/$1.glb
cd /tmp/claude-0/s/979662946243/scratchpad/gt
npx -y @gltf-transform/cli@4.5.1 simplify /home/claude/ht/web/chars/raw/$1.glb /home/claude/ht/web/chars/raw/$1_lo.glb --ratio 0.34 --error 0.0005 >/dev/null
echo prepped $1
