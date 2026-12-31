"""Grade the rendered frames and join them with the soundtrack from the finished film.

python src/join.py work/film
"""
import subprocess,sys
from pathlib import Path
from edit import END
import polish
folder=Path(sys.argv[1]);here=Path(__file__).resolve().parents[1]
missing=[f for f in range(END) if not (folder/f'{f:04d}.tga').exists()]
if missing:sys.exit(f'{len(missing)} frames are missing, starting with {missing[0]}')
cmd=['ffmpeg','-y','-hide_banner','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','60','-i','-','-i',str(here/'one-more-look.mp4'),
    '-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-c:v','libx264','-preset','medium','-crf','14','-maxrate','27M','-bufsize','24M','-c:a','copy','-movflags','+faststart','one-more-look-1080p.mp4']
with subprocess.Popen(cmd,stdin=subprocess.PIPE) as enc:
    for f in range(END):enc.stdin.write(polish.develop(folder,f).tobytes())
    enc.stdin.close()
    if enc.wait():sys.exit('FFmpeg stopped')
print('one-more-look-1080p.mp4')
