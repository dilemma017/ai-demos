# Let the last launch hang, then spend time on the two tiny eye movements.
liftTimes=(6.65,5.04,3.54)
def build_launch():
    global smokehalo
    smokehalo=lamp('Reflected flame',(-1,0,1),'FF953B',0,.76)
def pose_bottle():
    p.base.location=(2.218,.362,-.02)
    p.par.rotation_euler=(-.018,0,.098)
    p.par.scale=(.947,.947,.865)
    p.hat.rotation_euler=(.017,-.052,0)
    p.fuse.location=(.424,-.215,.563)
    p.fuse.rotation_euler=(.018,0,-.8)
    p.tab.rotation_euler=(0,0,.54)
    for i,fl in enumerate(p.fins):fl.rotation_euler=(-.021,(2*i-1)*.66,0)
def launch_pal(t,b,j,g):
    dt=t-liftTimes[j]
    if dt>.65:return
    rise=max(0,dt)
    launch=42.5*rise*rise
    pop=smooth(-.147,-.04,dt)-smooth(-.04,.080,dt)
    spring=smooth(-.01,.087,dt)-smooth(.087,.24,dt)
    b.base.location=(b.x-.84*rise*rise,b.y,launch-.04)
    b.par.rotation_euler=(-.103-.045*sin(t*3+j*1.7),.053*cos(t*3+j)-.045*spring,b.angle)
    b.par.scale=(1+.049*pop,1+.049*pop,1+.024*sin(4.2*t+2*j)-.187*pop+.143*spring)
    b.hat.rotation_euler.y=rad(1)+.043*spring-.042*pop
    el=blink(t,liftTimes[j]-.84,.068)*blink(dt,-.077,.070)
    for i,e in enumerate(b.eyes):
        gaze(e,.02,.899+.096*sin(4*t+j),(.855+.14*smooth(-.47,-.27,dt))*el,-.11+.17*pop)
        b.fins[i].rotation_euler.y=(2*i-1)*(.055*sin(t*4+j)-.18*spring+.36*pop)
    setMouth(b,.144+.034*spring,.039+.011*smooth(-.5,-.05,dt))
    if -.36<=dt<.055:
        tip=coalWhere(b);gl=.012+.011*smooth(-.35,-.065,dt)
        emberhead(g,tip,gl)
        for i in range(32):
            a=i*2.35;u=(i*.618+t*5.25)%1
            v=Vector((cos(a)*.3,sin(a)*.29,.34+sin(7.5*i)*.32))
            streamer(g,tip,v,u,.056,.0052*(1-u),2 if u<.66 else 1,.22)
        fxhit.location=tip;fxhit.data.energy=3
    if -.05<dt<.95:
        src=Vector((b.x,b.y,.058+launch))
        power=smooth(-.05,.023,dt)*(1-smooth(.25,.58,dt))
        jetcone(g,src,t,power,1.14)
def left_behind(t,g):
    # The jet clears the top of the frame quickly. The wake travels up and right.
    # Keep solving the previous plume until its last wisp has cooled.
    # Hand over to the next launcher just ahead of its first spark.
    j=next((i for i,start in enumerate(liftTimes) if t>=start-.150),2)
    dt=t-liftTimes[j]
    power=smooth(-.077,.021,dt)*(1-smooth(.065,.61,dt))
    x=gang[j+1].x;y=gang[j+1].y
    smokehalo.location=(x,y-.35,1.576+max(0,dt)*3.2)
    smokehalo.data.energy=196*power
    if not -.04<dt<1.38:return
    rng=random.Random(938+j)
    for i in range(241):
        birth=rng.uniform(-.041,.277)
        age=dt-birth;life=rng.uniform(.39,1.06)
        a=rng.uniform(-1.04,1.04);z=rng.uniform(-3.45,2.4);d=rng.uniform(-.49,.49)
        r=rng.uniform(.003,.012)
        if not 0<age<life:continue
        pos=Vector((x,y,.121+42.5*birth**2))
        def point(q):
            return pos+Vector((a*(1-exp(-q*2.46))+.424*q*q,d*q,q*z-3.68*q*q))
        pt=point(age)
        if pt.z<.032:continue
        fr=age/life
        m=3 if fr<.1 else 2 if fr<.27 else 1 if fr<.49 else 10 if fr<.8 else 18
        streak(g,point(max(0,age-.019)),pt,r*(1-fr*.82),m);fleck(g,pt,r*(1.16-fr*.87),m)
    for i in range(11):
        u=i/10.0;age=dt-u*.26
        opacity=smooth(0,.058,age)*(1-smooth(.076,.77+.28*u,age))
        if opacity<=.001:continue
        v=Vector((x+.716*age+.133*sin(i*7)+.33*u*u,y+.21*cos(i*2.3)+age*.28,.184+u*u*3.1+.77*age))
        puff(10+i,v,.229+age*.531,.94*opacity,'D2C5D0',1.22)
def stray(t,g,tip):
    a=clamp((t-9.57)/.465)
    if a<=0:return
    def loc(q):
        return tip+Vector((-1.026*(1-q)**1.11+.14*sin(q*pi),-.11*(1-q),3.21*(1-q**1.52)))
    head=loc(a)
    for i in range(21):
        u=i/21;b=max(0,a-.182*u)
        if b<=.005:continue
        streak(g,loc(b),loc(b-.005),.0141*(1-u),3 if i<4 else 4 if i<9 else 0)
        if i%2==0:fleck(g,loc(b)+Vector((sin(i)*u*.064,0,0)),.011*(1-u),2)
    emberhead(g,head,.021)
    fxhit.location=head;fxhit.data.energy=7
def play_launch(t,f,g):
    smokehalo.data.energy=0
    for j,b in enumerate(gang[1:]):launch_pal(t,b,j,g)
    left_behind(t,g)
    # First he flinches, then he shrinks, and, eventually, steps behind the glass.
    low=k(t,(3,.984),(3.48,1.001),(3.659,.77),(3.89,.907),(4.03,.878),(4.92,.943),(5.16,.644),(5.36,.756),(5.52,.715),(6.48,.746),(6.763,.521),(6.96,.625),(7.22,.6),(7.566,.69),(8.446,.764),(8.563,.74),(8.754,.913),(8.888,.849),(8.972,.865))
    move=smooth(7.207,7.53,t)*(1-smooth(8.389,8.678,t))
    lock=smooth(8.375,8.928,t)
    step=sin((t-7.22)*23.95)
    x=k(t,(3,0),(6.56,.0),(6.89,.092),(7.215,.068),(7.556,.138),(8.26,2.204),(8.414,2.216),(8.607,2.229),(8.825,2.218))
    # Clear the green bottle along the back of the coping.
    y=k(t,(3,.047),(7.21,.03),(7.657,1.312),(8.132,1.312),(8.515,.362))
    flinch=sum(exp(-((t-a-.11)/.099)**2) for a in liftTimes)
    lean=k(t,(3,-.221),(3.499,-.18),(3.757,.108),(4.22,-.117),(4.915,-.101),(5.241,.154),(5.555,-.035),(6.516,.035),(6.836,.292),(7.153,.138),(7.466,.044),(7.713,-.084),(8.362,.041),(8.627,-.014),(8.846,-.018))
    trem=tw(t)*(1-lock)
    p.base.location=(x+.003*trem,y,-.021+.042*move*(.55+step*.5))
    p.par.rotation_euler=(lean+.006*trem,.014*trem+.075*step*move+.097*flinch,
        k(t,(3,.088),(3.718,-.179),(5.06,-.154),(6.756,-.367),(7.0,-.197),(7.28,.537),(8.268,.521),(8.539,.395),(8.814,.042),(8.936,.098)))
    p.par.scale=(1+.042*flinch-.053*lock,1-.053*lock,low)
    p.hat.rotation_euler=(.017+.115*flinch+.032*trem,-.095+.043*lock+.035*trem+.088*step*move,0)
    p.tab.rotation_euler=(.09*sin(33*t)*(1-lock),.117*trem,.54+(1-lock)*(.13+.201*tw(t,39)))
    tuck=smooth(7.095,7.494,t)
    for i,h in enumerate(p.fins):
        s=2*i-1
        h.rotation_euler=(-.021+s*.29*step*move,s*(.66*tuck+.052*flinch),s*.137*flinch)
    fold=smooth(7.016,7.462,t)
    p.fuse.rotation_euler=(.018+.066*trem,0,-.8*fold)
    p.fuse.location=(.44-.016*fold,-.106-.109*fold,.565-.002*fold)
    blinked=blink(t,3.62,.107)*blink(t,5.112,.106)*blink(t,6.747,.159)*blink(t,8.738,.089)
    aperture=k(t,(3,.976),(4.981,.911),(5.387,.862),(6.586,.832),(6.998,.779),(7.24,1),(8.51,.886),(8.91,.956))*blinked
    eyeX=k(t,(3,-.13),(3.31,-.302),(3.514,-.834),(4.37,-.554),(5.02,-.781),(5.92,-.561),(6.754,-.602),(6.97,-.711),(7.115,1),(7.61,.812),(8.42,.51),(8.818,.048),(9.132,.048),(9.235,-1),(9.454,-1),(9.573,1),(9.84,1),(9.985,.603))
    eyeY=k(t,(3,.85),(3.53,.511),(4.153,.856),(5.08,.281),(5.82,.782),(6.663,.244),(7.087,-.318),(7.32,.206),(8.46,-.22),(8.819,.04),(9.132,.04),(9.237,.211),(9.62,.23),(9.883,.47),(10,.056))
    pipLids(aperture,eyeX,eyeY,k(t,(3,.935),(7,1),(8.51,.877),(8.89,.536),(9.875,.536),(10,.926)))
    oh=k(t,(3,.733),(3.28,.09),(3.61,.886),(4.134,.05),(4.97,.016),(5.133,1.045),(5.51,.316),(6.61,.08),(6.82,1.232),(7.186,.514),(7.422,.11),(8.779,0))
    if oh>.15:expression(p,False,oh)
    else:setMouth(p,.107,-.014*(1-lock))
    if t>9.57:stray(t,g,coalWhere(p))
    # Locked-off for the entire gag. The focus is just deep enough to hold his neighbours.
    shoot((1.77,-9.41,1.27),(-.22,.2,1.36),39.5,(.108,.061,1.055),1.08)
    trace.update(x=round(x,3),y=round(y,3),height=round(low,3))
