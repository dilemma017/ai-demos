"""2D rigid body: the last finish loses its balance. Uses the real silhouette, so contacts (and the knock) are physical."""
import numpy as np,json,os,sys
import build
from scipy.spatial import ConvexHull
import functools
FALL=1012; G=95.  # frame where the last push of air wins, gravity in units/s^2
def hull(i):
    from shots import LSC,LYAW
    d=np.concatenate([build.hemi(160,1).reshape(-1,3),build.hemi(160,0).reshape(-1,3)]);v=d*build.rad(d)[:,None]*np.array(LSC[i]);a=np.radians(LYAW[i])
    x=v[:,0]*np.cos(a)-v[:,1]*np.sin(a);p=np.stack([x,v[:,2]],1);return p[ConvexHull(p).vertices]
def rot(p,a):c,s=np.cos(a),np.sin(a);return np.stack([p[:,0]*c+p[:,1]*s,-p[:,0]*s+p[:,1]*c],1) # +a tips to +x
def balance(p): # tilt near upright where the support height is a maximum = standing on its end
    A=np.radians(np.linspace(-9,9,721));h=np.array([-rot(p,a)[:,1].min() for a in A]);sup=np.array([rot(p,a)[rot(p,a)[:,1].argmin(),0] for a in A]);j=np.argmin(abs(sup));return A[j],h[j]
def sim(p,a0):
    # area, centroid at origin approx; inertia of the polygon
    q=np.roll(p,-1,0);cr=abs(p[:,0]*q[:,1]-q[:,0]*p[:,1]);I=(cr*((p*p).sum(1)+(p*q).sum(1)+(q*q).sum(1))).sum()/(6*cr.sum())
    dt=1/60/160;x,z,a=0.,-rot(p,a0)[:,1].min(),a0;vx=vz=0.;w=.16;out=[(x,z,a)];hits=[]
    for f in range(150):
        for _ in range(160):
            vz-=G*dt;r=rot(p,a);c=np.where(r[:,1]+z<.0015)[0]
            for _k in range(4):
                for j in c:
                    rx,rz=r[j];ux=vx+w*rz;uz=vz-w*rx
                    if uz<0:
                        e=.28 if uz<-1.2 else 0.;m=1/(1+rx*rx/I);J=-(1+e)*uz*m
                        if uz<-1.2:hits.append((f+_/160,-uz))
                        T=-ux/(1+rz*rz/I);T=max(-.55*J,min(.55*J,T));vx+=T;vz+=J;w+=(T*rz-J*rx)/I
            w*=1-(4.2 if hits else .9)*dt;x+=vx*dt;z+=vz*dt;a+=w*dt
            pen=(rot(p,a)[:,1]+z).min()
            if pen<0:z-=pen*.6
        out.append((x,z,a))
    return out,hits
@functools.lru_cache(None)
def data():
    B=[balance(hull(i)) for i in range(3)];o,h=sim(hull(2),B[2][0]);return B,o,h
def poses():
    B,o,h=data()
    def f(i,n):
        if i<2 or n<=FALL:return 0.,B[i][1],B[i][0]
        return o[min(len(o)-1,int(n-FALL))]
    return f
if __name__=='__main__':
    B,o,h=data();print('balance',[(round(np.degrees(a),1),round(z,2)) for a,z in B]);print([(k,round(np.degrees(o[k][2])),round(o[k][0],2),round(o[k][1],2)) for k in range(0,130,6)])
    g=[]
    for f,v in h:
        if not g or f-g[-1][0]>2.5:g.append([f,v])
        else:g[-1][1]=max(g[-1][1],v)
    print('hits',[(round(FALL+f,1),round(v,2)) for f,v in g]);json.dump([(FALL+f,v) for f,v in g],open(build.R+'/work/hits.json','w'))
