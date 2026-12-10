#!/bin/bash
# renders every episode given, one after another
cd "$(dirname "$0")"
for ep in "$@"; do node render_ep.js episodes/$ep.js > out/$ep.log 2>&1; echo "$ep finished: $(grep -c '^done' out/$ep.log)"; done
