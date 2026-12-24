#!/bin/bash
# finish.sh : frames (raw rgb24, 12 a second) + sound -> MP4. Every pose is held, nothing is blended.
cd "$(dirname "$0")"
ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 12 -i out/film.raw -i audio/mix.wav -vf "fps=24,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 15 -tune animation -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -t 13 out/santa-like-button.mp4
