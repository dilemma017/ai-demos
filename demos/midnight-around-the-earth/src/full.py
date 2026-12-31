import subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
import timeline as T
out,ss=sys.argv[1],sys.argv[2]; W,H,Q,P=('960','540','20','veryfast') if out.startswith('prev') else ('1920','1080','17','medium'); only=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None
os.makedirs(out,exist_ok=True); S=60; ch=list(range(0,T.NF,S))
def job(a):
    f=f'{out}/{a:05d}.mp4'
    if os.path.exists(f) and not(only and a//S in only): return
    t=f[:-4]+'_tmp.mp4'; subprocess.check_call(['./render',W,H,t,str(a),str(a+S),'1',Q,P,ss]); os.replace(t,f); print(a,flush=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(job,ch))
open(f'{out}/list.txt','w').write(''.join(f"file '{a:05d}.mp4'\n" for a in ch))
subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','concat','-i',f'{out}/list.txt','-c','copy',f'{out}/video.mp4']); print('done')
