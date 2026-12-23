"""Edit + typography + finishing. python3 src/comp.py still 40,120,... | video out.mp4"""
import sys,os,json,glob,subprocess,functools;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,cv2;from look import tone,read;import typo as ty
R=ty.R;S=json.load(open(f'{R}/settings.json'));CP=S['copy'];END=1140;WH=np.array([.955,.945,.92],np.float32)
FR=os.environ.get('FR',f'{R}/work/fr')
cl=lambda x:max(0.,min(1.,x));out=lambda t,p=4:1-(1-cl(t))**p;smooth=lambda t:(lambda t:t*t*t*(t*(6*t-15)+10))(cl(t))
@functools.lru_cache(8)
def ld(shot,n):
    im=read(f'{FR}/{shot}/{n:04d}.exr')
    return im if im.shape[1]==1920 else cv2.resize(im,(1920,1080),interpolation=cv2.INTER_CUBIC)
@functools.lru_cache(8)
def have(shot):return sorted(int(os.path.basename(p)[:-4]) for p in glob.glob(f'{FR}/{shot}/[0-9]*.exr'))
GX,GY=np.meshgrid(np.arange(1920,dtype=np.float32),np.arange(1080,dtype=np.float32))
@functools.lru_cache(4)
def flows(shot,a,b):
    g=[(tone(ld(shot,k),1.4).mean(-1)*255).astype(np.uint8) for k in (a,b)];d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);return d.calc(g[0],g[1],None),d.calc(g[1],g[0],None)
def plate(shot,n): # rendered frame, or flow-interpolated from both neighbours
    H=have(shot)
    if n in H:return ld(shot,int(n))
    a=max([h for h in H if h<n],default=H[0]);b=min([h for h in H if h>n],default=H[-1])
    if a==b or b-a>4:return ld(shot,a if n-a<b-n else b)
    t=(n-a)/(b-a);f,g=flows(shot,a,b)
    A=cv2.remap(ld(shot,a),GX-f[...,0]*t,GY-f[...,1]*t,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);B=cv2.remap(ld(shot,b),GX-g[...,0]*(1-t),GY-g[...,1]*(1-t),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    return A*(1-t)+B*t
def zoom(im,k,cx=960,cy=540):
    if abs(k-1)<1e-4:return im
    return cv2.warpAffine(im,np.array([[k,0,cx-k*cx],[0,k,cy-k*cy]],np.float32),(1920,1080),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def glow(cx,cy,rx,ry,col,a):return np.exp(-(((GX-cx)/rx)**2+((GY-cy)/ry)**2))[...,None]*np.array(col,np.float32)*a
def over(bg,im):return bg*(1-np.clip(im[...,3:4],0,1))+tone(im)
def put(bg,m,col=WH,a=1.):return bg*(1-(m*a)[...,None])+col*(m*a)[...,None]
def bloom(d):
    s=cv2.resize(d,(480,270),interpolation=cv2.INTER_AREA);s=np.maximum(s-.55,0);s=cv2.GaussianBlur(s,(0,0),14);return d+.16*cv2.resize(s,(1920,1080),interpolation=cv2.INTER_LINEAR)
def hit(n,f0,amt=.085,drift=.00035,k=9): # lands heavy: overscale collapses in a few frames, then creeps
    t=n-f0;return 1+amt*np.exp(-max(t,0)/k*2.6)+drift*max(t,0)
fit=lambda txt,w,**k:w/ty.width(txt,**k)
ZERO=np.zeros((1080,1920,3),np.float32)
def frame(n):
    bg=ZERO
    if n<150:
        im=plate('open',n)*(1+.9*(1-smooth(n/44)));d=over(ZERO+glow(960,560,900,620,(.050,.042,.036),smooth((n-76)/24)),im)
    elif n<270:
        im=plate('skin',n if n<210 else 209-(n-210)*.6);d=over(ZERO,im)
        if n>=210:
            i=0 if n<240 else 1;f0=210+30*i;t=CP['edge'][i];kw=dict(wd=125 if i else 100,wg=700,track=-.035);sz=fit(t,1920 if i==0 else 1925,**kw)
            y=540+sz*(.36 if i==0 else .25)
            m=ty.blurred(lambda q:ty.draw(t,960,y,sz,scale=hit(q,f0,.10,.0002),pivot=(960,540),**kw),n,6);d=np.clip(d*1.25+.03,0,1)*m[...,None]
    elif n<330:im=plate('eye',n);d=over(ZERO,np.dstack([im[...,:3]*1.4,im[...,3]]))
    elif n<390:
        i=0 if n<360 else 1;f0=330+30*i;t=CP['eyes'][i];sz=fit(t,1560)
        m=ty.blurred(lambda q:ty.draw(t,960,540+sz*.35,sz,scale=hit(q,f0,.12),pivot=(960,540)),n,6);d=put(ZERO,m)
    elif n<600:
        im=plate('hero',min(n,599));q=smooth((n-392)/30)*(1-.75*smooth((n-566)/8));d=ZERO+glow(960,540,760,560,(.080,.068,.058),q)
        for key,a,b,sz in (('ports',420,480,300),('body',480,570,430)):
            if a<=n<b:
                L,Rr=CP[key];one=min(1,*[(520 if key=='ports' else 585)/(ty.width(w)*sz) for w in (L,Rr)]);z=sz*one
                gap=325 if key=='ports' else 268;cx=968
                f1=a+15 if key=='ports' else a
                m=ty.blurred(lambda q:ty.draw(L,cx-gap-22*np.exp(-(q-a)/4)-.05*(q-a),540+z*.35,z,anchor='r',scale=hit(q,a,.05,0),pivot=(960,540)),n,6)
                if n>=f1:m=np.maximum(m,ty.blurred(lambda q:ty.draw(Rr,cx+gap+(16 if key=='body' else 0)+22*np.exp(-(q-f1)/4)+.05*(q-f1),540+z*.35,z,anchor='l',scale=hit(q,f1,.05,0),pivot=(960,540)),n,6))
                d=put(d,m)
        d=over(d,im)
    elif n<840:
        d=ZERO+glow(960,480,1150,560,(.070,.060,.052),out((n-600)/20)*(1-smooth((n-812)/24)));d=over(d,plate('explode',n));T=json.load(open(f'{R}/work/track_explode.json'))[str(n)] if n not in _T else _T[n];_T[n]=T
        for i,k in enumerate(CP['layers']):
            f0=660+30*i;t=n-f0
            if t<0 or n>=812:continue
            x,y0=T[k][1];y0+={'eye':74,'core':14}.get(k,16);yb=918;g=out(t/14,4);a=1-smooth((n-800)/10);nm,sp=CP['layers'][k]
            y1=y0+(yb-62-y0)*g;s=np.zeros((1080,1920),np.float32);cv2.line(s,(int(x*16),int(y0*16)),(int(x*16),int(y1*16)),1.,2,cv2.LINE_AA,4);cv2.circle(s,(int(x*16),int(y0*16)),int(5*16*min(1,t/5)),1.,-1,cv2.LINE_AA,4)
            d=put(d,s,a=.62*a)
            clip=(0,yb-52,1920,66);m=ty.blurred(lambda q:ty.draw(nm,x,yb+58*(1-out((q-f0-4)/14,4)),52,wd=108,wg=640,clip=clip),n,4) if t>=3 else 0*s;d=put(d,m,a=a)
            clip=(0,yb+16,1920,48);m=ty.blurred(lambda q:ty.draw(sp,x,yb+50+44*(1-out((q-f0-9)/14,4)),30,wd=104,wg=430,track=-.005,clip=clip),n,4) if t>=8 else 0*s;d=put(d,m,a=.66*a)
    else:
        d=lineup(n)
    d=bloom(d);v=1-.10*(((GX-960)/1100)**2+((GY-540)/700)**2)[...,None];rng=np.random.default_rng(n);g=rng.normal(0,1,(540,960,1)).astype(np.float32);g=cv2.resize(g,(1920,1080),interpolation=cv2.INTER_LINEAR)[...,None]
    d=d*np.clip(v,0,1);d=d+g*.0045*(.35+d)+(rng.random((1080,1920,1),np.float32)-.5)/255
    return (np.clip(d,0,1)*255+.5).astype(np.uint8)
_T={}
def lineup(n):
    H=f'{FR}/lineup';w=[0 if n<f else 1+.9*np.exp(-(n-f)/5) for f in (840,870,900)];push=1+.018*out((n-840)/300,2)
    im=sum(ld("lineup_g",i)*w[i]*(.80,.86,1)[i] for i in range(3))
    if n<940: # a finish stays black until its own light strikes
        A=np.zeros(1920,np.float32);X=np.arange(1920);b=(-500,(LXP[0]+LXP[1])/2,(LXP[1]+LXP[2])/2,2400)
        for i,f in enumerate((840,870,900)):A+=(cl((n-f+1)/3) if n>=f else 0)*(1/(1+np.exp(-(X-b[i])/7))-1/(1+np.exp(-(X-b[i+1])/7)))
        im=im*A[None,:,None]
    if n>=1012 and have('lineup'):c=int(.56*1920)+1;im=im.copy();im[:,c:]=plate('lineup',min(n,have('lineup')[-1]))[:,c:]
    im=np.dstack([im[...,:3],np.zeros(im.shape[:2],np.float32)]);d=ZERO+glow(960,600,1200,420,(.045,.039,.034),out((n-840)/80));d=d+tone(im)
    for i,(f,x) in enumerate(zip((840,870,900),LXP)):
        t=n-f
        if t<4:continue
        nm=S['finishes'][i]['name'];yb=1000;m=ty.blurred(lambda q:ty.draw(nm,x,yb+44*(1-out((q-f-4)/14,4)),32,wd=106,wg=520,track=0,clip=(0,yb-34,1920,46)),n,4);d=put(d,m,a=.86)
    if n>=960:
        sz=300;m=ty.blurred(lambda q:ty.draw(CP['name'],960,300,sz,wd=112,wg=660,scale=hit(q,960,.16,.0001,11),pivot=(960,200)),n,6);d=put(d,m)
    return zoom(d.astype(np.float32),push,960,700)
LXP=[960+1920*85/36*x/18.8 for x in (-2.05,-.28,1.5)]
def video(path,a=0,b=END,crf=14):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r','60','-i','-','-c:v','libx264','-preset','medium','-crf',str(crf),'-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',path],stdin=subprocess.PIPE)
    for n in range(a,b):p.stdin.write(frame(n).tobytes())
    p.stdin.close();assert p.wait()==0
def seg(a,b):t=f'{R}/work/seg/tmp{a}.mp4';video(t,a,b);os.replace(t,f'{R}/work/seg/{a:04d}.mp4')
if __name__=='__main__':
    if sys.argv[1]=='still':
        for n in map(int,sys.argv[2].split(',')):cv2.imwrite(f'{R}/work/s{n:04d}.{sys.argv[3] if len(sys.argv)>3 else "jpg"}',frame(n)[...,::-1])
    else: # segments, two at a time; only missing ones are drawn, so a fix re-encodes just its own part
        from multiprocessing import Pool;cv2.setNumThreads(1);E=[0,150,270,390,480,600,720,840,960,END];os.makedirs(f'{R}/work/seg',exist_ok=True)
        J=[(a,b) for a,b in zip(E,E[1:]) if not os.path.exists(f'{R}/work/seg/{a:04d}.mp4')]
        with Pool(2) as P:P.starmap(seg,J,1)
        open(f'{R}/work/seg/l.txt','w').write(''.join(f"file '{a:04d}.mp4'\n" for a in E[:-1]));subprocess.check_call(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',f'{R}/work/seg/l.txt','-c','copy','-movflags','+faststart',sys.argv[2]])
