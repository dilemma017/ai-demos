import subprocess,numpy as np,sys,glob,os
def load(p,sr=48000,ch=1):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac',str(ch),'-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout
    a=np.frombuffer(r,np.float32); return a.reshape(-1,ch) if ch>1 else a
def info(p):
    a=load(p); n=len(a); pk=np.abs(a).max()+1e-9; i=np.argmax(np.abs(a)); on=np.argmax(np.abs(a)>pk*.1); e=a**2; c=np.cumsum(e)/e.sum(); d=(np.searchsorted(c,.95)-on)/48000
    s=a[max(0,i-500):i+8192]; S=np.abs(np.fft.rfft(s*np.hanning(len(s)),65536)); f=np.fft.rfftfreq(65536,1/48000); k=S.argmax(); fl=np.exp(np.mean(np.log(S+1e-9)))/S.mean()
    print(f"{os.path.basename(p)[:52]:52s} len{n/48000:6.2f} on{on/48000:5.2f} pk@{i/48000:5.2f} t95 {d:5.2f} f0 {f[k]:6.0f} flat {fl:.3f}")
if __name__=='__main__':
    for p in sys.argv[1:]: info(p)
