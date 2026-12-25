#!/bin/sh
# Cuts the brain model into regions and writes brain-explorer/brain.bin, film/brain.bin and film/crowd.bin.
# Only needed if the model or the region borders change. The website itself needs none of this.
#   cd tools/brain && npm install && sh build.sh "/path/to/brain human.glb"      (about two minutes)
set -e
here=$(cd "$(dirname "$0")" && pwd); model=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
mkdir -p "$here/work"; cd "$here/work"
node ../1-label.mjs "$model"          # which region every point belongs to (from brain_regions.txt)
node ../2-cut.mjs R & a=$!; node ../2-cut.mjs L & b=$!; node ../2-cut.mjs H & c=$!   # cut the solids along the borders
wait $a; wait $b; wait $c
node ../3-build.mjs                   # join the pieces, bake soft shadows
node ../4-pack.mjs                    # simplify and compress for the web
