"""Inside an amber lens: solid refracting slivers, two circulating particle
streams, the flight over the rind, and the same inclined orbit as the ending."""
from acts import *

def prism(version=0):
    # Intersect perturbed crystal planes. Each chunk has its own breaks, twin
    # peaks, chipped corners and shallow secondary bevels instead of a prism mesh.
    from itertools import combinations
    rng=np.random.default_rng(814+version*8)
    n=21
    z=np.arange(n)+.5
    y=2.*z/n-1.
    d=np.sqrt(1.-y*y)
    a=2.39996323*z+.35*version
    plane=unit(xyz(d*np.cos(a),y,d*np.sin(a))+.113*rng.normal(size=(n,3)))
    radius=rng.uniform(.51,.91,n)
    triples=np.array(list(combinations(range(n),3)))
    points=np.linalg.solve(plane[triples],radius[triples,None])[...,0]
    points=points[np.all(points@plane.T<=radius[None,:]+1.e-6,axis=1)]
    verts=[];idx=[]
    dims=V(.74+.12*rng.random(),1.19,.47+.17*rng.random())
    def tri(A0,A1,A2,u0,u1,u2,colour):
        normal=unit(np.cross(A1-A0,A2-A0))
        off=len(verts)
        for point,d0 in zip((A0,A1,A2),(u0,u1,u2)):verts.append([*point,*normal,d0,colour])
        idx.extend((off,off+1,off+2))
    for j in range(len(plane)):
        p=points[np.abs(points@plane[j]-radius[j])<1.e-5]
        if len(p)<3:continue
        origin=p.mean(axis=0)
        right=unit(p[0]-origin)
        up=np.cross(plane[j],right)
        angle=np.arctan2((p-origin)@up,(p-origin)@right)
        p=p[np.argsort(angle)]*dims
        middle=p.mean(axis=0)
        rim=middle+(p-middle)*.925+plane[j]*.012
        centre=middle+plane[j]*.022
        seed=rng.random()
        for i in range(len(p)):
            k=(i+1)%len(p)
            tri(centre,rim[i],rim[k],1.,.04,.04,seed)
            tri(p[i],p[k],rim[i],.001,.001,.04,seed)
            tri(rim[i],p[k],rim[k],.04,.001,.04,seed)
    return np.array(verts,'f'),np.array(idx,'u4')

def stream(t,ep,move,n,seed,large=False):
    a,b,w,q,j,v,z,m,k,l,h,u,f,g=rngData(n,seed)
    track=16.95*a
    distance=track+2.35-move
    lane=np.where(f<.48,0.,pi)
    theta=lane+.33+.29*track+.19*t+(.61*q-.3)+2.21*(b-.5)**3
    if not large:theta+=1.46*np.sin(35.*j)*(w*w+.305)
    r=.464+1.231*v+.88*m**4
    x=r*np.cos(theta)+.111*np.sin(t+track)
    y=.78*r*np.sin(theta)+.15*np.cos(.921*t+track)
    if large:
        x+=np.sin(13.*k)*.21
        y+=np.cos(8.*u)*.17
    x+=.039*distance
    y+=.041*distance
    a=sm(11.98,12.53,t)*(1.-sm(15.27,16.78,t))*sm(.27,.674,distance)
    p=ep+xyz(x,y,-distance)
    return p,a,(z,m,k,l,h,u,f,g)
def flight(g,t,ep):
    travel=traj(t,(11.94,.0),(12.36,1.92),(13.14,4.36),(14.26,7.13),(15.26,11.38),(16.82,21.5))
    p,en,(z,m,k,l,h,u,f,b)=stream(t,ep,travel,137,1235,True)
    items=[[] for x in range(5)]
    for i,pos in enumerate(p):
        if en[i]<.001:continue
        axis=Y(t*(.4+1.7*k[i])+tau*h[i])@Z(f[i]*5.85+t*(.49+m[i]*.32))@X(l[i]*5.34-t*.32)
        scale=(.016+.127*z[i]**4+.052*h[i])*en[i]
        items[i%5].append(one(pos,axis@np.diag([.97+.39*l[i],.67+.88*b[i],.74+.28*z[i]])*scale,u[i],k[i],h[i],en[i]))
    for i,block in enumerate(items):
        if block:g.add('crystal'+str(i),lambda:prism(i),7,np.vstack(block),water=True)
    p,en,(z,m,k,l,h,u,f,b)=stream(t,ep,travel,2730,4423)
    r=(.000915+.0052*z+.007*h**4+.012*f**32)*en
    glow=(.195+2.42*m+6.01*u**9)*(.94+.3*np.sin(9.*t+38*f))
    drops(g,[many(p,r,k,.86*l,glow)],11,'dust')

def night(g,t):
    # Receding centre describes a continuous grazing pass. Fixed tangent height
    # while the moving equator and the rolling camera carry us over the dew.
    ts=t-24.
    ep=V(0.,-.013,7.23)
    orient=sm(17.37,19.92,t)
    cam=traj(t,(11.94,0.),(12.49,-.13),(13.66,.08),(14.57,.23),(15.3,.018),(16.33,-.184),(17.36,-.078),(18.93,.017),(20.,.0))
    M=Z(mix(-.067,.32-.09*ts,orient))@X(mix(-1.38,.407-.102*ts,orient))@Y(.22+.39*ts+1.24*(1.-sm(15.2,17.92,t)))
    dist=traj(t,(11.9,5.),(14.55,3.8),(15.34,1.53),(16.21,1.124),(16.84,1.16),(17.56,1.54),(18.25,2.951),(19.17,6.12),(20.,7.23))
    horizon=traj(t,(14.41,-1.92),(15.31,-.67),(16.07,-.123),(16.87,.054),(17.51,.323),(18.28,.721),(19.22,.47),(20.,.391))
    angle=np.arcsin(.996/dist)-np.arctan(.336*horizon)
    pos=ep+V(.041*s(t*2.7),-dist*s(angle),-dist*c(angle))
    pos=mix(pos,V(0.,.014,0.),sm(18.14,20.,t))
    sky=traj(t,(11.94,0.),(12.78,1.339),(14.28,1.78),(15.56,1.338),(17.73,.11),(19.32,.366),(20.,.58))
    sun=traj(t,(11.94,.13,.14),(12.65,.057,.06),(14.,-.225,.023),(15.,-.362,-.21),
        (16.15,-.186,-.014),(17.17,.142,.135),(18.03,.026,.26),(19.38,-.146,.494),(20.,-.17,.513))
    strength=traj(t,(11.94,1.43),(12.98,1.22),(14.26,.83),(15.81,1.25),(16.55,2.56),(17.67,1.),(19.,.623),(20.,.46))
    near=sm(14.3,15.83,t)*(1.-sm(17.31,18.96,t))
    look=mix(ep+V(0,0,-1.),ZERO,sm(15.,20.,t))
    light=mix(V(-.62,.73,.47),V(-.23,.292,-.82),near)
    focus=traj(t,(11.9,2.2),(12.57,3.24),(14.28,2.87),(15.19,1.67),(16.09,.427),(16.96,.437),(17.37,.64),(18.32,2.56),(19.2,5.51),(20.,6.85))
    g.begin(t,eye=ep,look=look,roll=cam,focus=focus,iris=.0038+near*.0019+.0023*(1.-sm(14.,16.,t)),farblur=.0087,
            light=light,universe=1.,sun=sun,strength=strength,skyShift=sky,mist=.26*sm(17.61,19.91,t),expo=.90+.08*(1.-sm(11.94,13.,t)),
            shadeCenter=pos,field=3.45-2.27*near,burst=.30*(1.-sm(11.94,12.49,t))+.212*near)
    items=[]
    if t<16.78:flight(g,t,ep)
    if t>14.43:
        fruit(g,pos,M)
        items.append(dew(M,pos,1560,.07,501))
        if t<18.42:
            micro=dew(M,pos,5420,.018,218)
            for col in (4,8,12):micro[:,col:col+3]*=.36*max(.0001,1.-sm(17.,18.42,t))
            micro[:,:3]=pos+(micro[:,:3]-pos)*.99824
            items.append(micro)
    if t>18.04:
        s0=drift(ts)
        s0[:,[4,9,14]]*=max(.0001,sm(18.04,19.86,t))
        items.append(s0)
    drops(g,items)
    if t>17.72:rings(g,ts,pos)
