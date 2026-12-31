"""Cut the frames that flight.py needs out of the original videos.

Thirteen of the 20 videos are in this repo. Save the other seven, linked in the README,
as clips/<folder>.mp4 next to this script.
"""
import os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
here=Path(__file__).resolve().parent;demos=here.parents[1]
FOLDER={'car': 'ten-years-per-hit', 'orange': 'the-last-string', 'whale': 'skywhale-crossing', 'wave': 'the-updraft', 'ray': 'cathedral-of-tides', 'pencil': 'pencil-from-the-sky', 'pong': 'the-rectangle-final', 'moto': 'the-great-escape', 'kings': 'last-two-kings-iii', 'cat': 'the-folded-savannah', 'ballet': 'gravity-ballet', 'rain': 'the-last-umbrella', 'mines': 'stone-meadow', 'tank': 'tankjolt', 'ski': 'the-longest-second', 'plane': 'ravine-express', 'dragon': 'inkstorm', 'jelly': 'blackwater-bloom', 'drift': 'redline-mirage', 'day': 'the-12-days-machine-day-12'}
FOLDER['fw']='one-more-look' # only for the fireworks at the end
def find(k):
    saved=here/'clips'/f'{FOLDER[k]}.mp4'
    return saved if saved.exists() else max((demos/FOLDER[k]).glob('*.mp4'),key=lambda p:p.stat().st_size,default=None)
missing=[FOLDER[k] for k in FOLDER if not find(k)]
if missing:sys.exit('Missing videos: '+', '.join(f'clips/{m}.mp4' for m in missing))
# name: clip, first source frame, frames, step
H=dict(car=('car',0,170,1),orange=('orange',95,170,1),whale=('whale',545,170,1),wave=('wave',75,170,1),ray=('ray',295,170,1),pencil=('pencil',74,110,2),
pong=('pong',174,130,1),moto=('moto',18,130,1),kings=('kings',68,170,1),cat=('cat',286,130,1),ballet=('ballet',472,120,2),rain=('rain',320,150,2),
mines=('mines',0,152,1),fly=('mines',1003,60,1),tank=('tank',38,130,1),ski=('ski',400,130,2),plane=('plane',327,130,1),dragon=('dragon',630,89,1),
jelly=('jelly',500,130,2),drift=('drift',570,130,1),day=('day',232,200,1),fw=('fw',1250,136,1))
S={k:(v[0],{'mines':1003,'dragon':60,'day':334,'jelly':200,'drift':60,'kings':60,'ballet':200,'rain':300,'plane':300}.get(k,0),470) for k,v in H.items() if k not in('fly','fw')}
def cut(clip,a,n,step,out,w,h,q):
    crop='crop=iw*.7:ih*.7:iw*.1771:ih*.1713,' if clip=='tank' else ''
    ss=max(0,a/60-1);off=a-round(ss*60);out=here/'work'/out;os.makedirs(out,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-nostdin','-y','-ss',f'{ss:.6f}','-i',str(find(clip)),'-an','-vf',
        f"trim=start_frame={off}:end_frame={off+n*step},select='not(mod(n\\,{step}))',setpts=N/60/TB,{crop}scale={w}:{h}:flags=area",
        '-fps_mode','passthrough','-q:v',str(q),'-start_number','0',str(out/'%04d.jpg')],check=True)
    print(out.relative_to(here),flush=True)
jobs=[(*v,f'h/{k}',1920,1080,2) for k,v in H.items()]+[(c,a,n,1,f's/{k}',480,270,3) for k,(c,a,n) in S.items()]
with ThreadPoolExecutor(2) as pool:list(pool.map(lambda j:cut(*j),jobs))
