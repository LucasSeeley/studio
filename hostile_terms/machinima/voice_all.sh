#!/bin/bash
# record 3 takes of every pair for each episode, keep the best-matching take per character, recut and check: ./voice_all.sh ep1 ep2 ...
set -o pipefail
cd /home/claude/studio
for ep in "$@"; do
  for try in 1 2 3; do
    echo "$ep" > hostile_terms/current.txt; git add hostile_terms
    git commit -q --allow-empty -m "Hostile Terms: voice $ep (3 takes per pair, try $try)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_014x2PPSBFYEBuiFAwm3A1ae" && git push -q origin ht-voices
    sleep 10; id=$(gh run list -R LucasSeeley/studio -w ht-voices.yml -L 1 --json databaseId -q '.[0].databaseId')
    gh run watch $id -R LucasSeeley/studio >/dev/null 2>&1
    if (cd /home/claude/ht && python3 pick_takes.py $ep 2>&1 | grep -v Warn); then (cd /home/claude/ht && python3 checklines.py $ep voices_$ep 2>&1 | tail -1; touch voices_$ep/.ready); break; fi
    echo "$ep try $try incomplete"; sleep 30
  done
done
echo "voice_all finished $(date +%H:%M)"
