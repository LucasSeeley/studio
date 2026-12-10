#!/bin/bash
# Re-record only the Ryze_Pip pair for the given episodes (new Pip direction), then rebuild their line sets: ./repip.sh ep2 ep3 ep4
set -eo pipefail
S=/home/claude/studio
for e in "$@"; do
  echo "${e}p" > $S/hostile_terms/current.txt
  git -C $S add hostile_terms && git -C $S commit -qm "Hostile Terms: re-voice Ryze+Pip for $e (new Pip direction)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_014x2PPSBFYEBuiFAwm3A1ae" && git -C $S push -q origin ht-voices
  sleep 20; id=$(gh run list -R LucasSeeley/studio -w ht-voices -L 1 --json databaseId -q '.[0].databaseId')
  gh run watch $id -R LucasSeeley/studio > /dev/null 2>&1 || true
  [ "$(gh run view $id -R LucasSeeley/studio --json conclusion -q .conclusion)" = success ] || { echo "$e recording failed"; exit 1; }
  python3 pick_takes.py $e $e ${e}p | grep Pip
  python3 checklines.py $e voices_$e | tail -1
done
