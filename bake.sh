#!/usr/bin/env bash
# Three bakes, one per light source family, so the film can turn each down on its own; mix.py sets the balance for the walkable version.
# usage: ./bake.sh [spp] [probe-spp] ["day lamps neon"]      DAY= sets the daylight share. Look first with ./bake.sh 64 32
set -euo pipefail
cd "$(dirname "$0")"
[ bake -nt bake.cpp ] || ${CXX:-c++} -std=c++20 -O3 -ffast-math $([ "$(uname -m)" = arm64 ] && echo -mcpu=native || echo -march=native) bake.cpp -o bake
for share in ${3:-day lamps neon}; do
  mkdir -p build/$share
  if [ $share = neon ]; then # the red lamps of the lamp scene alone (green under a tenth of red)
    awk '$1!="lamp" || $6<.1*$5' build/lamps/scene.txt > build/neon/scene.txt
  else NF_LIGHT=$share node scene.mjs && mv scene.txt build/$share/scene.txt; fi
  (cd build/$share && ../../bake scene.txt --spp "${1:-768}" --bounces 5 --density 1.5 --probe-spp "${2:-256}")
done
node scene.mjs
python3 mix.py "${DAY:-.62}"
