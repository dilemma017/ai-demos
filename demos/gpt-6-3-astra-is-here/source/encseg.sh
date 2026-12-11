#!/usr/bin/env bash
# encseg.sh - concat all segments (in frame order, gap-checked) + sfx.wav -> final H.264 mp4 (single encode)
set -euo pipefail
cd "$(dirname "$0")"
FPS=${FPS:-60}; NF=$(( FPS==60 ? 1620 : 810 ))
OUT=${OUT:-gpt63_astra_is_here_1920x1080_${FPS}fps_sfx.mp4}
[ -f hits.json ] || node drive.cjs --hits hits.json
[ -f sfx.wav ] || python3 sfx.py hits.json sfx.wav
ls segs/seg_*_*.mkv | grep -v part | sort > /tmp/seglist.txt
prev=0; : > concat.txt
while read -r f; do b=$(basename "$f" .mkv); a=$((10#$(echo "$b"|cut -d_ -f2))); z=$((10#$(echo "$b"|cut -d_ -f3)))
  [ "$a" -eq "$prev" ] || { echo "GAP/OVERLAP at frame $prev (next segment starts $a)"; exit 1; }
  echo "file '$PWD/$f'" >> concat.txt; prev=$z; done < /tmp/seglist.txt
[ "$prev" -eq "$NF" ] || { echo "segments end at $prev, expected $NF"; exit 1; }
ffmpeg -y -v error -stats -f concat -safe 0 -r "$FPS" -i concat.txt -i sfx.wav -map 0:v -map 1:a \
  -vf "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p" \
  -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -maxrate 40M -bufsize 80M \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r "$FPS" \
  -c:a aac -b:a 192k -ar 48000 -ac 2 -frames:v "$NF" -t 27.000 -movflags +faststart "$OUT"
echo "-> $OUT"
