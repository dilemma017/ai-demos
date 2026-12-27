# Sounds embedded in the playable page: only cc0_ files and VSCO 2 CE (CC0) samples.
import sys,glob,json,base64,subprocess,numpy as np
sys.path.insert(0,'tools');from an import load
K='audio-kit/';f=lambda q:glob.glob(f'{K}sfx/**/cc0_{q}.flac',recursive=True)[0];v=lambda q:f'{K}instruments/Percussion/{q}.wav'
def s(p,r=1,mx=1.2):
    a=load(p);m=np.abs(a);o=np.argmax(m>m.max()*.06);a=a[max(0,o-60):];n=int(min(len(a),mx*48000)/r);x=np.linspace(0,min(len(a),mx*48000)-1.01,n);i=x.astype(int);a=a[i]*(1-(x-i))+a[i+1]*(x-i);k=min(900,len(a)//4);a[-k:]*=np.linspace(1,0,k);return a/np.abs(a).max()
def mix(*L):
    n=max(len(a) for a,g in L);o=np.zeros(n)
    for a,g in L:o[:len(a)]+=a*g
    return o/np.abs(o).max()*.8
R={'hit':[mix((s(f('dry-thud'),r),.9),(s(f('impact-wood-light'),r*.62),.45),(s(v(b),1.5,.35),.5)) for r,b in[(.85,'BDrumNewhit_v4_rr1_Sum'),(.93,'BDrumNewhit_v4_rr2_Sum'),(1.0,'BDrumNewhit_v3_rr1_Sum'),(.9,'Conga-HitN_v3_rr1_Sum')]],
 'bounce':[mix((s(f(f'impact-soft-{i}'),1.35,.25),1)) for i in(1,2,3)],'slide':[mix((s(f('slide-1'),.8),1)),mix((s(f('slide-2'),.8),1)),mix((s(f('drag-item'),.8,.5),1))],
 'wall':[mix((s(f('impact-soft-1'),.8),1),(s(f('dry-thud'),.7),.5))],'thud':[mix((s(v('BDrumNewhit_v6_rr1_Sum'),.8,1.0),1),(s(f('dry-thud'),.55),.8),(s(f('impact-soft-2'),.6),.6))]}
O={}
for k,L in R.items():
    O[k]=[]
    for a in L:
        m=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','48000','-ac','1','-i','-','-c:a','libmp3lame','-b:a','80k','-f','mp3','-'],input=a.astype(np.float32).tobytes(),capture_output=True,check=True).stdout;O[k].append(base64.b64encode(m).decode())
json.dump(O,open('out/gamesnd.json','w'));print({k:len(v) for k,v in O.items()},sum(len(x) for L in O.values() for x in L)//1024,'KB')
