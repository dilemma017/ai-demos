"""Rebuild the recap from the 20 original videos. Needs Python 3 and FFmpeg.

Thirteen of them are in this repo. Download the other seven from the links in the
README and save them as clips/<folder>.mp4, then run

python cut.py
"""
import subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
demos=here.parent
# folder, frames in the recap, first source frame, step (2 = double speed)
CUTS=[
    ('ten-years-per-hit',90,0,1),('the-last-string',90,135,1),('skywhale-crossing',90,588,1),
    ('the-updraft',60,112,1),('cathedral-of-tides',90,332,1),('pencil-from-the-sky',60,134,2),
    ('the-rectangle-final',60,204,1),('the-great-escape',60,48,1),('last-two-kings-iii',60,128,1),
    ('stone-meadow',95,1,1),('stone-meadow',55,96,1),('stone-meadow',30,1003,1),
    ('tankjolt',45,58,1),('the-longest-second',45,432,2),('the-folded-savannah',45,316,1),
    ('ravine-express',45,357,1),('inkstorm',60,646,1),('blackwater-bloom',45,560,2),
    ('redline-mirage',45,588,2),('gravity-ballet',45,532,2),('the-last-umbrella',45,380,2),
    ('the-12-days-machine-day-12',45,262,1),('ten-years-per-hit',135,64,1)]
assert sum(c[1] for c in CUTS)==24*60
def find(folder):
    saved=here/'clips'/f'{folder}.mp4'
    if saved.exists():return saved
    return max((demos/folder).glob('*.mp4'),key=lambda p:p.stat().st_size,default=None)
missing=sorted({c[0] for c in CUTS if not find(c[0])})
if missing:sys.exit('Missing videos: '+', '.join(f'clips/{m}.mp4' for m in missing))
parts=here/'parts';parts.mkdir(exist_ok=True)
for i,(folder,count,first,step) in enumerate(CUTS):
    clip=find(folder)
    seek=max(first/60-1,0);skip=first-round(seek*60)
    crop='crop=1344:756:340:185,' if folder=='tankjolt' else ''
    look=(f"trim=start_frame={skip}:end_frame={skip+count*step},select='not(mod(n\\,{step}))',setpts=N/60/TB,{crop}"
        'scale=1920:1080:flags=lanczos,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709,format=yuv420p')
    subprocess.run(['ffmpeg','-y','-v','error','-nostdin','-ss',f'{seek:.6f}','-i',str(clip),'-an','-vf',look,'-r','60',
        '-c:v','libx264','-preset','veryfast','-qp','6',str(parts/f'{i:02d}.mkv')],check=True)
    print(f'{i+1:2}/{len(CUTS)}',folder,flush=True)
(parts/'list.txt').write_text(''.join(f"file '{i:02d}.mkv'\n" for i in range(len(CUTS))))
subprocess.run(['ffmpeg','-y','-v','error','-nostdin','-f','concat','-safe','0','-i',str(parts/'list.txt'),'-i',str(here/'2026-in-24-seconds.mp4'),
    '-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',
    str(here/'rebuilt.mp4')],check=True)
print('rebuilt.mp4')
