#!/bin/bash
# assemble_s2.sh EP [RUN_ID]: fetch the GitHub-rendered pieces of a Season 2 episode, stitch the frames into the clean picture, then caption, title and mix it here.
set -e; cd /home/claude/ht; EP=$1; R=LucasSeeley/studio
RUN=${2:-$(gh api "repos/$R/actions/runs?branch=ht-render&per_page=1" --jq '.workflow_runs[0].id')}
OUT=$(node -e "const e=require('./episodes/$EP.js');console.log('out/'+(e.out||e.id)+'_v')"); N=$(S2=1 node render_ep.js episodes/$EP.js --frames)
D=/tmp/claude-0/s/979662946243/scratchpad/dl_$EP; rm -rf $D $OUT/frames; mkdir -p $D $OUT/frames
gh run download $RUN -R $R -D $D -p "frames-$EP-*"
find $D -name 'f*.jpg' -exec mv {} $OUT/frames/ \;
got=$(ls $OUT/frames | wc -l); [ "$got" = "$N" ] || { echo "only $got of $N frames came back"; exit 1; }
ffmpeg -v error -y -framerate 30 -i $OUT/frames/f%05d.jpg -c:v libx264 -preset veryfast -crf 12 -pix_fmt yuv420p $OUT/clean.mp4
S2=1 REFINISH=1 node render_ep.js episodes/$EP.js --vertical | tail -1
