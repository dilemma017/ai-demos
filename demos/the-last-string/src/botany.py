"""Parametric mandarin, the free end of the pith, liquids and botanical detail.
Coordinates in fruit radii. +Z points towards the lens in the first shot.
"""
import numpy as np
from math import cos as c, sin as s, pi, tau, exp, sqrt
from functools import lru_cache

A=np.asarray
def V(*x):return np.array(x,float)
def sat(x):return np.clip(x,0.,1.)
def sm(a,b,x):
    q=sat((x-a)/(b-a))
    return q*q*(3.-2.*q)
def norm(x):return np.sqrt((x*x).sum(axis=-1,keepdims=True))
def unit(x):return x/np.maximum(norm(x),1.e-10)
def xyz(*a):return np.stack(np.broadcast_arrays(*a),-1)
def mix(a,b,x):return a+(b-a)*x
def X(a):return A(((1,0,0),(0,c(a),-s(a)),(0,s(a),c(a))))
def Y(a):return A(((c(a),0,s(a)),(0,1,0),(-s(a),0,c(a))))
def Z(a):return A(((c(a),-s(a),0),(s(a),c(a),0),(0,0,1)))
ID=np.eye(3)
ZERO=np.zeros(3)
def traj(x,*keys):
    """Shape-preserving cubic Hermite. Rest at a reversal, conserve tangents at seams."""
    keys=np.array(keys,float)
    t,y=keys[:,0],keys[:,1:]
    i=np.searchsorted(t,x,side='right')-1
    if i<0:b=y[0]
    elif i>=len(t)-1:b=y[-1]
    else:
        d=np.diff(t);v=np.diff(y,axis=0)/d[:,None]
        def m(j):
            if j==0 or j>=len(t)-1:return 0
            return np.where(v[j-1]*v[j]>0,2*v[j-1]*v[j]/(v[j-1]+v[j]+1e-14),0)
        f=(x-t[i])/d[i]
        b=mix(y[i],y[i+1],f*f*(3.-2.*f))+d[i]*f*(1-f)*((1-f)*m(i)-f*m(i+1))
    return float(b[0]) if len(b)==1 else b

def lattice(u,v):
    return np.linspace(0,1,u+1)[None,:],np.linspace(0,1,v+1)[:,None]
def graph(p,uv,normal=None):
    if normal is None:
        normal=unit(np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0)))
    return np.concatenate((p,normal,np.broadcast_to(uv,p.shape[:-1]+(2,))),axis=-1).astype('f')
@lru_cache(None)
def triangles(rows,cols):
    i=(np.arange(cols-1)[None,:]+np.arange(rows-1)[:,None]*cols).reshape(-1,1)
    return (i+np.array([0,1,cols,cols,1,cols+1])).astype('u4')
def geometry(p):
    return p.reshape(-1,8),triangles(*p.shape[:2]).ravel()
def combine(items):
    xs=[];ys=[];n=0
    for v,i in items:
        xs.append(v);ys.append(i+n);n+=len(v)
    return np.vstack(xs),np.concatenate(ys)
def body(q,a,thick=1):
    # A squat, faintly ribbed spheroid. A sunken rosette and blossom scar at the poles.
    d=np.sin(q);h=np.cos(q)
    lobe=a*10.+.46*h+.32*np.sin(3*a+.18)
    radial=d*(1+.009*np.cos(lobe)*d+.006*np.sin(3*a+q*4)*d+.0028*np.cos(a*21-q*6)*d)
    side=xyz(np.cos(a)*radial,h*(.881-.144*np.exp(-d*d*23)-.024*np.cos(lobe)*np.exp(-((d-.244)**2)*44)*sm(.02,.18,d))+.0042*np.sin(4*a-6*q)*d,np.sin(a)*radial)
    return side*np.asarray(thick)[...,None]
def planet():
    u,v=lattice(448,208)
    b=v*pi*(1.-2.e-5)+.00001
    return geometry(graph(body(b,u*tau),xyz(u,v)))
def sphere(m=32,n=20):
    u,v=lattice(m,n);p=.0001+v*(pi-.0002)
    a=tau*u
    r=xyz(np.cos(a)*np.sin(p),np.cos(p),np.sin(a)*np.sin(p))
    return geometry(graph(r,xyz(u,v),r))
def crescent():
    # A D in side view, a rounded triangular cross-section along each longitude.
    ctrl=[((0,0),(.004,.038),(.04,.044),(.135,.070)),
          ((.135,.070),(.32,.115),(.657,.229),(.805,.255)),
          ((.805,.255),(.911,.27),(.968,.233),(.985,.157)),
          ((.985,.157),(.997,.092),(1.,.049),(1.,0.))]
    q=np.linspace(0,1,21)[:-1,None]
    ar=np.vstack([((1-q)**3*a+3*(1-q)**2*q*b+3*(1-q)*q*q*d+q**3*e) for a,b,d,e in map(np.array,ctrl)]+[A([[1.,0.]])])
    ar=np.vstack((ar,ar[-2::-1]*[1,-1]))
    u=np.linspace(-pi/2+.001,pi/2-.001,217)[None,:]
    U=np.sin(u);R=np.cos(u)**.963
    r=ar[:,0:1];z=ar[:,1:2]
    base=.038+.102*U**2+.009*np.sin(U*9.)+.0046*np.cos(U*19)+.0041*np.sin(U*33)+.0017*np.cos(U*58)
    ht=.827*R*(1+.016*np.sin(U*7.+.44))*(1+.005*np.sin(27*U+8*r))
    w=R**.8*(1+.032*np.cos(U*16-r*5)+.014*np.cos(31*U+17*r)+.016*np.sin(U*70-r*7)*np.sin(21*r+U)+.008*np.sin(U*144-23*r)+.007*np.sin(U*111+7*np.sin(U*9.)-r*13))
    p=xyz(.779*U+.015*R*(r-.5)*np.sin(u*3.),-base-r*ht,
          1.027*z*w+.021*R*np.sin(U*4.3+r*2.7)+.011*np.sin(10*U)*R+.0041*R*np.sin(54*U+6*r))
    g=graph(p,xyz((U+1)*.5,r))
    g[0,:,3:6]=g[-1,:,3:6]=unit(g[0,:,3:6]+g[-1,:,3:6])
    return geometry(g)

def tubes(paths,radii,sides=8):
    # Radius profile, fine end taper and a transported frame on each centreline.
    paths=np.asarray(paths);r=np.broadcast_to(radii,paths.shape[:2])
    d=unit(np.gradient(paths,axis=1))
    ref=np.eye(3)[np.argmin(np.max(np.abs(d),axis=1),axis=1)][:,None,:]
    u=unit(np.cross(ref,d)); v=np.cross(d,u)
    a=np.linspace(0,tau,sides+1)[None,None,:,None]
    n=u[:,:,None,:]*np.cos(a)+v[:,:,None,:]*np.sin(a)
    k,j=paths.shape[:2]
    id0=np.arange(k,dtype='u4')[:,None,None]*((sides+1)*j)
    idx=triangles(j,sides+1)[None]+id0
    points=paths[:,:,None,:]+r[:,:,None,None]*n
    st=xyz(np.linspace(0,1,j)[None,:,None]+np.zeros((k,1,1)),a[:,:,:,0]/tau)
    return np.concatenate((points,n,st),-1).astype('f').reshape(-1,8),idx.ravel()
def pulp_threads():
    # Tendrils on the convex outer wall and just under the torn central seam.
    rng=np.random.default_rng(8826);r=rng.random
    u=np.linspace(0,1,61)[None,:]
    paths=[];rs=[]
    for i in range(32):
        mid=i<9
        length=.28+r()*.73
        a=((1.-length)*r()+u*length-.5)*2.
        a*=.989
        R=(1.-a*a)**.4815
        off=.038+.102*a*a+.009*np.sin(a*9)+.0046*np.cos(a*19)+.0041*np.sin(a*33)+.0017*np.cos(a*58)
        h=.827*R*(1+.016*np.sin(a*7.+.44))
        k=r()-.5;d0=(1 if i%2 else -1)
        if mid:
            y=-off+.003+.0064*np.sin(8*a+4*i)
            z=d0*(.005+.012*r())*R
        else:
            angle=k*.32+.022*np.sin(u*11+i*2.4)+.036*np.sin(i*3+u*5)
            y=-off-h*(.991-.94*angle*angle+.013*np.sin(i*21+u*4.))
            z=angle*R
        z+=R*(.021*np.sin(4.3*a+(0 if mid else 2.7))+.008*np.sin(10*a))
        w=sm(.69,1,u) if i%3==0 else .0
        y+=w*(.025+r()*.052)+.0041*np.sin(60*u+2.9*i)
        z+=d0*w*(.023+r()*.055)+.003*np.cos(43*u+7.7*i)
        paths.append(xyz(.779*a,y,z)[0]);rs.append(((.00081+.00236*r())*(1.-.61*u)*sm(0,.026,u)*(1.-sm(.84,1,u))*(1+.21*np.sin(53*u+i)))[0])
    return tubes(paths,rs,6)
def rosette():
    gs=[];u,v=lattice(32,12)
    for i in range(7):
        a=i*tau/7+.164*s(i*5)
        b=.12+.08*(.5+.5*c(4*i))
        leaf=xyz(u*b,.753+.065*u**2+.019*np.sin(u*pi)-.012*abs(v-.5),np.sin(u*pi)**.66*.116*(v-.5))
        gs.append(geometry(graph(leaf@Y(a).T,xyz(u,v))))
    a=tau*v
    stem=xyz((.045-.018*u)*np.cos(a)-.037*u,.73+.17*u,(.045-.018*u)*np.sin(a)+.031*u)
    gs.append(geometry(graph(stem,xyz(u,v))))
    return combine(gs)
def leaf():
    u,v=lattice(126,46)
    h=2.*v-1.
    d=np.maximum(.00001,np.sin(u*pi))**.81
    b=.204*h*d*(1.+.041*np.sin(u*19.+v*4.))
    p=xyz(-.022-u*.864-.075*b,.853+.26*u+.082*np.sin(5.5*u)+.05*d+.52*b-.048*abs(h)*d+.016*np.sin(14*u+h)*h,.02+.12*np.sin(3.21*u)+b*(.86-.4*u)+.021*np.sin(h*3+u*6))
    return geometry(graph(p,xyz(u,v)))
def unwind(pull,loose,time):
    # The tessellated, thick spiral follows the uncut sphere, including the caps.
    # A serrated shared cut line keeps neighbouring turns flush until they part.
    n=3.38; u,v=lattice(1056,28)
    k=u*(n+1)
    a=tau*k
    v=mix(np.maximum(.0,1.-k),np.minimum(1.,n+1.-k),v)
    q=k+v-1
    lat=sat((q+.008*np.sin(17*a+2*q)+.004*np.sin(37*a+14*q)+.009*np.sin(5*a+4*q)+.015*np.sin(3*a-1))/n)
    lat=.0001+.9998*lat
    p=pi*lat
    r=sm(0,1.12,pull-k)
    f=loose
    h=(2.18-k)*(.51+.082*np.sin(time*5+k*1.6))*r
    rad=r*(.26+.18*np.sin(k*2.14+time*3.1)+f*.69)+f**2*5.7
    # Additional centrifugal travel clears both edges before retirement, including the back turn.
    rad+=13.7*max(0.,time-4.62)**2
    # Loosen only the upper loop on the far side of the lens. With a fixed
    # rolling radius its white inner face can graze the camera at frame 275.
    clearance=.956*sm(4.09,4.52,time)*(1.-sm(4.65,4.96,time))
    rad+=clearance*np.exp(-((k-.743)/.254)**4)
    tw=.34*r+.074*r*np.sin(time*6+k*2)+f*k*.9
    b=a+tw
    radial=xyz(np.cos(b),0,np.sin(b))
    pos=body(p,b)+(rad+.093*r*np.sin(pi*v))[...,None]*radial
    pos[:,:,1]+=h+.21*r*(v-.5)+f*(2.45-k)*1.57
    base=pos-.060*unit(body(p,b))
    # Keep thickness around the poles as the coil becomes a ribbon.
    base-=.013*r[...,None]*radial
    uv=xyz(k,lat)
    return (geometry(graph(pos,uv)),combine([geometry(graph(base,uv)),geometry(graph(np.stack((base[0],pos[0])),uv[:2])),geometry(graph(np.stack((pos[-1],base[-1])),uv[-2:]))]))

def pulling(pull,loose,t):
    # The loose underside at the peel front remains connected to the flesh
    # for a fraction of a turn. Tendrils lengthen, taper, then recoil.
    j=np.arange(166)[:,None]
    u=np.linspace(0,1,18)[None,:]
    lane=(j*.61803398875%1.)
    rate=.42+.55*(.5+.5*np.cos(5.43*j))
    k=.57+(j+.286*np.sin(j*61.51))*(3.52/166)
    v=.16+.72*lane
    lat=pi*np.clip((k+v-1.)/3.38,.066,.949)
    a=tau*k
    q=sm(0.,1.12,pull-k)
    b=a+.34*q+.074*q*np.sin(t*6+k*2)+loose*k*.9
    h=(2.18-k)*(.51+.082*np.sin(t*5+k*1.6))*q
    rad=q*(.26+.18*np.sin(k*2.14+t*3.1)+loose*.69)+loose**2*5.7
    cap=body(lat,b,.932)+(rad+.093*q*np.sin(pi*v))[...,None]*xyz(np.cos(b),0,np.sin(b))
    cap[:,:,1]+=h+.21*q*(v-.5)+loose*(2.45-k)*1.57
    foot=body(lat,a,.79+.075*np.sin(a*10.)**2)
    span=norm(cap-foot)[...,0]
    travel=sm(.13+.28*rate,.36+.42*rate,span)
    fade=sm(.063,.19,span)*(1.-sm(.63,.995,travel))*(1.-sm(.095,.259,loose))
    f=(u*(1.-.91*travel*travel))
    bend=(.021*np.sin(u*6.+t*7.+j)+.009*np.sin(29.*u-4*j))*np.sin(pi*u)
    p=foot+(cap-foot)*f[...,None]+bend[...,None]*xyz(np.sin(a),np.cos(j*2.23),np.cos(a))
    rad=(.0016+.00505*rate**3)*(.72+.29*np.sin(j*7.42+u*5)+.095*np.cos(32*u+j))*fade*(1.-.51*np.sin(pi*u))
    return tubes(p,np.maximum(.000001,rad),6)
