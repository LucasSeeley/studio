#!/bin/bash
# 2.5 s of silence per line, so stills can be made before an episode's voices exist: ./stub_voices.sh ep5 -> prints the folder
d=/tmp/claude-0/s/979662946243/stub_$1; mkdir -p $d
for id in $(node -e "console.log(Object.keys(require('./episodes/$1.js').speakers).join(' '))"); do
  [ -f $d/$id.wav ] || ffmpeg -v error -y -f lavfi -i anullsrc=r=24000:cl=mono -t 2.5 -c:a pcm_s16le $d/$id.wav; done
echo $d
