import subprocess,numpy as np
def rd(n):
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f'assets/snd/{n}.mp3','-f','f32le','-ac','1','-ar','22050','-']),'f4');return x[int(.3*22050):]
def chroma(x):
    H=11025;C=[]
    for i in range(64):
        s=x[i*H:(i+1)*H]*np.hanning(H);F=np.abs(np.fft.rfft(s,32768));f=np.arange(len(F))*22050/32768;c=np.zeros(12);m=(f>120)&(f<2200);k=np.round(12*np.log2(f[m]/440)+69).astype(int)%12;np.add.at(c,k,F[m]**1);C.append(c-c.mean())
    return np.array(C)
A=[chroma(rd(f'm{i}')) for i in range(7)]
for i in range(6):
    r=[max(range(12),key=lambda s:np.corrcoef(np.roll(A[i],s,1)[b],A[4][b])[0,1]) for b in range(64)]
    print(i,'best transpose histogram',np.bincount(r,minlength=12),'mean corr',np.mean([np.corrcoef(A[i][b],A[4][b])[0,1] for b in range(64)]).round(2))
