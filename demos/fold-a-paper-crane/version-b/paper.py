import math
import numpy as np


def unit(v):
    v = np.asarray(v, dtype=float)
    return v / (np.linalg.norm(v) + 1e-20)


def ease(t, a, b):
    x = np.clip((t-a)/(b-a), 0, 1)
    return x*x*(3-2*x)


def rx(p, a):
    x,y,z = np.asarray(p).T
    c,s = np.cos(a), np.sin(a)
    return np.stack((x,y*c-z*s,y*s+z*c), axis=-1)


def rz(p, a):
    x,y,z = np.asarray(p).T
    c,s = np.cos(a), np.sin(a)
    return np.stack((x*c-y*s,x*s+y*c,z), axis=-1)


def hinge(p, origin, axis, angle):
    d = p - origin
    n = unit(axis)
    c = np.cos(angle)[...,None]
    s = np.sin(angle)[...,None]
    return origin+d*c+np.cross(n,d)*s+(d@n)[...,None]*n*(1-c)


def spline(t, keys):
    ts = np.array([k[0] for k in keys])
    ps = np.array([k[1:] for k in keys],dtype=float)
    i = max(0,min(len(ts)-2,np.searchsorted(ts,t,side='right')-1))
    u = np.clip((t-ts[i])/(ts[i+1]-ts[i]),0,1)
    def tangent(j):
        if j in (0,len(ts)-1):
            return np.zeros(ps.shape[1])
        return (ps[j+1]-ps[j-1])/(ts[j+1]-ts[j-1])
    dt=ts[i+1]-ts[i]
    return ((2*u**3-3*u*u+1)*ps[i]+(u**3-2*u*u+u)*dt*tangent(i)
            +(-2*u**3+3*u*u)*ps[i+1]+(u**3-u*u)*dt*tangent(i+1))


ROUTE=[(10,0,0,0),(10.7,.29,.22,.58),(11.7,1.04,.93,1.38),
       (13,1.82,2.96,2.12),(14.4,2.25,5.5,2.65),(15.7,2.93,8.1,2.98),
       (17,4.65,11.9,3.35),(18.4,8.8,16.4,4.2),(20.2,18.7,23.8,5.55)]


def flight(t):
    dt=max(t-10,0)
    phase=2*np.pi*(1.64*dt-.026*dt*dt)+.13*np.sin(1.8*dt)
    path=spline(t,ROUTE)
    if dt>0:
        path[2]+=.23*(1-np.exp(-3.8*dt))+.083*(np.sin(phase-.8)+.717)*ease(t,10,10.6)
    return path,phase


class Paper:
    # The square has eight radial sectors. Two opposing corners become the
    # wings; the doubled sectors between them become the split legs.
    def __init__(self):
        self.q=math.sqrt(2)-1
        self.k=1-self.q
        self.dirs=np.array([[0,-1,0],[1,0,0],[0,1,0],[-1,0,0]],float)
        self.mid=np.array([unit(self.dirs[i]+self.dirs[(i+1)%4]) for i in range(4)])
        self.parts=[]
        self.uv=[]
        self.original=[]
        self.boundary=[]
        q=self.q
        for i in range(4):
            for j in [(i-1)%4,i]:
                # O,C,M -> H on OC, K on OM at the petal hinge.
                ori=np.array([[0,0,0],2*self.dirs[i],math.sqrt(2)*self.mid[j]])
                h=(1-q)/2
                locations=np.array([[1,0,0],[0,1,0],[0,0,1],[1-h,h,0],[q,0,1-q]])
                for region,ids in enumerate([(0,3,4),(3,1,4),(1,2,4)]):
                    ctrl=locations[list(ids)]
                    init=ctrl@ori
                    if np.cross(init[1]-init[0],init[2]-init[0])[2]<0:
                        ctrl=ctrl[[0,2,1]]
                        ids=(ids[0],ids[2],ids[1])
                    n=12
                    grid={(a,b):np.array([1-(a+b)/n,a/n,b/n]) for a in range(n+1) for b in range(n+1-a)}
                    tri=[]
                    for a in range(n):
                        for b in range(n-a):
                            tri.extend((grid[a,b],grid[a+1,b],grid[a,b+1]))
                            if a+b<=n-2:
                                tri.extend((grid[a+1,b],grid[a+1,b+1],grid[a,b+1]))
                    tri=np.array(tri)
                    bary=tri@ctrl
                    flat=bary@ori
                    start=len(self.original)
                    if region==2:
                        for a in range(0,len(tri),3):
                            for w,v in ((0,1),(1,2),(2,0)):
                                if max(abs(bary[a+w,0]),abs(bary[a+v,0]))<1e-8:
                                    self.boundary.append((start+a+w,start+a+v))
                    self.parts.append((i,j,region,np.array(ids),tri))
                    self.original.extend(flat)
                    self.uv.extend(flat[:,:2])
        self.original=np.array(self.original)
        xy=self.original[:,:2]
        self.uv=np.column_stack((.5+(xy[:,0]+xy[:,1])/4,.5+(xy[:,1]-xy[:,0])/4))
        self.boundary=np.array(self.boundary)

    def points(self,t):
        pi=np.pi
        p=self.original.copy()
        if t<2.93:
            for a,b,d in [(.40,1.22,0),(1.24,2.04,pi/2),(2.05,2.91,pi/4)]:
                u=ease(t,a,(a+b)*.5)*(1-ease(t,(a+b)*.5+.055,b))
                n=np.array([np.cos(d),np.sin(d),0])
                dist=p@np.array([-n[1],n[0],0])
                if u>0:
                    p=hinge(p, np.zeros(3), n, (pi-.04)*u*(dist>1e-6))
        else:
            a=pi*.5*ease(t,2.93,3.77)
            squeeze=ease(t,3.73,4.20)
            lay=ease(t,3.19,4.28)
            beta=math.atan2(np.sin(a),np.cos(a)/math.sqrt(2))-math.acos(np.clip(1/math.sqrt(1+np.sin(a)**2),-1,1))
            tip=2*(self.dirs*np.cos(a)+[0,0,-np.sin(a)])
            azi=np.arctan2(self.mid[:,1],self.mid[:,0])
            goal=np.array([0,0,pi,-pi])
            phi=azi+(goal-azi)*squeeze
            mids=math.sqrt(2)*np.array([np.cos(beta)*np.cos(phi),np.cos(beta)*np.sin(phi),np.repeat(-np.sin(beta),4)]).T
            q,k=self.q,self.k
            flying,phase=flight(t)
            dt=max(0,t-10)
            chunks=[]
            for i,j,region,ids,tri in self.parts:
                side=1 if j in (0,1) else -1
                face=1 if j in (0,3) else -1
                wing=i%2==0
                h=(1-q)/2
                if t<4.28:
                    nodes=np.array([[0,0,0],tip[i],mids[j],tip[i]*h,mids[j]*(1-q)])
                    nodes=rx(nodes,-pi*.5*lay)+[0,lay,0]
                else:
                    angle=pi*(ease(t,4.28,5.12) if face==1 else ease(t,5.52,6.36))
                    c,s=np.cos(angle/2),np.sin(angle/2)
                    l=1+q
                    x=2*k*l*l*c*c/(l*l*c*c+k*k)
                    r=2*k*k*l*c/(l*l*c*c+k*k)
                    C=np.array([0,q-l*np.cos(angle),face*l*np.sin(angle)]) if wing else np.array([0,-1,0])
                    M=np.array([side*x,q-r*c,face*r*s])
                    nodes=np.array([[0,1,0],C,M,[0,q,0],[side*k,q,0]],float)
                # Small layer spacing stays attached at shared O, K and M.
                volume=ease(t,8.68,9.62)
                spread=np.array([0,(face*.028 if wing else side*.001),face*.012,
                                 (face*.017 if wing else 0),face*.014])
                spread+=volume*np.array([0,face*.10 if wing else 0,face*.112,face*.125 if wing else 0,face*.09])
                nodes[:,2]+=spread*ease(t,3.75,4.28)
                v=tri@nodes[ids]
                if t>=6.36 and not wing:
                    # Tuck the two loose edges into the leg. Let the tuck die
                    # out where the edge disappears into the layered pocket.
                    axis=unit([side*np.sin(pi/16),np.cos(pi/16),0])
                    w=side*v[:,0]-(v[:,1]+1)*np.tan(pi/16)
                    ang=face*side*2.88*ease(t,6.36,6.98)*(w<0)*(1-ease(v[:,1],-.45,q))
                    v=hinge(v,np.array([0,-1,0]),axis,ang)
                    # Inside reverses travel out of the plane then settle
                    # inside the two separating layers at the end of the turn.
                    neck=i==1
                    a0=-side*(.30 if neck else .54)
                    axis=[np.cos(a0),np.sin(a0),0]
                    origin=np.array([0,.24 if neck else .19,0])
                    moving=v[:,1]<origin[1]+v[:,0]*np.tan(a0)
                    turn=ease(t,6.95,7.81) if neck else ease(t,7.68,8.46)
                    v=hinge(v,origin,axis,(-1 if neck else 1)*pi*turn*moving)
                    if neck and t>=8.38:
                        finaltip=hinge(np.array([[0,-1,0]]),origin,axis,np.array([pi]))[0]
                        joint=origin+.716*(finaltip-origin)
                        aa=.19
                        outside=v[:,1]>joint[1]+(v[:,0]-joint[0])*np.tan(aa)
                        v=hinge(v,joint,[np.cos(aa),np.sin(aa),0],pi*ease(t,8.39,8.95)*outside*moving)
                if t>=8.78 and wing and region!=0:
                    deploy=ease(t,8.78+(face<0)*.09,9.64+(face<0)*.07)
                    frac=np.clip((v[:,1]-q)/(1+q),0,1)
                    lag=.47*frac**1.8
                    beat=phase-lag
                    drive=ease(t,10,10.36)
                    dihedral=(.38+.075*(1-frac))*deploy
                    dihedral+=drive*(.57*np.cos(beat+.95)+.095*np.sin(2*beat+.8)-.17)
                    theta=face*(pi/2*deploy-dihedral)
                    v=rx(v-[0,q,face*(.015+.09*volume)],theta)+[0,q,face*(.015+.09*volume)]
                    v[:,0]-=frac**2*(.10+.09*np.sin(beat)*drive)*deploy
                chunks.append(v)
            p=np.concatenate(chunks)
            # Turn the packet over to work its verso, then stand it on its keel.
            turn=pi*ease(t,5.10,5.58)
            stand=(pi/2)*ease(t,6.43,8.88)
            p=rx(p,turn-stand)
        return p

    def mesh(self,t):
        p=self.points(t)
        if t<10:
            p[:,2]-=p[:,2].min()
        path,phase=flight(t)
        yaw=np.deg2rad(-14+14*ease(t,2.85,5)+9*ease(t,6.1,9.6))
        if t>=10:
            yaw+=np.deg2rad(51*ease(t,10,12.3)+17*ease(t,11.7,14)-25*ease(t,15.5,18.6))
            # Use the resting keel as body origin, not a moving wingtip.
            if not hasattr(self,'rest_floor'):
                self.rest_floor=self.points(9.99)[:,2].min()
            p[:,2]-=self.rest_floor
            p=rx(p,.10*np.sin(1.30*(t-10))*ease(t,10,11))
            p=hinge(p,[0,0,.3],[0,1,0],np.array(-.15*np.exp(-((t-10.8)/.65)**2)-.033*np.sin(phase)*ease(t,10,10.5)))
        p=rz(p,yaw)+path+[0,0,.006]
        n=np.cross(p[1::3]-p[::3],p[2::3]-p[::3])
        n/=np.maximum(1e-12,np.linalg.norm(n,axis=1)[:,None])
        n=np.repeat(n,3,axis=0)
        # Only the physical sheet perimeter gets a cut edge, never the internal
        # tessellation or crease lines.
        a,b=self.boundary.T
        e=.0032
        top,bot=p+n*e*.5,p-n*e*.5
        rim=np.stack([top[a],bot[a],bot[b],top[a],bot[b],top[b]],axis=1).reshape(-1,3)
        rn=np.cross(rim[1::3]-rim[::3],rim[2::3]-rim[::3])
        rn/=np.maximum(1e-12,np.linalg.norm(rn,axis=1)[:,None])
        def pack(pos,norm,uv,material):
            return np.column_stack((pos,norm,uv,np.full(len(pos),material),np.ones(len(pos))))
        return np.vstack((pack(p,n,self.uv,1),pack(rim,np.repeat(rn,3,axis=0),np.zeros((len(rim),2)),2))).astype('f4')
