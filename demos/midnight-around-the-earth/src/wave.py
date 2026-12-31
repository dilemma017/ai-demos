import numpy as np
n=2048;g=np.random.default_rng(12);ky=np.fft.fftfreq(n)[:,None]*n;kx=np.fft.rfftfreq(n)[None]*n;k=np.hypot(kx,ky)+1e-6;L=[]
for pk,an in((70,.5),(150,-.4)):
    th=np.arctan2(ky,kx)-an; S=np.exp(-(np.log(k/pk)/.55)**2)*(.25+np.cos(th)**2)
    a=np.fft.irfft2(np.fft.rfft2(g.standard_normal((n,n)))*S,s=(n,n));a/=a.std();L.append(np.uint8(np.clip(128+a*42,0,255)))
np.stack(L,-1).tofile('bin/wave.u8')
