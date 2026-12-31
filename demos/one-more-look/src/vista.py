def build_vistas(frames):
    global streets,cars,river
    streets=empty('Vertigo');cars=[];river=empty('Apex view')
    if any(52<=f<87 for f in frames):build_street()
    if any(1259<=f<1327 for f in frames):panorama()
def build_street():
    rng=random.Random(67)
    # A lit four-lane intersection more than thirty rocket heights down.
    ms=[glow('Asphalt',c,p) for c,p in [('17233C',1),('354365',1),('4F5B7A',1),('666A87',1),('F1BA71',.61),('151830',1),('252744',1),('33314C',1),('FFB745',8),('FFF0AC',18),('FF321B',11),('90CEFE',6),('FFC789',1.8),('FFAE4B',3.7),('115590',1),('FF612E',1)]]
    z=-74
    g=Batch();g.box(0,-24,z-.2,155,90,.33)
    # roads along X at -17 / -45, along Y at 6
    for axis in (0,1):
        for pos in ([-17,-49] if not axis else [6,-38,46]):
            def slab(a,b,h,w,d,m):
                if not axis:g.box(a,pos+b,z+h,w,d,.012,m)
                else:g.box(pos+b,a,z+h,d,w,.012,m)
            for s in (-1,1):
                for i in range(-65,67,3):
                    if any(abs(i-r)<7.25 for r in ([-17,-49] if axis else [6,-38,46])):continue
                    slab(i,s*2.88,.065,1.35,.106,3)
                    slab(i,s*.111,.05,3,.087,4)
                    slab(i,s*6.04,.086,3,.142,3)
                    slab(i,s*6.78,.09,3,1.2,1)
                for c in ([-17,-49] if axis else [6,-38,46]):
                    for b in range(-5,6):slab(c+s*7.7,b,.105,1.68,.46,3)
                    slab(c+s*9.34,s*2.89,.12,.19,5.25,4)
    for x1,x2 in [(-66,-46.5),(-29, -2.25),(14.6,37.42),(54.6,76)]:
        for y1,y2 in [(-8.99,-1),(-40.52,-25.58),(-72,-57.48)]:
            dx=x2-x1;dy=y2-y1;n=max(1,round(dx/7.9));cx=(x1+x2)/2;cy=(y1+y2)/2
            g.box(cx,cy,z+.13,dx+2.03,dy+1.93,.23,2)
            for j in range(n):
                x=x1+(j+.5)*dx/n;w=dx/n-.26;h=rng.uniform(12,44)
                if y1>-10:h=rng.uniform(8,19)
                if x>14 and y2<-10:h=rng.uniform(19,52)
                roof=z+h
                g.box(x,cy,z+h*.5,w,dy,h,rng.choice([5,6,7]))
                g.box(x,cy,roof+.07,w+.22,dy+.22,.15,2)
                g.box(x,cy,roof+.17,w-.38,dy-.38,.11,6)
                for _ in range(5):
                    a=x+rng.uniform(-w*.3,w*.3);b=cy+rng.uniform(-dy*.3,dy*.3)
                    g.box(a,b,roof+.56,1.18,1.72,.74,1)
                    g.box(a-.033,b,roof+.94,1.18,1.72,.083,2)
                    for k1 in range(4):g.box(a,b-.55+k1*.31,roof+1,.877,.122,.043,5)
                for sign in (-1,1):
                    for a in range(int(h/1.49)):
                        for b in range(int(w)):
                            if rng.random()<.54:g.box(x-w*.5+.65+b,cy+sign*(dy*.5+.013),roof-.87-1.49*a,.55,.033,.78,rng.choice([11,12,12,13,4,3]))
                        for b in range(int(dy)):
                            if rng.random()<.46:g.box(x+sign*(w*.5+.016),y1+.55+b,roof-.87-1.49*a,.04,.572,.824,rng.choice([11,12,12,13,4,3]))
                g.box(x,cy,roof+1.22,.084,.085,2.4,1)
                g.box(x,cy,roof+2.45,.182,.182,.16,10)
            for a in range(0,int(dx)+1,5):
                for b in (y1-.79,y2+.75):
                    g.box(x1+a,b,z+1.78,.104,.104,3.55,5)
                    g.box(x1+a,b,z+3.59,.48,.32,.27,8)
    # Warm falloff around the pools of sodium light
    for j in range(10):
        ms.append(glow('Warm pool',tuple(mix(a,b,((j+1)/10)**2) for a,b in zip(col('17233C'),col('AC693A'))),1))
    for a in range(-8,8):
        for sy in (-1,1):
            x=4.2+a*8.46;y=-17+sy*5.45
            if abs(x-6)<7.4:continue
            for j in range(10):
                r=2.67*(1-j/10)
                g.add([(x+r*cos(ang*pi/10),y+r*.945*sin(ang*pi/10),z+.009+j*.003) for ang in range(20)],[tuple(range(20))],16+j)
            g.box(x,y,z+1.49,.067,.067,2.95,6);g.box(x,y,z+3.01,.22,.21,.21,12)
    g.make('Streets below',ms,streets)
    for j in range(4):
        s=(-1 if j<2 else 1);y=-17+(j-1.5)*2.78
        for i in range(-4,5):
            x=i*10.67+rng.uniform(-1.9,1.9)+2.25*j
            if rng.random()<.36:continue
            car=Batch()
            car.box(0,0,.49,3.17,1.41,.63,rng.choice([1,4,6,12,14,15]))
            car.box(-.16,0,.89,2.03,1.24,.36,5)
            car.box(-.22,0,1.09,1.22,1.17,.063,rng.choice([1,3,4,7]))
            for ss in (-1,1):
                car.box(1.59,ss*.47,.613,.265,.36,.226,9)
                car.box(-1.59,ss*.47,.654,.208,.277,.17,10)
                car.quad([(1.56,ss*.41-.103,.1),(4.32,ss*.46-.352,.1),(4.32,ss*.46+.352,.1),(1.56,ss*.41+.103,.1)],3)
            o=car.make('Taxi',ms,streets,(x,y,z));o.rotation_euler.z=0 if s==1 else pi
            cars.append((o,x,s*(10+1.45*j)))
def vertigo(t):
    a=smooth(.82,1.56,t)
    for ob,x,v in cars:ob.location.x=x+v*(t-1)
    shoot((1.028-.233*a,-.516-.415*a,3.396-.479*a),(5.65,-22.73-1.144*a,-73),28-3.6*a,(0,-17,-74),5.2,rad_to_degrees(a))
def rad_to_degrees(a):return 10.2+6.05*a
def family(root,hidden):
    if root.hide_render==hidden:return
    root.hide_render=hidden
    for o in root.children_recursive:o.hide_render=hidden
def set_stage(f):
    family(streets,not 52<=f<87)
    family(river,not 1259<=f<1327)
    if 'set_fx' in globals():set_fx(f)
def panorama():
    rng=random.Random(222)
    # River in its own space. Quays follow each bend, streets follow the grid.
    ms=[glow('Haze',c,p) for c,p in [('09162E',1),('182642',1),('122348',1),('233A56',1),('112854',1),('1F4F75',1),('3A546C',1),('F69C47',1.22),('FFB143',5),('FFDE8E',6),('59CCE9',3.3),('FD7651',4),('FFB559',15),('FFCF78',.47),('C13629',1),('FFF0B7',2)]]
    g=Batch()
    g.box(0,200,-.68,980,1100,.35,0)
    def mid(y):return -5+35*sin(y*.037-.43)+11*cos(y*.068+.44)+y*.072
    def width(y):return 10+2*sin(.09*y)
    def dot(x,y,z,r,i):g.quad([(x-r,y-r,z),(x+r,y-r,z),(x+r,y+r,z),(x-r,y+r,z)],i)
    for k in range(365):
        y=k+24
        g.quad([(mid(t)+s*width(t),t,0) for t,s in [(y,-1),(y,1),(y+1,1),(y+1,-1)]],4)
        for s in (-1,1):
            x=mid(y)+s*(width(y)+1)
            g.quad([(mid(t)+s*(width(t)+a),t,.25) for t,a in [(y,0),(y,3.8),(y+1,3.8),(y+1,0)]],3)
            if k%2==0:
                dot(x,y,.76,.213,12)
                for j in range(6):
                    a=x-s*rng.uniform(1,4.55)
                    g.quad([(a+u*.36,y+v*.12-j*.32,.12) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],rng.choice([13,5,7,5]))
            dot(x+s*1.35,y+rng.random(),.64,.123,rng.choice([9,11,15,7]))
    for y in [78,136,208,295]:
        cx=mid(y);r=width(y)+4.2
        g.box(cx,y,1.3,2*r,3.21,.39,3)
        for s in (-1,1):
            for i in range(-19,20):
                u=i/19;x=cx+r*u;z=2.15+3*u*u
                g.box(x,y+s*1.32,(1.6+z)/2,.041,.045,z-1.6,7)
                g.box(x,y+s*1.32,z,.155,.145,.165,9)
            g.box(cx+r*s,y,3.5,.7,3.6,5,6)
    for row in range(27):
        y=36+row*11.4
        for j in range(-21,22):
            x=j*10.8
            if abs(x-mid(y))<width(y)+10:continue
            if abs(x)>y*.95+5:continue
            z=rng.uniform(1,7)
            g.box(x,y,-.15,10.05,10.66,.47,1)
            for s in (-1,1):
                for i in range(7):
                    dot(x-4.82+1.4*i,y+s*5.21,.26,rng.uniform(.065,.19),rng.choice([7,13,9,7,11,12]))
                dot(x+s*5.13,y+1.1,.24,.21,8)
                dot(x+s*5.23,y-2.1,.24,.185,7)
                for i in (0,1):
                    a=x+s*2.35;b=y+(i-.5)*4.84
                    h=z*rng.uniform(.5,1.55)
                    if rng.random()<.056:h*=3.37
                    g.box(a,b,h*.5,4.05,4.03,h,rng.choice([0,2,1]))
                    g.box(a,b,h,4.16,4.11,.12,rng.choice([2,3,6]))
                    g.box(a+.15,b,h+.33,1.46,1.77,.57,1)
                    if h>8:dot(a,b,h+.87,.19,11)
                    for w in range(min(55,int(h*2.74))):
                        u=rng.choice([-1.4,-.49,.49,1.4]);v=rng.randint(0,int(h/.79))*.73+.19
                        if v>h:continue
                        c=rng.choice([7,7,8,7,13,9,7,3,13,10])
                        if w%2:
                            g.quad([(a+u+dx,b-2.038,v+dz) for dx,dz in [(-.22,0),(.22,0),(.22,.31),(-.22,.31)]],c)
                        else:
                            g.quad([(a-(2.038 if a>0 else -2.038),b+u+dx,v+dz) for dx,dz in [(-.23,0),(.23,0),(.23,.31),(-.23,.31)]],c)
    g.make('Gold thread',ms,river)
    river.location.y=385
