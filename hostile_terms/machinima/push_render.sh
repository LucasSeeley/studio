#!/bin/bash
# build the ht-render branch (renderer + episodes + cut voice lines) and push it; GitHub then renders every episode in RENDER (wide and vertical) at once
set -e; cd /home/claude/ht; B=/home/claude/ht/render_branch; rm -rf $B; mkdir -p $B/.github/workflows $B/episodes
cp -r web render_ep.js package.json $B/; cp episodes/*.js $B/episodes/
for ep in $RENDER; do mkdir -p $B/voices_$ep; cp -r voices_$ep/lines $B/voices_$ep/; done
python3 -c "import json,sys; print(json.dumps({'include': [{'ep': e, 'v': v} for e in sys.argv[1:] for v in ['', '--vertical']]}))" $RENDER > $B/matrix.json
cat > $B/.github/workflows/ht-render.yml <<'YML'
# Renders Hostile Terms episodes listed in matrix.json, wide and vertical, all at once; each video is uploaded as a run artifact.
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
    timeout-minutes: 120
    strategy:
      fail-fast: false
      matrix: ${{ fromJson(needs.plan.outputs.matrix) }}
    steps:
      - uses: actions/checkout@v4
      - run: sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg fonts-dejavu-core > /dev/null
      - run: npm i -s three@0.170.0 playwright@PWVER && npx playwright install --with-deps chromium > /dev/null
      - run: |
          python3 -m http.server 8000 > /dev/null 2>&1 &
          sleep 2
          FILM_URL=http://localhost:8000/web/film.html node render_ep.js episodes/${{ matrix.ep }}.js ${{ matrix.v }}
      - uses: actions/upload-artifact@v4
        with:
          name: ${{ matrix.ep }}${{ matrix.v == '--vertical' && '-vertical' || '' }}
          path: out/**/*.mp4
          retention-days: 7
YML
sed -i "s/PWVER/$(node -e "console.log(require('playwright/package.json').version)")/" $B/.github/workflows/ht-render.yml
cd $B && git init -q -b ht-render && git add -A && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "Render Hostile Terms: $RENDER

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_014x2PPSBFYEBuiFAwm3A1ae"
git push -qf "$(git -C /home/claude/studio remote get-url origin)" HEAD:ht-render && echo "pushed render branch for: $RENDER"
