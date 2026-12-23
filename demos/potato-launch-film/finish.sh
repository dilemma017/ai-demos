# -30 LUFS, then mux without touching the picture
set -e; cd "$(dirname "$0")"
I=$(ffmpeg -hide_banner -i work/mix.wav -af ebur128 -f null - 2>&1 | grep 'I:' | tail -1 | awk '{print $2}')
G=$(python3 -c "print(-30-($I))")
ffmpeg -v error -y -i out/picture.mp4 -i work/mix.wav -map 0:v -map 1:a -c:v copy -af "volume=${G}dB" -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/potato_launch_film.mp4
ffmpeg -hide_banner -i out/potato_launch_film.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E 'I:|Peak:|LRA:' | tail -3
