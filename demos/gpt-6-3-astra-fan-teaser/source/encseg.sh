#!/bin/bash
# encseg.sh name a b  → encode raw frames [a,b) to seg60/name.mp4
cd "$(dirname "$0")"
for n in $(seq $2 $(($3-1))); do cat raw/f$(printf %04d $n).rgb; done | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - \
 -vf "vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -profile:v high -level:v 4.2 -preset slow -crf 16 -maxrate 100M -bufsize 200M \
 -tune grain -x264-params aq-mode=3:chroma-qp-offset=-3 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 seg60/$1.part.mp4 && mv seg60/$1.part.mp4 seg60/$1.mp4 && echo ENC $1 ok
