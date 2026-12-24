#!/bin/bash
# still.sh OUT W H SPP f1 f2 ... -> one contact sheet
o=$1;w=$2;h=$3;s=$4;shift 4;rm -f /tmp/st_*.png;i=0
for f in "$@";do ./film ${FT:-frames.txt} $f $((f+1)) 1 $w $h $s 2>/tmp/err.txt | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s ${w}x${h} -i - -frames:v 1 /tmp/st_$(printf %03d $i).png;i=$((i+1));done
tail -1 /tmp/err.txt;c=${COLS_:-2};[ $i -lt $c ]&&c=$i;ffmpeg -v error -y -i /tmp/st_%03d.png -vf tile=${c}x$(((i+c-1)/c)) -frames:v 1 -q:v 3 $o
