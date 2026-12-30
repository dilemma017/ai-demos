"""Renderer for The Last String. Windows, NVIDIA GPU, OpenGL 3.3."""
from pathlib import Path
import os,sys,hashlib,time,json,shutil,subprocess
from PIL import Image
root=Path(__file__).resolve().parents[1]
src=root/'src'
from studio import Studio
from acts import scene
import numpy as np
start=time.perf_counter()
def src_hash():
    sources=['render.py','studio.py','glcore.py','acts.py','botany.py','macro.py','cosmos.py']
    fs=[src/n for n in sources]+sorted([p for p in src.iterdir() if p.suffix in ('.glsl','.vert','.frag')])
    return hashlib.sha256(b''.join(p.read_bytes() for p in fs)).hexdigest()
def publish(path,data):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf-8')
    tmp.replace(path)
def checksum(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def ready(path,seed):
    meta=path.with_suffix('.json')
    if not (path.is_file() and meta.is_file()):return False
    r=json.loads(meta.read_text(encoding='utf-8'))
    return r['seed']==seed and r['file']==checksum(path)
def attach(path,seed,**kw):
    publish(path.with_suffix('.json'),dict(seed=seed,file=checksum(path),**kw))
def looks(args):
    width,samples,label,*times=args
    w=int(width); samples=int(samples)
    folder=root/'look'/label
    folder.mkdir(parents=True,exist_ok=True)
    seed=src_hash()+'_'+width+'_'+str(samples)
    gl=None
    for value in times:
        p=folder/(value+'.png')
        if ready(p,seed):continue
        if gl is None:gl=Studio(w,w>=1920)
        t0=time.perf_counter()
        a=gl.frame(scene,float(value),samples)
        image=Image.fromarray(a[::-1])
        tmp=p.with_suffix('.tmp')
        image.save(tmp,format='PNG',compress_level=2)
        tmp.replace(p)
        attach(p,seed,time=float(value),resolution=image.size,seconds=time.perf_counter()-t0)
        print(p.name,round(time.perf_counter()-t0,3),'sec',flush=True)
    print('Elapsed',round(time.perf_counter()-start,2))
if __name__=='__main__':
    job=sys.argv[1]
    if job=='look':looks(sys.argv[2:])
    elif job in ('film','proof','bench'):
        from sequence import roll,benchmark
        if job=='bench':benchmark(sys.argv[2:],src_hash())
        else:roll(job,sys.argv[2:],src_hash())
    else:raise ValueError('unknown render mode '+job)
