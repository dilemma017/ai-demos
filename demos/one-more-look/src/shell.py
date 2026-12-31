# One aerial shell. Each floret has a fixed origin, drag, cooling and seed.
def build_shell():
    global stream_seeds,starmap,shellm
    shellm=len(fxM)
    fxM.extend([glow('Luminous ash',h,n) for h,n in [('FF5414',.65),('FF8420',1.72),('FF991B',3.65),('FFB22B',5.49),('FFBE4A',8.55),('FFDE8D',12.46),('06EDCA',2.46),('00D8C1',1.73),('FFF0B7',21),('EF6417',.23),('0D807A',.76),('EB893F',.64)]])
    rng=random.Random(8579);stream_seeds=[];starmap=[]
    for i in range(237):
        a=i*2.39996323+rng.uniform(-.041,.041)
        z=1-2*(i+.5)/237
        vec=Vector((cos(a)*sqrt(1-z*z)*1.24,sin(a)*sqrt(1-z*z),z))
        primary=i%5!=0
        speed=rng.uniform(29.6,35.63) if primary else rng.uniform(11,23)
        radius=rng.uniform(.0167,.041) if primary else rng.uniform(.011,.026)
        delay=rng.uniform(.003,.051)
        # A dense seed of long glowing tips, with sparse motes falling in the same envelope.
        motes=[]
        for j in range(87 if primary else 55):
            motes.append((rng.random(),Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-1,1))),rng.uniform(.24,1.21),rng.uniform(0,tau),rng.random()))
        stream_seeds.append((vec*speed,radius,delay,primary,motes,rng.uniform(2.56,2.95),rng.uniform(3.35,4.59)))
    for i in range(1183):
        a=rng.random()*tau;r=rng.uniform(.3,4.7)
        starmap.append((Vector((r*sin(a),rng.uniform(-2,2),r*cos(a))),rng.uniform(.006,.036),rng.choice([0,2,3,4,5,11]),rng.random()))
def play_shell(t,f,g):
    center=Vector((0,0,82.04))
    a=t-23+.013
    s=shellm
    for i,(v,r,delay,primary,motes,k1,gravity) in enumerate(stream_seeds):
        age=a-delay
        if age<0:continue
        def at(q):
            x=.678*q*q+.091*q*sin(.657*i+q*7)
            return center+v*((1-exp(-k1*q))/k1)+Vector((x,0,-gravity*q*q))
        # Tails lag behind and droop under their own weight.
        head=at(age);prev=head
        heat=(1-.41*smooth(.657,1.36,age))
        tail=min(.773,age*.928)
        for j in range(1,32):
            u=j/31
            pt=at(age-tail*u);pt.z-=1.086*u*u*age
            twist=sin(i*4.63+j*.75+age*7)
            pt.x+=.049*u*twist
            bright=1-smooth(.292,.98,u)
            if twist>-.84 or u<.27:
                m=(6 if u<=.102 and primary else 5 if u<.129 else 4 if u<.24 else 3 if u<.489 else 2 if u<.63 else 1 if u<.788 else 0)
                streak(g,pt,prev,r*heat*(.16+.963*bright)*(1+.17*twist),s+m)
            prev=pt
        if primary:
            glowtip=1+.168*sin(i*7.42+t*21)
            fleck(g,head,3.11*r*glowtip,s+6)
            fleck(g,head+Vector((0,-.013,0)),.973*r,s+8)
        else:fleck(g,head,1.96*r,s+5)
        for u,wgt,size,theta,decay in motes:
            delta=u*tail
            pos=at(age-delta)+wgt*(.37*delta+.027)
            pos.z-=1.137*delta*delta
            intensity=.543+.457*sin(theta+age*15.46)
            if intensity+decay*.41<u*.43:continue
            val=s+(7 if u<.131 and primary else 5 if decay>.76 else 3 if decay>.38 else 1 if decay>.15 else 0)
            fleck(g,pos,r*size*(.35+.82*intensity)*heat,val)
    core=1-smooth(.055,.399,a)
    if core>0:emberhead(g,center,core*.53,12)
    for i,(pos,r,c,decay) in enumerate(starmap):
        fire=1-smooth(.216+.38*decay,1.204+.096*decay,a)
        if fire<.062:continue
        x=center+pos*(1-exp(-3.2*a))
        x.z-=2.91*a*a;x.x+=.78*a*a
        fleck(g,x,(.513+.513*fire)*r*(.78+.22*sin(t*24+i)),s+c)
    for i in range(21):
        theta=i*tau/21
        scale=1-exp(-2.87*a)
        pos=center+Vector((cos(theta)*3.58*scale+.76*a*a,1.7+.96*sin(i*7.39),sin(theta)*2.917*scale-2.552*a*a))
        puff(i,pos,(1.338+2*a)*scale,(.213+.16*cos(i*7.33))*(1-smooth(.65,1.241,a)),'F68E4D',.67+.78*core)
    # The lens follows the descending centre. The outer trails are still live at the cut.
    shoot((0,-34.9,73.43),(.379*a*a,0,81.91-3.22*a*a),30.2-5.73*smooth(.23,1.173,a)-1.08*smooth(.776,1.178,a),(0,-.5,81),2.95)
    trace.update(age=round(a,4),shell=True)
