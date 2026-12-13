#!/bin/bash
# push_render_s2.sh EP CHUNK: render a Season 2 episode on GitHub in parallel pieces of CHUNK frames (vertical only); each piece's frames come back as a run artifact.
# The pieces are stitched, captioned and mixed here afterwards (assemble_s2.sh).
set -e; cd /home/claude/ht; EP=$1; CH=${2:-200}; B=/home/claude/ht/render_branch; rm -rf $B; mkdir -p $B/.github/workflows $B/episodes $B/web
cp -r web/. $B/web/; rm -rf $B/web/chars/raw; cp render_ep.js shots.js package.json $B/; cp episodes/*.js $B/episodes/
# EXTRA='[{"a":..,"b":..,"ep":..},...]' adds pieces of other episodes to the same run
for e in $EP $(echo "${EXTRA:-[]}" | python3 -c "import json,sys;print(' '.join(sorted({x['ep'] for x in json.load(sys.stdin)})))"); do
  VD=$(node -e "console.log(require('./episodes/$e.js').voiceDir)"); mkdir -p $B/$VD; cp -r $VD/. $B/$VD/; done
N=$(S2=1 node render_ep.js episodes/$EP.js --frames)
python3 - "$N" "$CH" "$EP" "${EXTRA:-[]}" > $B/matrix.json <<'PY'
import json, sys; n, ch, ep = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
print(json.dumps({'include': [{'a': a, 'b': min(n, a + ch), 'ep': ep} for a in range(0, n, ch)] + json.loads(sys.argv[4])}))
PY
cat > $B/.github/workflows/ht-render.yml <<'YML'
# Renders one Season 2 Hostile Terms episode in parallel pieces (frames a..b); each piece's frames are uploaded as a run artifact.
name: ht-render
on:
  push:
    branches: [ht-render]
jobs:
  plan:
    runs-on: ubuntu-latest
    outputs:
      matrix: ${{ steps.m.outputs.matrix }}
    steps:
      - uses: actions/checkout@v4
      - id: m
        run: echo "matrix=$(cat matrix.json)" >> $GITHUB_OUTPUT
  render:
    needs: plan
    runs-on: ubuntu-latest
    timeout-minutes: 150
    strategy:
      fail-fast: false
      matrix: ${{ fromJson(needs.plan.outputs.matrix) }}
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg > /dev/null
      - run: npm i -s three@0.170.0 playwright@PWVER && npx playwright install --with-deps chromium > /dev/null
      - run: |
          python3 -m http.server 8000 > /dev/null 2>&1 &
          sleep 2
          S2=1 PATCH=${{ matrix.a }},${{ matrix.b }} FILM_URL=http://localhost:8000/web/film_s2.html node render_ep.js episodes/${{ matrix.ep }}.js --vertical
      - uses: actions/upload-artifact@v4
        with:
          name: frames-${{ matrix.ep }}-${{ matrix.a }}
          path: out/*/patch/*.jpg
          retention-days: 3
YML
sed -i "s/PWVER/$(node -e "console.log(require('playwright/package.json').version)")/" $B/.github/workflows/ht-render.yml
cd $B && git init -q -b ht-render && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Render Hostile Terms $EP in pieces of $CH frames" && git push -qf "$(git -C /home/claude/studio remote get-url origin)" HEAD:ht-render && echo "pushed $EP: $N frames, $(python3 -c "import json;print(len(json.load(open('matrix.json'))['include']))") pieces"
