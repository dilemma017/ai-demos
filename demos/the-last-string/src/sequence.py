"""Constant-cadence OpenGL export. Assemble rechecked, individually resumable
closed GOPs. The encoder reads one uncompressed RGB picture at a time."""
from pathlib import Path
import numpy as np
from PIL import Image
import json,shutil,time,hashlib,subprocess as sp,sys,os
root=Path(__file__).resolve().parents[1]
src=root/'src'

def video_info(p):
    cmd=['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=codec_name,width,height,avg_frame_rate,r_frame_rate,nb_frames,pix_fmt,color_space,color_transfer,color_primaries,duration,bit_rate,time_base','-of','json',str(p)]
    return json.loads(sp.check_output(cmd,creationflags=sp.CREATE_NO_WINDOW))['streams'][0]
def confirm(p,width,fps,frames):
    s=video_info(p)
    assert (s['codec_name'],s['width'],s['height'],s['avg_frame_rate'],s['pix_fmt'])==('h264',width,width*9//16,str(fps)+'/1','yuv420p'),s
    assert int(s['nb_frames'])==frames and abs(float(s['duration'])-frames/fps)<.00001,s
    assert s.get('color_space')==s.get('color_primaries')==s.get('color_transfer')=='bt709',s
    return s
def hashfile(path):
    with open(path,'rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def write(path,d):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(d,indent=2,ensure_ascii=False),encoding='utf-8')
    tmp.replace(path)
def free(needed):
    available=shutil.disk_usage(root).free
    if available<needed:raise OSError(f'Need {round(needed/1048576)} MiB, free {round(available/1048576)} MiB. All completed parts are preserved.')
def verify(p,seed):
    j=p.with_suffix('.json')
    if not (p.is_file() and j.is_file()):return False
    r=json.loads(j.read_text(encoding='utf-8'))
    return r['seed']==seed and r['file']==hashfile(p)
def mux(parts,p,fps,frames,width,track=None):
    lst=p.with_suffix('.ffconcat')
    playlist='ffconcat version 1.0\n'
    for f in parts:
        name=os.path.relpath(f,p.parent).replace('\\','/')
        if not name or "'" in name or name.startswith('..'): raise ValueError(name)
        playlist+="file '"+name+"'\n"
    lst.write_text(playlist,encoding='utf-8')
    temp=p.with_name(p.stem+'.building.mp4')
    args=['ffmpeg','-hide_banner','-xerror','-nostdin','-loglevel','warning','-y','-threads','2','-f','concat','-safe','0','-i',str(lst)]
    if track:
        args+=['-i',str(track),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k','-ar','48000','-ac','2','-metadata','title=The Last String']
    else:args+=['-map','0:v:0','-an']
    args+=['-c:v','copy','-video_track_timescale','60000','-movflags','+faststart',str(temp)]
    sp.run(args,check=True,creationflags=sp.CREATE_NO_WINDOW)
    result=confirm(temp,width,fps,frames)
    temp.replace(p)
    return result
def codec(w,fps):
    args=['ffmpeg','-hide_banner','-loglevel','error','-nostdin','-xerror','-y','-threads','2','-filter_threads','2','-f','rawvideo','-pix_fmt','rgb24','-s:v',f'{w}x{w*9//16}','-r',str(fps),'-i','pipe:0','-an',
       '-vf','vflip,scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,setsar=1,setparams=range=limited:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
       '-c:v','libx264','-preset','medium' if w>=1920 else 'veryfast','-threads','4','-g',str(fps),'-bf','2','-profile:v','high',
       '-x264-params','scenecut=0:open-gop=0:b-adapt=0:aq-mode=3:rc-lookahead=16:chromaloc=0:colorprim=bt709:transfer=bt709:colormatrix=bt709',
       '-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',
       '-video_track_timescale','60000','-crf','13.5' if w>=1920 else '15']
    if w>=1920:args+=['-level:v','5.2','-maxrate','80M','-bufsize','90M','-refs','4']
    return args
def optical(i,fps,samples):
    # During fast pass-bys more temporal taps and a shorter physical exposure
    # preserve sharp edges. All output frames are integrated at their own times.
    t=i/fps
    if samples<4:return samples,.37
    import math
    near=lambda place,r: math.exp(-((t-place)/r)**2)
    u=near(.21,.29)+near(1.67,.24)+near(2.64,.52)+near(3.43,.67)+near(4.79,.58)+near(7.23,.54)+near(8.42,.63)+near(12.32,.6)+near(16.57,.79)+near(23.92,.22)
    v=near(2.59,.48)+near(3.31,.61)+near(4.405,.43)+near(7.43,.391)
    return samples+round(min(1.,u)*(samples*.47)+min(1.,v)*(samples*.49)),.434-.19*min(1.,u+.51*v)
def roll(job,args,signature):
    from acts import scene
    from studio import Studio
    # job proof: label, width, fps, samples. job film: label, minimum samples, begin, end (whole seconds).
    label=args[0]
    if not label.isalnum():raise ValueError(label)
    movie=job=='film'
    if movie:
        w,fps,n=3840,60,int(args[1])
        a,b=(int(args[2]),int(args[3])) if len(args)>2 else (0,24)
        assert 0<=a<b<=24 and n>=4
    else:
        w,fps,n=map(int,args[1:4])
        a,b=0,24
        assert w%32==0 and 60%fps==0 and fps%5==0 and n>=1
    dest=root/('parts' if movie else 'look')/label
    dest.mkdir(parents=True,exist_ok=True)
    spec=codec(w,fps)
    seed=hashlib.sha256((signature+hashfile(Path(__file__))+str(n)+str(spec)).encode()).hexdigest()
    start=time.perf_counter()
    gl=None
    for sec in range(a,b):
        clip=dest/f's{sec:02d}.mp4'
        if verify(clip,seed):continue
        if clip.exists() and clip.with_suffix('.json').exists():
            raise ValueError('Different source or damaged checkpoint. Use a new version label: '+str(clip))
        free((715 if movie else 190)*1048576)
        if gl is None:gl=Studio(w,w>=1920)
        t0=time.perf_counter()
        temp=clip.with_suffix('.building.mp4')
        ticks=[];taps=[];previous=None;means=[]
        trace=[];views=[]
        h=hashlib.sha256()
        with open(clip.with_suffix('.log'),'wb') as err:
            proc=sp.Popen([*spec,str(temp)],stdin=sp.PIPE,stdout=sp.DEVNULL,stderr=err,creationflags=sp.CREATE_NO_WINDOW)
            try:
                for i in range(sec*fps,(sec+1)*fps):
                    t1=time.perf_counter()
                    ns,shutter=optical(i,fps,n)
                    pix=gl.frame(scene,i/fps,ns,shutter)
                    assert pix.shape==(w*9//16,w,3) and pix.dtype==np.uint8
                    v=pix[::17,::17].copy()
                    mu=v.mean()
                    if mu<2.1 or mu>250.:raise AssertionError(('bad light',i,mu))
                    if previous is not None and np.array_equal(v,previous):raise AssertionError(('frozen',i))
                    if previous is not None:trace.append(round(float(np.mean(abs(v.astype('f')-previous))),4))
                    previous=v
                    if not movie and (i%fps)%(fps//5)==0:
                        views.append(Image.fromarray(pix[::-1]).resize((320,180),Image.Resampling.LANCZOS))
                    means.append(round(mu,4));h.update(v.tobytes())
                    proc.stdin.write(memoryview(pix).cast('B'))
                    ticks.append(round(time.perf_counter()-t1,4));taps.append(ns)
            finally:
                try:proc.stdin.close()
                finally:rc=proc.wait()
        if rc:raise RuntimeError('ffmpeg '+str(rc)+' '+clip.with_suffix('.log').read_text(encoding='utf-8',errors='replace')[-700:])
        info=confirm(temp,w,fps,fps)
        temp.replace(clip)
        duration=time.perf_counter()-t0
        record=dict(seed=seed,file=hashfile(clip),info=info,renderSeconds=round(duration,4),taps=taps,secondsPerFrame=ticks,means=means,mosaic=h.hexdigest(),first=sec*fps)
        record['deltas']=trace
        if not movie:
            strip=Image.new('RGB',(320*len(views),180))
            for j,im in enumerate(views):strip.paste(im,(j*320,0))
            strip.save(clip.with_suffix('.jpg'),quality=92,subsampling=0)
        write(clip.with_suffix('.json'),record)
        print('%s %02d / 24 | %d exposures | %.2fs | %.1f Mb/s'%(label,sec+1,sum(taps),duration,clip.stat().st_size/125000),flush=True)
    clips=[dest/f's{i:02d}.mp4' for i in range(24)]
    if not all(verify(clip,seed) for clip in clips):return
    if movie:
        write(dest/'complete.json',dict(seed=seed,frames=1440,width=w,fps=60,minimumSamples=n,parts=[p.name for p in clips]))
    else:
        mp4=dest.with_suffix('.mp4')
        mux(clips,mp4,fps,fps*24,w)
        (root/'qa').mkdir(exist_ok=True)
        for j in range(4):
            q=Image.new('RGB',(1600,6*183),(4,9,19))
            for k in range(6):
                with Image.open(clips[6*j+k].with_suffix('.jpg')) as row:q.paste(row,(0,183*k))
            q.save(root/'qa'/(label+'-phase'+str(j)+'.jpg'),quality=94,subsampling=0)
        write(mp4.with_suffix('.json'),dict(seed=seed,file=hashfile(mp4),fps=fps,width=w,samples=n))
    print(job,'wall seconds',round(time.perf_counter()-start,2),flush=True)
def benchmark(args,signature):
    from acts import scene
    from studio import Studio
    label,n,*ids=args
    n=int(n)
    folder=root/'look'/label
    folder.mkdir(parents=True,exist_ok=True)
    sig=signature+hashfile(Path(__file__))+str(n)
    gl=None
    for v in ids:
        i=round(float(v)*60)
        p=folder/(v+'.jpg')
        if verify(p,sig):continue
        free(240*1048576)
        if gl is None:gl=Studio(3840,True)
        nt,sh=optical(i,60,n)
        t0=time.perf_counter()
        x=gl.frame(scene,i/60,nt,sh)
        elapsed=time.perf_counter()-t0
        im=Image.fromarray(x[::-1])
        part=p.with_suffix('.tmp')
        im.save(part,format='JPEG',quality=97,subsampling=0)
        part.replace(p)
        im.resize((1152,648),Image.Resampling.LANCZOS).save(folder/(v+'-small.jpg'),quality=96,subsampling=0)
        write(p.with_suffix('.json'),dict(seed=sig,file=hashfile(p),frame=i,seconds=round(elapsed,4),times=nt,shutter=sh))
        print(v,nt,'samples in',round(elapsed,3),'sec',flush=True)
