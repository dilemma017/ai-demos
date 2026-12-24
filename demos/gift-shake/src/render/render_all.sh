#!/bin/bash
# one encoded file per shot; finished shots are kept, so a stopped run continues where it left off
cd "$(dirname "$0")"; export OQ=f; mkdir -p ../out/shots; s=0; i=0; : > ../out/list.txt
while read -r l; do n=$(echo "$l"|sed 's/.* n=\([0-9]*\).*/\1/;s/shot n=\([0-9]*\).*/\1/'); f=$(printf ../out/shots/%02d.mp4 $i)
 k=$(echo "$l $(md5sum rt|cut -c1-32)"|md5sum|cut -c1-12)
 if [ ! -f $f ] || [ "$(cat $f.key 2>/dev/null)" != "$k" ]; then ./rt frames timeline.txt $s $((s+n)) 1 1920 1080 4 2>>../out/render.log | ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - -vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -crf 15 -preset veryfast -profile:v high -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 $f.tmp.mp4 && mv $f.tmp.mp4 $f && echo $k > $f.key; echo "$(date +%T) $f"; fi
 echo "file 'shots/$(basename $f)'" >> ../out/list.txt; s=$((s+n)); i=$((i+1)); done < timeline.txt; echo ALL RENDERED
