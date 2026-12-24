#!/bin/sh
# 사용법: NM=<node_modules 경로> ./build.sh  (three, delaunator, esbuild, pretendard, @fontsource/gasoek-one 필요)
set -e; cd "$(dirname "$0")"; mkdir -p fonts
"$NM/.bin/esbuild" src/island.js --bundle --minify --format=esm --outfile=island.js --alias:three="$NM/three" --alias:delaunator="$NM/delaunator" --legal-comments=inline --log-level=warning
cat index.html data.js app.js > /tmp/glyphs.txt
python3 -m fontTools.subset "$NM/@fontsource/gasoek-one/files/gasoek-one-korean-400-normal.woff2" --text-file=/tmp/glyphs.txt --flavor=woff2 --output-file=fonts/display.woff2
python3 -m fontTools.subset "$NM/pretendard/dist/public/variable/PretendardVariable.ttf" --text-file=/tmp/glyphs.txt --unicodes=U+20-7E --flavor=woff2 --output-file=fonts/body.woff2
