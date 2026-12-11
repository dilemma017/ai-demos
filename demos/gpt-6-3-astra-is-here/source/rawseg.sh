#!/usr/bin/env bash
# rawseg.sh - render frame ranges into segments (segs/seg_FROM_TO.mkv, MJPEG q2 4:4:4, no lossy re-encode later), two workers in parallel.
# usage: ./rawseg.sh                      all 8 segments
#        ./rawseg.sh 57:156 527:650 ...   only the listed [from:to) ranges (e.g. the RENAME ranges); overlapping old segments are replaced
set -euo pipefail
cd "$(dirname "$0")"
export FPS=${FPS:-60}
[ -f fx.so ] || gcc -O3 -march=native -ffast-math -shared -fPIC fx.c -o fx.so -lm
node drive.cjs --prep
ALL_A="1441:1620 749:1045 0:57 650:749"
ALL_B="527:650 57:156 156:527 1045:1441"
if [ $# -gt 0 ]; then
  SPLIT='const c={"0:57":5,"57:156":60,"156:527":60,"527:650":100,"650:749":20,"749:1045":80,"1045:1441":60,"1441:1620":135};
  const q=process.argv[1],r=process.argv.slice(2).map(x=>[x,c[x]??(x.split(":")[1]-x.split(":")[0])*0.5]).sort((a,b)=>b[1]-a[1]);
  const Q={A:[],B:[]},s={A:0,B:0};for(const[x,w]of r){const k=s.A<=s.B?"A":"B";Q[k].push(x);s[k]+=w}console.log(Q[q].join(" "))'
  QA=$(node -e "$SPLIT" A "$@"); QB=$(node -e "$SPLIT" B "$@")
  for r in "$@"; do a=${r%%:*}; z=${r##*:}; for f in segs/seg_*_*.mkv; do [ -e "$f" ] || continue; b=$(basename "$f" .mkv); b=${b%.part}
    sa=$((10#$(echo "$b"|cut -d_ -f2))); sz=$((10#$(echo "$b"|cut -d_ -f3))); if [ $sa -lt $z ] && [ $sz -gt $a ]; then rm -f "$f"; fi; done; done
else QA=$ALL_A; QB=$ALL_B; fi
echo "worker A: $QA"; echo "worker B: $QB"
run_q(){ for r in $1; do node drive.cjs --from "${r%%:*}" --to "${r##*:}"; done; }
run_q "$QA" > logs_qA.txt 2>&1 & PA=$!
run_q "$QB" > logs_qB.txt 2>&1 & PB=$!
wait $PA; wait $PB
echo "segments done"; ls -1 segs/*.mkv
