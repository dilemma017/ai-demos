#!/bin/bash
# Rebuilds gptastra63_1920x1080_60fps_sfx_v2.mp4 (60 fps, 660 frames) exactly as the delivered v2 was made.
set -e; cd "$(dirname "$0")"
# 1) render all 660 frames to raw/ (bottom-up RGB24), 2 parallel shards
./rawseg.sh 0 660
# 2) audio: original SFX track (sfx.py reads hits.json) + air swell
python3 sfx.py                     # -> sfx.wav
python3 add_swell.py sfx.wav sfx_v2.wav
# 3) one-pass encode of all frames (single VBV run), then mux
for n in $(seq 0 659); do cat raw/f$(printf %04d $n).rgb; done | ffmpeg -y -loglevel error -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 60 -i - \
 -vf "vflip,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -profile:v high -level:v 4.2 -preset slow -crf 16 -maxrate 100M -bufsize 200M \
 -tune grain -x264-params aq-mode=3:chroma-qp-offset=-3 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -r 60 v2_video.mp4
ffmpeg -y -loglevel error -i v2_video.mp4 -i sfx_v2.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart gptastra63_1920x1080_60fps_sfx_v2.mp4
echo done
