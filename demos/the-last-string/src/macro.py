"""Inside the fruit: clustered, backlit sacs, two membranes separating and a tracking shot
into the juice lens. These are solid, individually oriented tapered bodies."""
from acts import *
from studio import one,many
def vesicle(style=0):
    u,v=lattice(24,22)
    a=tau*u
    b=.002+v*(pi-.004)
    h=np.cos(b)
    r=np.sin(b)**.683*(.819+.322*h-.128*h*h)*(1.+.086*np.cos(5.*a+1.3*h)+.057*np.sin(3.*a+4.*h)+.014*np.cos(9.*a-9.*h))
    x=r*np.cos(a)+.16*h**2+.115*np.sin(h*2.7)
    z=r*np.sin(a)+.08*h**2
    if style==1:
        x=x*(1.+.139*h)+.23*np.sin(3.4*h+.67)
        z=z*(1.17+.162*np.cos(h*4.))-.37*(1.-h*h)
        h=h+.041*np.sin(a*4.+h*7.)*(1.-h*h)
    elif style==2:
        x=x*(1.13-.19*h*h)+.05*np.sin(a*4.+h*2.7)*(1.-h*h)+.104*h
        z=z*(1.09-.18*h)+.35*h*h
        h=h+.107*np.cos(h*3.1)*(1.-h*h)
    return geometry(graph(xyz(x,h,z),xyz(u,v)))
def cloudSacs(n,side,seed):
    a,b,u,v,q,w,j,r,t,x,h,g,*_=rngData(n,seed)
    # The ragged plane runs along the camera axis. The axes of the cells radiate towards the gap.
    z=-4.+a*10.83
    y=(b-.5)*5.84
    d=.54+.053*np.sin(3.2*z+.83*y)+.044*np.cos(7.*y+z)+.068*np.cos(2.4*y-z*.81)+.37*q**2
    p=xyz(side*(d+.31+.138*j),y,z)
    slant=side*(1.22+.27*np.sin(1.43*y+.35*z)+.513*(h-.51))
    roll=.32*np.sin(y+z*.51)+.52*(j-.5)
    yhat=xyz(-np.sin(slant)*np.cos(roll),np.cos(slant),np.sin(slant)*np.sin(roll))
    ref=xyz(np.sin(roll),0.,np.cos(roll))
    xhat=np.cross(yhat,ref)
    m=np.zeros((n,16),'f')
    m[:,0:3]=p;m[:,3]=12.7*t
    m[:,4:7]=xhat*(.059+.091*u)[:,None]
    m[:,8:11]=yhat*(.331+.175*x+.076*v)[:,None]
    m[:,12:15]=ref*(.065+.089*w)[:,None]
    return m
def walls():
    rng=np.random.default_rng(581)
    paths=[];rs=[]
    u=np.linspace(0,1,106)
    for side in (-1,1):
        for i in range(91):
            pos=rng.uniform(-2.87,2.4)
            depth=rng.uniform(-3.9,5.75)
            l=.24+rng.random()**2*.91
            xx=.58+.16*rng.random()-.33*np.sin(pi*u)**1.1*(.13+.84*rng.random())
            x=side*(xx+.031*np.sin(11*u+16*i)+.0071*np.sin(56*u-3*i))
            y=pos+l*(u-.5)+.043*np.sin(7*u+pos)
            z=depth+.23*np.cos(3*u+depth)*np.sin(u*2.)-.33*u
            paths.append(xyz(x,y,z))
            rs.append((.00096+rng.random()**3*.0036)*(.84+.16*np.cos(51*u+i*3))*sm(0,.1,u)*sm(1,.83,u))
    return tubes(paths,rs,6)
@lru_cache(None)
def still():
    return np.vstack((cloudSacs(1740,-1,2610),cloudSacs(1740,1,128)))
def macro(g,t):
    # The camera approaches a bead breaking free of a single sac. Track it until the lens fills the frame.
    open0=sm(7.84,8.48,t)
    fall=sm(9.63,10.45,t)
    fly=sm(10.03,11.86,t)
    target=traj(t,(7.89,-.05,.10),(8.44,.034,.06),(9.05,-.068,.15),(9.72,-.14,.135),(10.2,-.057,.05),(10.68,.026,-.036),(11.6,.02,-.281),(11.96,.018,-.36))
    P=V(target[0],target[1],-1.715-.083*s(3.11*t))
    radius=traj(t,(9.05,.003),(9.51,.118),(9.9,.180),(10.45,.214),(11.2,.254),(11.94,.298))
    a=1.-sm(9.26,10.74,t)
    dist=traj(t,(7.81,7.15),(8.25,5.92),(8.88,3.54),(9.65,2.69),(10.41,2.026),(11.11,1.278),(11.53,.761),(11.94,.325))
    ep=P+V(.126*s(5.*t)*a,.104*c(4.5*t)*a,dist)
    look=mix(ep+V(-.095*s(t*6.4),.072*c(t*6.5),-.892),P,sm(8.6,9.79,t))
    roll=traj(t,(7.84,-.082),(8.51,.19),(9.27,-.093),(10.11,.04),(11.34,.0),(11.95,.0))
    scale=traj(t,(7.8,.396),(8.6,.36),(9.7,.347),(10.52,.332),(11.82,.33))
    focus=mix(1.35,dist-radius*.92,sm(8.44,9.42,t))
    g.begin(t,eye=ep,look=look,roll=roll,slope=scale,focus=focus,iris=(.0117-.0051*fly)*(1.-.91*sm(11.53,11.94,t)),farblur=.014,
        light=(-.35,.533,.84),shadeCenter=P+V(0.,0.,dist*.41),field=2.84,universe=0.,sun=(.13,.14),
        strength=.51+.92*sm(10.66,11.96,t)+.225*(1.-sm(7.85,8.17,t)),skyShift=t-11.94,mist=.98,expo=.877+.103*fly,burst=.3)
    sacs=still().copy()
    sacs[:,0]+=np.sign(sacs[:,0])*(.059*np.sin(t*5.31+sacs[:,3]*.71)*.4+.068*open0+.065*fall)
    live=1.-sm(9.36,9.94,t)
    a1=V(-.61,.083,-1.747)
    part=one(a1,Z(-1.51)@Y(.28)@np.diag([.146*(.78+.22*live),.488*(.55+.45*live),.15*(.84+.16*live)]),2.4)
    part2=one(V(.61,.159,-1.735),Z(1.72)@np.diag([.139,.49*(.48+.52*live),.147]),.83)
    g.add('pods',vesicle,6,np.vstack((sacs[::3],part,part2)))
    g.add('pods1',lambda:vesicle(1),6,sacs[1::3])
    g.add('pods2',lambda:vesicle(2),6,sacs[2::3])
    g.add('walls',walls,3,one(seed=.49))
    if t<9.579:
        pith(g,V(-.52,.10,-1.73),V(.51,.21,-1.765),t,-.021+.025*s(10*t),.386*max(.0001,1.-sm(9.45,9.579,t)),.006,'vein')
    a,b,u,v,q,w,j,r,x,h,*_=rngData(260,991)
    p=xyz((a-.5)*1.13,.62*np.sin(v*28.-t*.32),-4.+8.9*u)
    r0=(.0023+.019*w**4)*np.maximum(.0001,1.-sm(10.72,11.51,t))
    particles=[many(p,r0,r,.36)]
    if t>9.44:particles.append(spray(V(-.103,.122,-1.693),338,t-9.44,246,.232,.647,.406))
    drops(g,particles)
    if t>9.05:
        deform=1.+.43*exp(-sq((t-9.68)/.228))+.178*exp(-3.5*max(0.,t-9.89))*s(19.*(t-9.89))*sm(9.6,9.9,t)
        rotation=Z(1.31*(1.-sm(9.72,10.12,t)))
        R=rotation@np.diag([1./sqrt(deform),deform,1./sqrt(deform)])*radius
        # Filament left by a rupturing juice sac. The liquid flows back
        # along each side after the moment of necking and leaves a satellite.
        if 9.46<t<10.379:
            neck=sm(9.46,9.917,t)
            end=a1+part[4:].reshape(3,4)[:,:3].T@V(.209,1.,.08)
            tip=P-.686*unit(P-end)*radius
            dist0=np.linalg.norm(tip-end)
            if dist0>.012:
                u=np.linspace(.0,1.,18)
                cut=sm(9.961,10.267,t)
                A0=1.-sm(10.12,10.37,t)
                v0=u+np.where(u<.5,-u,1.-u)*cut
                off=v0[:,None]*(tip-end)
                ctr=end+off
                ctr[:,1]-=.021*np.sin(np.pi*v0)*neck
                r=.053*sm(9.46,9.697,t)*(.69+.31*neck)
                q=r*(.72+.61*np.cos(np.pi*u*2.)+.61*(1.-sm(9.783,9.973,t)))*A0
                q=np.maximum(.000021,q)
                mat=many(ctr,q,u,.94)
                mat[:,4]=q+.097*dist0*(1.-cut)
                g.add('filament',tile,8,mat,water=True)
                if t>9.948:
                    age=t-9.948
                    pos=(tip+end)*.5+V(-age*.033,-.016-.28*age*age,.29*age)
                    sz=max(.00001,.0141*sm(9.948,10.066,t)*A0)
                    g.add('satellite',tile,8,one(pos,ID*sz,.83,.94),water=True)
        g.add('bead',tile,9,one(P,R,.817,.94,0.,sm(11.33,11.92,t)),water=True)
