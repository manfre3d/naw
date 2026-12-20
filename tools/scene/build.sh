#!/bin/sh
# Rebuilds every model and texture of the scene from its source files.
# Needs cwebp, dwebp, ImageMagick and, in the current folder, meshoptimizer
# (a build-time tool: install it in a scratch folder, not in this repo).
# Usage:  mkdir scratch && cd scratch && npm i meshoptimizer
#         sh <repo>/tools/scene/build.sh <folder with the source .json and .webp>
set -e
tools=$(cd "$(dirname "$0")" && pwd)
out="$tools/../../src/assets/scene"
from=$1

node "$tools/mesh-to-bin.mjs" "$from/personaggio-sorriso-lieve.json" "$out/figure.bin"
node "$tools/mesh-to-bin.mjs" "$from/nube.json" "$out/cloud.bin"

# The figure keeps its full texture size: in Contacts the face fills a quarter of the screen.
dwebp -quiet -ppm "$from/sorriso-lieve-bordeaux.webp" -o figure.ppm
cwebp -quiet -m 6 -sharp_yuv -q 80 figure.ppm -o "$out/figure.webp"
magick figure.ppm -filter Lanczos -resize 1536x1536 -depth 8 figure-s.ppm
cwebp -quiet -m 6 -sharp_yuv -q 85 figure-s.ppm -o "$out/figure-s.webp"

node "$tools/lighten.mjs" scaffold "$from/ponte.json" "$from/ponte.webp" \
  "$out/scaffold.bin" "$out/scaffold.webp" 36000 1536 75
node "$tools/lighten.mjs" rome "$from/roma.json" "$from/roma.webp" \
  "$out/rome.bin" "$out/rome.webp" 42000 2048 75 "$out/rome-s.webp" 1536 65

node "$tools/sizes.mjs"
