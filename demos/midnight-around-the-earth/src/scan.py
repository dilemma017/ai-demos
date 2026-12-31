"""Every frame: does any 40x40 px block differ from BOTH neighbours while the neighbours agree? (one-frame glitch)"""
import subprocess,numpy as np
p=subprocess.run('ffmpeg -loglevel error -i out/midnight_around_the_earth.mp4 -vf scale=384:216:flags=area,format=gray -f rawvideo -'.split(),capture_output=True).stdout
a=np.frombuffer(p,np.uint8).reshape(-1,216,384).astype(np.float32); b=a.reshape(len(a),27,8,48,8).mean((2,4))
g=np.minimum(abs(b[1:-1]-b[:-2]),abs(b[1:-1]-b[2:]))-abs(b[2:]-b[:-2]); s=np.sort(g.reshape(len(g),-1),1)[:,-20:].mean(1); i=np.argsort(-s)[:6]
m=a.mean((1,2)); print('frames',len(a),'glitch score, top:',[(int(k)+1,round(float(s[k]),1)) for k in i],'max brightness step %.1f at %d'%(abs(np.diff(m)).max(),abs(np.diff(m)).argmax()+1))
