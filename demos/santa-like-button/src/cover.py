# the cover: one extra pose, built from frame 0 of the film
import math
L=open('frames.txt').read().split('\n'); n=L[0].split(); c=dict(zip(n,map(float,L[36].split()))); f0=dict(zip(n,map(float,L[3].split())))
for q in f0:
    if q[0]=='n' and q[1] in 'abf': c[q]=f0[q]
D=math.pi/180
c.update(px=-.150,py=.315,pz=-.46,yaw=0,lean=.10,roll=.10,sq=1,hy=.10,hp=.0,hr=.12,hat=.02,hatr=.05,lidL=.42,lidR=.50,lidr=.16,low=.45,ex=.10,ey=.08,bhL=.75,bhR=.60,baL=.55,baR=.55,tipx=-.22,tipy=.08,tipz=.02,by=0,bp=0,br=0,
 dx=.235,dy=1.625,dz=.055,dyaw=-.05,dpit=.22,drol=-.27,dsc=1.02,knock=0,tw=.25,cx=.0,cy=1.38,cz=3.42,kx=.0,ky=1.375,kz=0,fov=30,fd=3.42,ap=.006,gx=1.5,gy=.2,gz=-3,ghost=0)
c.update(hLx=.10,hLy=1.02,hLz=-.36,hRx=.02,hRy=.95,hRz=-.33,fLy=1,fRy=1)
open('cover.txt','w').write(' '.join(n)+'\n'+' '.join('%.5f'%c[q] for q in n)+'\n')
