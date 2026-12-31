import glob,json,numpy as np,soundfile as sf,re,sys
N='C C# D D# E F F# G G# A A# B'.split()
def f0(x,sr,lo,hi):
    a=np.argmax(np.abs(x)); s=x[a+int(.08*sr):a+int(.08*sr)+int(.5*sr)]
    if len(s)<4096: s=x[a:a+int(.4*sr)]
    s=s*np.hanning(len(s)); X=np.abs(np.fft.rfft(s,1<<18)); fr=np.arange(len(X))*sr/(1<<18); best=(0,0)
    L=np.log(X/X.max()+1e-4); c=np.exp(np.arange(np.log(lo),np.log(hi),.0012)); sc=np.zeros(len(c))
    for h,w in((1,1),(2,.8),(3,.6),(4,.45),(5,.3)): sc+=w*np.interp(c*h,fr,L)
    sc-=.35*np.interp(c*.5,fr,L)*0; k=c[np.argmax(sc)]; b=(fr>k*.985)&(fr<k*1.015); return fr[b][np.argmax(X[b])]
out={}
for g,(lo,hi) in {'Harp/*.wav':(25,3200),'Violins/susVib/*.wav':(180,3200),'Violins/Spic/*.wav':(180,3200),'Violins/Pizz/*.wav':(180,3200),'Cellos/susvib/*.wav':(60,900),'Cellos/spic/*.wav':(60,900),'Percussion/Glock/*.wav':(500,5000)}.items():
    for f in sorted(glob.glob('audio-kit/instruments/'+g)):
        x,sr=sf.read(f); x=x.mean(1) if x.ndim>1 else x
        m=re.search(r'_([A-G]#?)(\d)',f); nm=(N.index(m[1])+12*(int(m[2])+1)) if m else None
        if nm is not None:
            fn=440*2**((nm-69)/12); r=(fn*.94,fn*1.06); cand=[]
            # test the named octave and its neighbours by harmonic fit
            F=[f0(x,sr,fn*k*.94,fn*k*1.06) for k in(.5,1,2,4)]
            X=np.abs(np.fft.rfft(x[np.argmax(np.abs(x)):][:int(.6*sr)],1<<18)); fr=np.arange(len(X))*sr/(1<<18)
            E=[X[(fr>q*.99)&(fr<q*1.01)].max() for q in F]; mx=X.max(); k=next((i for i,e in enumerate(E) if e>.12*mx),int(np.argmax(E))); p=F[k]
        else: p=f0(x,sr,lo,hi); k=9
        md=69+12*np.log2(p/440); a=np.argmax(np.abs(x)>.02*np.abs(x).max())/sr; out[f]=[round(md,3),round(a,4),round(len(x)/sr,2),float(np.abs(x).max())]
        print(f.split('instruments/')[1], 'named',nm,'midi %.2f'%md,'oct',k,'on %.3f'%a,'len %.1f'%(len(x)/sr),'pk %.2f'%np.abs(x).max())
json.dump(out,open('bin/pitch.json','w'))
