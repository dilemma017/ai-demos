"""The return and the catapult share a signed clock centred on frame zero."""
from studio import one,many
from botany import *

def tile():
    v=np.zeros((4,8),'f')
    v[:,:2]=[[-1,-1],[1,-1],[1,1],[-1,1]]
    return v,np.array([0,1,2,2,3,0])
def drops(g,parts,kind=8,name='dew'):
    if parts:g.add(name,tile,kind,np.vstack(parts),water=True)
def wedge(g,models,threads=True):
    g.add('crescent',crescent,2,models)
    if threads:g.add('wisp',pulp_threads,3,models)
def garnish(g,pos,M):
    g.add('stem',rosette,4,one(pos,M))
    g.add('leaf',leaf,5,one(pos,M))
def fruit(g,pos,M):
    g.add('peel',planet,0,one(pos,M))
    garnish(g,pos,M)
def pith(g,start,end,t,slack=0.,scale=1.,wiggle=0.,name='tether'):
    d=end-start;length=norm(d)[0];axis=d/max(1e-6,length)
    normal=unit(np.cross(axis,V(.08,.98,.12)))
    up=unit(np.cross(normal,axis))
    u=np.linspace(0,1,128)[None,:,None]
    i=np.arange(12)[:,None,None]
    env=np.sin(pi*u)
    bend=slack*env*(up*(.78+np.cos(u*6.+t*4)*.26)+normal*.64*np.sin(6*u+t*4.))
    bend+=env*(.01*np.sin(19*u+4*t)+.005*np.sin(65*u))*up*scale
    bend+=env*wiggle*(np.sin(2*pi*u)*up+np.sin(3*pi*u)*normal*.51)
    a=i*2.39+u*5.7+np.sin(i+u*13)*.38
    root=.0131*scale*(1+.19*np.sin(u*48+i)+.061*np.sin(110*u)+.213*np.sin(31.*u+.34)+.156*np.cos(79.*u+i*.51))*(1.+.83*(1.-env)**4)
    tuft=sm(7.,11.,i)*(env**4)*scale*(.016+.038*np.sin(i*7.+u*8)**2)
    offset=(np.cos(a)*normal+np.sin(a)*up)*(root+tuft)
    w=.00985*scale*(1.+.22*np.sin(u*48+i*6)+.112*np.sin(u*122+i))*(1.-.84*sm(4,10,i))
    w*=1.+1.81*(1.-env)**9
    offset[0]=0.;w[0]*=1.38
    path=start+u*d+bend+offset
    g.add(name,lambda:tubes(path,w[:,:,0],8),3,one(seed=.6),dynamic=True)
    return path[0]
@lru_cache(None)
def rngData(n,seed=8):
    return np.random.default_rng(seed).random((14,n))
def spray(origin,n,dt,rng,spread=1.,scale=1.,kick=.0):
    a,b,w,q,j,v,z,m,k,l,*_=rngData(n,rng)
    delta=np.maximum(0.,dt-w*.14)
    d=a*tau
    r=(.18+.8*q)*spread+delta*(.83+2.8*m)*spread/(1.+.55*delta)
    p=origin+xyz(r*np.cos(d),r*np.sin(d)*(.69+.37*j)-.44*delta**2,r*(2*b-1)*1.1+kick*delta)
    radii=(.003+.037*v**7+.031*l**33)*scale*sm(0,.074,delta)*(1.-sm(.78,1.67,delta))
    return many(p,np.maximum(radii,1e-6),q,.28*k)
def dew(M,pos,n,scatter,seed):
    a,b,f,w,speed,v,z,j,q,h,*_=rngData(n,seed)
    radii=.0012+.006*f+.023*v**12+.019*j**33
    d=np.maximum(scatter-.07-.45*q,0)
    radial=1.+(.172+.193*h)*radii+speed*(1.9*d+.63*d**2)
    p=body(np.arccos(2*b-1),a*tau,radial)@M.T+pos
    p[:,1]-=.68*d*d
    out=many(p,np.maximum(.00001,radii*(1.-sm(.52,1.62,d))),z,.011,0.,1.-sm(.0,.11,d))
    n=unit(p-pos)
    dx=unit(np.cross(n,V(.009,1.,.026)))
    dy=np.cross(n,dx)
    a0=.039*np.sin(71*q)+.045*(h-.52)
    phase=1.-sm(.0,.19,d)
    r=out[:,4].copy()
    out[:,4:7]=dx*(r*(1.06+a0))[:,None]
    out[:,8:11]=dy*(r*(.974-a0))[:,None]
    out[:,12:15]=n*(r*(1.-(.25+.16*j)*phase))[:,None]
    return out
def drift(t,n=720):
    a,b,f,j,w,q,m,v,*_=rngData(n,60)
    p=xyz((a-.5)*13+.24*np.sin(4*f+.32*t),(b-.5)*8-.23*np.sin(8*j+.44*t),-5.3+f*9.18)
    return many(p,.002+.017*j**2+.081*v**30,q,.11*w)

@lru_cache(None)
def surface_beads():
    # Fixed-point attachment to the exact sampled vesicle envelope. The beads
    # remain in fruit space through the catch, roll and spring back.
    v,_=crescent()
    a=v.reshape(-1,217,8)
    rng=np.random.default_rng(8151)
    n=460
    i=rng.integers(10,len(a)-10,n)
    j=np.rint(np.arcsin(rng.uniform(-.951,.951,n))*216/pi+108).astype(int)
    q=a[i,j]
    p=q[:,:3]
    normal=q[:,3:6].copy()
    normal*=np.sign(np.sum(normal*(p-V(0.,-.45,0.)),axis=1))[:,None]
    basis=unit(np.cross(normal,V(.987,.085,.023)))
    other=unit(np.cross(normal,basis))
    w,h,b=rng.uniform(size=(3,n))
    r=(.00086+.00155*b+.0055*h**6+.0047*w**22)*sm(.04,.21,q[:,7])
    r=np.maximum(.00042,r)
    return p+(.154*r)[:,None]*normal,basis*r[:,None],other*(r*(.78+.36*w))[:,None],normal*(r*(.52+.22*b))[:,None],h

def skin_dew(p,R):
    q,X0,Y0,Z0,rnd=surface_beads()
    a=many(p+q@R.T,.0,rnd,.238,0.,1.)
    a[:,4:7]=X0@R.T
    a[:,8:11]=Y0@R.T
    a[:,12:15]=Z0@R.T
    return a

@lru_cache(None)
def root_fibres():
    # Strands actually begin in the torn wound, then fan out on the peel.
    rng=np.random.default_rng(707)
    m=26
    a,b,w,q,j,v,z=rng.random((7,m,1))
    u=np.linspace(0,1,39)[None,:]
    turn=a*tau
    length=.043+.079*q**1.72
    radial=length*u+.006*(v-.5)*np.sin(pi*u)
    r=radial+.0022*np.sin(21*u+21*j)
    lat=1.765+r*np.cos(turn)+.0065*(v-.5)*np.sin(10.*u+3.*z)
    az=1.091+r*np.sin(turn)+.0032*(b-.5)*np.sin(3*u+14*v)
    th=.998+(.006+.009*w)*np.sin(pi*u)+.0038*np.sin(13*u+5*w)*np.sin(pi*u)
    p=body(lat,az,th)
    width=(.00107+.0059*v**3)*(.98-.941*u)*(1.+.23*np.sin(49*u+4*z))
    return tubes(p,width,6)

def return_flight(t,centre):
    # The leading edge glances off the side of the fruit before the wedge
    # rolls around the back. The normal of the cut follows its path.
    radius=traj(t,(1.27,3.239),(1.432,2.64),(1.575,1.825),(1.724,1.29),
                (1.786,1.232),(1.92,1.303),(2.12,1.414),(2.207,1.436))
    az=traj(t,(1.26,.729),(1.48,.714),(1.62,.769),(1.701,.812),(1.785,.958),
             (1.872,1.491),(1.99,2.487),(2.108,3.019),(2.201,3.22))
    lift=traj(t,(1.285,-.13),(1.56,.026),(1.79,.084),(1.926,.021),(2.214,-.017))
    roll=traj(t,(1.28,-.17),(1.57,.289),(1.787,.667),(2.04,1.02),(2.213,1.184))
    bank=traj(t,(1.353,-.417),(1.599,-.216),(1.764,-.054),(2.19,.176))
    R=Y(az)@Z(roll)@X(bank)
    pos=centre+V(radius*s(az),lift,radius*c(az))
    return pos-R@V(0.,-.421,0.),R

def moonPos(t,centre):
    # The captured satellite accelerates out of its inclined orbit towards the camera.
    angle=1.38-.98*(t+3.46)
    orbit=V(2.34*c(angle),.77*s(angle),-2.37*s(angle))
    orbit=Z(-.35)@orbit
    on=sm(-2.2,-.63,t)
    pos=traj(t,(-2.2,1.77,-.74,.35),(-1.35,1.56,-.52,.63),(-.64,1.29,-.225,.845),
      (-.18,1.027,-.085,.99),(.0,.847,-.009,1.62),(.315,.611,-.028,3.175),(.38,.548,-.019,3.188),
      (.598,.788,.023,2.449),(.797,.803,.013,2.581),(1.05,.902,-.03,2.34),(1.29,.955,-.075,2.214),
      (1.66,.345,.115,.96),(1.78,.057,.12,.55))
    pos=mix(orbit,pos,on)
    az=traj(t,(-4.,.88),(-2.09,.29),(-1.21,.06),(-.49,-.13),(.09,-.35),(.4,-.503),(.91,-.287),(1.3,-.17),(1.78,.71))
    ay=traj(t,(-4.,-1.82),(-1.86,-.47),(-.21,-.37),(.38,.019),(.97,.558),(1.33,.68),(1.78,-.31))
    ax=traj(t,(-4.,.8),(-2.,-.24),(-.36,-.17),(.05,-.36),(.44,.16),(1.,-.21),(1.39,-.45),(1.8,.14))
    flex=.027*sm(.193,.315,t)*exp(-9.8*max(0.,t-.315))*c(29.*(t-.315))
    R=Z(az)@Y(ay)@X(ax)@np.diag([1.+flex,1.-.41*flex,1.-.54*flex])*mix(.65,1.,sm(-2.96,-.38,t))
    if t<1.334:return pos-R@V(0.,-.421,0.),R
    if t>=1.553:return return_flight(t,centre)
    p1,R1=return_flight(t,centre)
    f=sm(1.334,1.553,t)
    pos=mix(pos,p1+R1@V(0.,-.421,0.),f)
    # The two nearly aligned frames choose the shortest arc.
    a=mix(R,R1,f)
    x=unit(a[:,0]);z=unit(np.cross(x,a[:,1]))
    R=np.stack((x,np.cross(z,x),z),axis=1)
    return pos-R@V(0.,-.421,0.),R

def hero(g,t):
    ep=traj(t,(-4.,0,-.013,7.23),(-3.,0.,.065,7.21),(-2.,.09,.083,7.15),(-.72,.0,0.,5.73),(-.09,0.,0.,5.19),(.69,0.,0.,5.23),(1.28,-.03,0.,5.01),(1.83,-.06,.02,4.52))
    M=Z(.32-.09*t)@X(.407-.102*t)@Y(.22+.39*t)
    pos=traj(t,(-4.,0,.014,0),(-3.11,-.06,0,0.),(-1.87,-.57,.026,0.),(-.41,-1.336,.12,.0),(.362,-1.676,.105,-.24),
       (1.19,-1.323,.056,-.12),(1.78,-.53,.022,.0))
    base,R=moonPos(t,pos)
    ctr=base+R@V(0.,-.421,.0)
    planetRise=1.-sm(-1.52,-.14,t)
    focus=mix(np.linalg.norm(ep-pos)-.38,ep[2]-ctr[2]-.125,sm(-1.,-.02,t)*(1.-sm(1.43,1.83,t)))
    g.begin(t,eye=ep,look=V(0.,0.,0.),focus=focus,iris=.0038+.00317*sm(-.91,.261,t),farblur=.0087,universe=planetRise,
        sun=(-.17,.513),strength=.46*planetRise,skyShift=3.1+.63*t,mist=.26,expo=.90,burst=.33*exp(-((t-.302)/.24)**2))
    fruit(g,pos,M)
    wedge(g,[one(base,R,.437,1.)])
    spraylist=[drift(t),skin_dew(base,R)]
    if t>-3.95:g.add('fibres',root_fibres,3,one(pos,M,.634))
    if t>-3.92:
        direction=unit(ctr-pos)
        root=pos+M@body(1.765,1.091,.988)
        tip=base+R@V(-.682,-.23,.046)
        slack=traj(t,(-3.93,.115),(-2.7,.055),(-1.66,.14),(-.48,-.124),(.0,-.167),(.312,0.),(.71,-.042),(1.16,-.05),(1.72,.24))
        span=sm(-3.92,-3.45,t)
        pl=pith(g,root,tip,t,slack,scale=(.887+.205*planetRise)*max(.0003,span),wiggle=.059*s((t-.316)*34)*exp(-9*max(0.,t-.34))*sm(.27,.344,t))
        ids=np.array([11,23,39,42,46,74,89,116])
        spraylist.append(many(pl[ids],np.array([.028,.01,.018,.026,.008,.031,.013,.024])*max(.001,span),ids*.15))
    spraylist.append(dew(M,pos,1560,.07,501))
    if t>1.712:spraylist.append(spray(V(.247,.085,.671),1120,t-1.712,753,.71,1.,1.53))
    if t>-.58:spraylist.append(spray(ctr,410,t+.58,711,.88,.72,.83))
    if t>.195:spraylist.append(spray(ctr,590,t-.195,119,.58,.68,1.34))
    drops(g,spraylist)
    if t<-.28:rings(g,t,pos)

def rings(g,t,pos):
    a,b,h,w,d,j,f,speed,z,l,m,q,*_=rngData(22600,903)
    phase=sm(-6.19+j*.87,-4.773+.64*w,t)
    radius=np.where(a<.46,1.355+.282*w,np.where(a<.72,1.72+.056*w,np.where(a<.9,1.905+.162*w,2.192+.023*w)))
    radius+=(1.-phase)*(.65+1.4*d)
    loss=sm(-1.67,-.29,t)
    r=radius+loss*(.71+5.*b)
    az=b*tau+(.96*t+4.25)/radius**1.5
    R=Z(.347+.031*s(t*1.6))@X(.305+.068*s(t*1.51)+loss*.32)
    p=pos+xyz(r*np.cos(az),(h-.5)*((1.-phase)*6.+.018+.056*q+loss*7.),r*np.sin(az))@R.T
    sz=(.0021+.00535*l**2+.0084*m**10)*np.maximum(.0001,1.-sm(.31,1.,loss))*max(.0001,sm(-6.28,-5.04,t))
    glow=(.11+.84*z**4+.69*(np.cos(az-.52)**8))*(1.-sm(-2.12,-.72,t)*.8)
    drops(g,[many(p,sz,f,.0,glow)],10,'rings')

def scene(g,t):
    if t<1.78 or t>=20.:hero(g,t if t<1.78 else t-24.)
    elif t<7.88:peel(g,t)
    elif t<11.94:
        from macro import macro
        macro(g,t)
    else:
        from cosmos import night
        night(g,t)

def peel(g,t):
    # First the torn end relays the impulse, then three and a third turns lift off the fruit.
    kick=sm(1.7,2.14,t)
    pull=traj(t,(1.745,0.),(2.12,.86),(2.81,2.1),(3.62,3.54),(4.34,5.51))
    loose=sm(3.12,5.16,t)
    fan=sm(4.27,5.91,t)
    dive=sm(6.11,7.99,t)
    camZ=traj(t,(1.77,4.52),(2.18,4.39),(2.95,6.51),(3.59,6.91),(4.23,5.34),(4.88,6.96),(5.78,10.22),(6.09,10.24),(6.57,8.69),(7.13,4.39),(7.67,1.69),(8.08,.49))
    centre=traj(t,(1.77,-.53,.022,.0),(2.28,-.07,-.04,.02),(3.,.21,-.13,-.11),(3.62,-.13,-.08,-.16),(4.45,0.,-.026,0.),(5.6,0.,0.,0.))
    az=(.32-.09*t)+.18*sm(1.78,2.18,t)-.66*sm(2.,3.78,t)+.17*sm(3.78,5.,t)
    ax=(.407-.102*t)*(1.-sm(2.79,4.89,t))+.23*sm(1.78,2.27,t)-.38*sm(2.65,3.52,t)+.38*sm(3.53,4.56,t)+1.57*sm(3.89,5.94,t)
    ay=(.22+.39*t)+2.96*sm(1.78,2.78,t)+4.82*sm(2.39,4.32,t)+1.86*sm(4.05,5.86,t)+.78*sm(5.5,7.9,t)
    M=Z(az)@X(ax)@Y(ay)
    guide=Z(az+ay)@V(1.,0.,0.)
    # Lock the nose of the lens onto the gap between a pair of receding wedges.
    target=2.47*guide*dive
    ep=V(-.06*(1.-kick),.02*(1.-kick),camZ)+target
    look=target+V(0.,0.,.0)
    roll=(az+ay-4*pi)*sm(6.39,7.95,t)*.23
    g.begin(t,eye=ep,look=look,roll=roll,focus=max(.16,camZ-.8+.76*fan-.09*dive),
            iris=.008+.008*dive,farblur=.0115,sun=(.13-.13*fan*(1-dive),.14-.14*fan*(1-dive)),skyShift=4.21+.53*(t-1.78),mist=.26+.16*kick-.37*fan,
            burst=sm(1.775,1.859,t)*1.13*exp(-sq(t-1.87)/.025)+.27*fan, strength=(.72+1.15*exp(-sq(t-5.844)/.46))*fan,expo=.90+.10*kick+.031*dive)
    parts=[drift(t)]
    if t<2.207:
        p,R0=return_flight(t,centre)
        g.add('after',crescent,2,one(p,R0,.437,1.))
        g.add('spinwisp',pulp_threads,3,one(p,R0,.437,1.))
        parts.append(skin_dew(p,R0))
        if t<2.003:g.add('fibres',root_fibres,3,one(centre,M,.634))
        if t<1.998:
            anchor=centre+M@body(1.765,1.091,.988)
            pith(g,anchor,p+R0@V(-.682,-.23,.046),t,.24,-.92*sm(1.78,2.,t)+.92)
    parts.append(spray(V(.247,.085,.671),1120,t-1.712,753,.71,1.,1.53))
    if t<3.96:parts.append(dew(M,centre,1560,.07+max(0.,t-1.83),501))
    if t<5.38:
        ext,inner=unwind(pull,loose,t)
        g.add('coil',lambda:ext,0,one(centre,M,0.,0.,1.),True)
        g.add('albedo',lambda:inner,1,one(centre,M),True)
        if 2.003<t<3.849:g.add('threads',lambda:pulling(pull,loose,t),3,one(centre,M,.72),True)
        if t<3.18:
            f=sm(1.88,3.17,t)
            pos=centre+M@V(0.,.773,0.)+V(-2.87*f,3.06*f,.61*f)
            R=Z(1.87*f)@M@Y(f*2.7)
            garnish(g,pos-R@V(0,.773,0),R)
        for j in range(5):
            lag=t-(1.933+.326*j)
            if 0.<lag<1.5:
                p=centre+M@V(.82*c(j*2.2),.73-.32*j,.82*s(j*2.2))
                parts.append(spray(p,320,lag,655+j,.61,.64,.2))
    petals=[]
    for i in range(10):
        a=tau*i/10
        b=sm(4.08+.14*c(i*2.76),5.83+.08*s(i*2.06),t)
        ring=M@Y(a)
        mat=ring@Z(-.44*b-.11*dive)@X(1.258*b+.075*s(t*4.5+i*1.35)*b)@Z(pi/2)
        motion=.068*s(t*3.2+i*.65)
        ctr=centre+ring@V(.452+b*(2.027+motion),b*(.081*s(t*3.7+i*2.68)),0.)
        # Channel the last two around the lens and let their leading edges overlap the macro entrance.
        if i in (0,9):
            side=1 if i==0 else -1
            q=sm(6.34,7.91,t)
            gate=target+Z(roll)@V(side*mix(.94,.459,q),.043*side,.0)
            ctr=mix(ctr,gate,q)
            nextR=Z(roll+side*1.56)@X(-.52)@Y(.17*side)
            # Finish with one coherent rotation instead of interpolating the matrix itself.
            if q>0:
                mat=slerp_mat(mat,nextR,q,1 if i==0 else 0)
        base=ctr-mat@V(0,-.452,0)
        petals.append(one(base,mat,.437+.263*i,float(b)))
    wedge(g,petals)
    if t>4.27:
        m=petals[0]
        parts.append(skin_dew(m[:3],m[4:].reshape(3,4)[:,:3].T))
    if t>4.25:
        parts.append(spray(centre,1200,t-4.25,249,.95,.72,.72))
        u,v,w,f,q,h,j,r,*_=rngData(1490,289)
        theta=u*tau+ay
        radius=(.81+1.93*v)*fan
        droplets=centre+xyz(np.cos(theta)*radius,np.sin(theta)*radius,(f-.5)*3.2+1.4*dive)
        parts.append(many(droplets,np.maximum(.00001,(.003+.029*w**7)*fan*(1.-sm(7.,7.86,t))),q,.36))
    drops(g,parts)
def sq(x):return x*x
def slerp_mat(a,b,f,k):
    # Both vectors cross 180 degrees in the entrance. Select the same side of the
    # quaternion sphere throughout the orbit, using a stable diagonal component.
    m=a.T@b
    co=np.clip(.5*(np.trace(m)-1),-1.,1.)
    lead=sqrt(max(1.e-12,(1.+2.*m[k,k]-np.trace(m))*.25))
    tangent=(m[:,k]+m[k,:])/(4.*lead)
    tangent[k]=lead
    d=-unit(tangent)
    sine=.5*np.dot(d,V(m[2,1]-m[1,2],m[0,2]-m[2,0],m[1,0]-m[0,1]))
    th=np.arctan2(sine,co)%tau
    x,y,z=d
    h=A([[0,-z,y],[z,0,-x],[-y,x,0]])
    return a@(ID+s(th*f)*h+(1.-c(th*f))*(h@h))
