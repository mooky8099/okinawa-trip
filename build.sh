#!/bin/sh
# 사용법: NM=<node_modules 경로> ./build.sh  (three, delaunator, esbuild, pretendard 필요)
set -e; cd "$(dirname "$0")"; mkdir -p fonts
"$NM/.bin/esbuild" src/island.js --bundle --minify --format=esm --outfile=island.js --alias:three="$NM/three" --alias:delaunator="$NM/delaunator" --legal-comments=inline --log-level=warning
cat index.html data.js app.js > /tmp/glyphs.txt
python3 -m fontTools.subset "$NM/pretendard/dist/public/variable/PretendardVariable.ttf" --text-file=/tmp/glyphs.txt --unicodes=U+20-7E --flavor=woff2 --output-file=fonts/body.woff2
# 파일마다 내용 지문을 붙여, 갱신 직후 옛 파일과 섞이지 않게 한다.
python3 - <<'P'
import re,hashlib
h=lambda f:hashlib.md5(open(f,'rb').read()).hexdigest()[:8]
r=lambda f:open(f,encoding='utf-8').read()
def w(f,s):open(f,'w',encoding='utf-8').write(s)
w('app.js',re.sub(r'\./island\.js(\?v=\w+)?','./island.js?v='+h('island.js'),r('app.js')))
w('style.css',re.sub(r'body\.woff2(\?v=\w+)?','body.woff2?v='+h('fonts/body.woff2'),r('style.css')))
s=r('index.html')
for f in ('style.css','data.js','app.js','fonts/body.woff2'): s=re.sub(re.escape(f)+r'(\?v=\w+)?"',f+'?v='+h(f)+'"',s)
w('index.html',s)
u=['./']+[f+'?v='+h(f) for f in ('style.css','data.js','app.js','island.js','fonts/body.woff2')]
t=r('sw.js');t=re.sub(r'const C = .*',f'const C = "okinawa-{h("index.html")}", CORE = {u!r};'.replace("'",'"'),t);w('sw.js',t)
P
