def rooftop():
    global gang,pip,bottles,brickset,garland,bulbs,confetti,cityroot,key,fill,rim,practical,brickMat
    rng=random.Random(434)
    brickset=empty('Parapet')
    mort=mat('Weathered mortar','937467',0,.86,2)
    brickMat=[mat('Fired clay '+str(i),c,0,.81,2.1) for i,c in enumerate(['813E35','984838','8B3F31','A75940','79322D'])]
    box('Joint',(0,.59,-.34),(22,2.6,.59),mort,brickset,.03)
    for i in range(-9,10):
        o=box('Coping',(i*1.22+.22,.50,-.19+rng.uniform(-.005,.0)),(1.195,2.44,.38),rng.choice(brickMat),brickset,.035)
        o.rotation_euler.z=rng.uniform(-.009,.009)
        box('Second row',(i*1.22-.35,.55,-.595),(1.187,2.405,.354),rng.choice(brickMat),brickset,.028)
    box('Roof',(0,20,-1.62),(31,39,.32),wire,brickset)
    box('Outside wall',(0,.2,-37),(23,1.56,72.7),brickMat[0],brickset)
    # Streamers, torn confetti and flecks of foil
    g=Batch()
    for i in range(330):
        x=rng.uniform(-6,6);y=rng.uniform(-.686,1.45);z=.005+rng.uniform(0,.009)
        if abs(x)<.57 and abs(y)<.5:continue
        d=rng.uniform(.012,.065);a=rng.random()*tau
        if i%6==0:star(g,x,y,z,d,a,i%5,5)
        else:g.quad([(x+d*(u*cos(a)-v*sin(a)),y+d*(u*sin(a)+v*cos(a)),z+u*u*.006) for u,v in [(-1,-.38),(1,-.38),(1,.38),(-1,.38)]],i%5)
    confetti=g.make('Confetti',[foil,cream,copper,teal2,gold],brickset)
    for x,y,a in [(-1.04,-.48,.65),(2.58,-.38,-1.1),(-3.23,-.33,1.4),(1.15,.42,1.8)]:
        g=Batch();ph=rng.random()*tau
        for j in range(58):
            for v in [-1,1]:
                t=j/57;u=6*pi*t+ph
                g.v.append((.59*t,.048*sin(u)+.016*v,.058+.049*cos(u)+.007*v))
            if j:g.f.append((2*j-2,2*j,2*j+1,2*j-1));g.idx.append(0)
        stream=g.make('Curly ribbon',foil,brickset,(x,y,0));stream.rotation_euler.z=a
    # A thin, uneven glass wall and a rolled bottle mouth
    bottles=[]
    for i,x in enumerate((1.32,3.123)):
        m=mat('Sea glass',['75B8AB','F6B96D'][i],.02,.185,0,.22)
        bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Transmission Weight'].default_value=.895;bs.inputs['IOR'].default_value=1.48
        p=empty('Soda',(x,.27+i*.21,.002),brickset);p.scale=(1,1,1-.06*i)
        lathe('Blown glass',[(0,.02),(.26,.02),(.322,.036),(.345,.08),(.346,.134),(.334,.191),(.334,.815),(.339,.9),(.327,.994),(.295,1.074),(.252,1.142),(.196,1.231),(.165,1.322),(.148,1.409),(.142,1.67),(.162,1.71),(.166,1.79),(.151,1.815),(.117,1.815),(.108,1.794),(.11,1.444),(.143,1.304),(.177,1.209),(.268,1.056),(.302,.975),(.303,.123),(.255,.108),(.001,.12)],m,p)
        for z in (.154,.189,.867,.903):band('Rib',z,.016,.346,m,p)
        for j in range(16):
            a=tau*j/16
            oval('Flute',(.328*sin(a),-.328*cos(a),.535),(.013,.013,.312),m,p,14)
        bottles.append(p)
    garland=empty('String lights')
    bulbs=[]
    def cord(t):return (t,2.91+.135*t,2.954+.06*(t-.05)**2-.22*sin(1.2*t))
    path('Cable',[cord(-9+.32*i) for i in range(59)],.019,wire,garland)
    for i in range(-7,8):
        x,y,z=cord(.64+1.69*i-(.59 if i==1 else 0));h=.563 if i==0 else .085+.068*rng.random()
        path('Drop',[(x,y,z),(x,y,z-h)],.018,wire,garland)
        p=empty('Lamp socket',(x,y,z-h),garland)
        lathe('Pendant',[(.094,-.126),(.092,-.041),(.032,0)],brass,p,n=24)
        band('Ring',-.112,.036,.101,wire,p)
        lathe('Pearl',[(.001,-.417),(.071,-.402),(.121,-.35),(.126,-.28),(.106,-.218),(.067,-.163),(.062,-.115)],pyro,p,n=32)
        bulbs.append(p)
        if -2<=i<=1:lamp('Bulb bounce',(x,y,z-h-.28),'FF912B',34,.22,parent=garland)
    gang=[]
    for i,(x,y,size,body,cap,angle) in enumerate([(0,0,1,teal,copper,.095),(-1.45,.266,1.135,mat('Vermilion','BC3030',0,.51,1),foil,.42),(-2.87,.48,1.062,mat('Mustard','E29A32',0,.51,1),mat('Cherry','AC1931',.26,.36,.53),.5),(-4.18,.68,1.165,mat('Mulberry','593C81',0,.51,1),mat('Sky blue','278AAA',.25,.36,.54),.55)]):
        gang.append(make_rocket(i,x,y,size,body,cap,angle))
    pip=gang[0]
    for b in gang[1:]:
        b.fuse.rotation_euler.z=1.46
        b.fuse.scale=(.59,.66,.824)
        b.fuse.location=(.43,.167,.537)
    key=lamp('Warm bounce',(-3.2,-4.65,4.35),'FFD095',362,3.3,(0,0,1.07))
    fill=lamp('Cool sky',(3.6,-2.62,3.91),'8EC8FF',216,4,(0,0,1))
    rim=lamp('Sodium rim',(1.13,2.04,3.53),'FF9D49',315,2,(-.03,0,1.1))
    lamp('High moon',(-4.56,2,5.63),'7FC5FF',397,3.1,(-2,0,1))
    practical=lamp('Candle',(.85,-.92,1.05),'FF852A',0,.18)
def skyline():
    global cityroot
    rng=random.Random(2333)
    cityroot=empty('Tower district')
    ms=[glow('Night concrete',c,1) for c in ('112344','203256','172342','332C43','274264','405177')]
    ms+=[glow('Window',c,p) for c,p in [('FFBC63',3.3),('FFD691',4.2),('FF9048',6.3),('91C9FF',2.4),('4579A5',1.45),('FCC475',.65),('6A668A',1),('FF5533',3),('FFCB78',14)]]
    b=Batch()
    for row in range(4):
        for j in range(-11,12):
            x=j*(5.6+row*2.7)+rng.uniform(-1,1);y=27+row*15+rng.uniform(-3,4)
            w=rng.uniform(3.84,5.4)*(1+row*.36);depth=w*.88
            h=rng.uniform(-1.1,4.1)+row*.83
            if (j+row*7)%7==1:h+=rng.uniform(1,5.6)
            if abs(x)<5 and h>3:h*=.57
            i=rng.choice([0,2,3,1]) if row==0 else rng.choice([1,4,5,2])
            b.box(x,y,h-12,w,depth,24,i)
            if rng.random()<.54:
                b.box(x,y,h+.18,w*.66,depth*.7,.42,i)
                b.box(x,y,h+.83,.057,.057,1.02,i)
                b.box(x,y,h+1.34,.12,.12,.13,13)
            if rng.random()<.37:
                b.box(x,y,h-.28,w+.02,depth+.03,.062,rng.choice([6,7,9]))
            n=rng.randint(7,11);pitch=w/(n+.45);dy=rng.uniform(.42,.73)*(1+row*.28)
            for k in range(min(25,int((h+12)/dy))):
                z=h-.71-k*dy
                wt=rng.uniform(.27,.77)
                for side in [0,1]:
                    for a in range(n):
                        if rng.random()>wt:continue
                        px=pitch*(a-(n-1)*.5)
                        idx=rng.choices([6,7,8,9,10,11,12,14],[18,10,9,9,12,21,17,4])[0]
                        sx=pitch*.52;sy=dy*.46
                        if side==0:
                            b.quad([(x+px+u*sx,y-depth/2-.011,z+v*sy) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],idx)
                        else:
                            b.quad([(x+(.5*w+.011)*(-1 if x>0 else 1),y+px*.88+u*sx*.83,z+v*sy) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],idx)
    for i in range(95):
        x=rng.uniform(-95,95);z=rng.uniform(1,43);r=rng.uniform(.063,.126)
        b.quad([(x+u*r,126,z+v*r) for u,v in [(0,-1),(1,0),(0,1),(-1,0)]],rng.choice([10,11,12]))
    ob=b.make('Lighted blocks',ms,cityroot)
    ob.visible_shadow=ob.visible_diffuse=False
    for x,y,z in [(4.43,30,7.145),]:
        t=empty('Midnight',(x,y,z),cityroot)
        box('Tower',(0,0,-6.5),(3.8,3.6,13),ms[2],t)
        for side in (-1,1):
            box('Limestone return',(1.806*side,-1.82,-6.5),(.103,.13,12.95),ms[5],t)
            box('Copper trim',(1.806*side,-1.89,-1.95),(.048,.06,3.79),ms[6],t)
        for j in range(5):
            box('Sill',(0,-1.83,-3.84-j*1.52),(3.81,.16,.12),ms[5],t)
            for x1 in range(-2,3):
                box('Clock tower light',(.577*x1,-1.82,-4.58-j*1.52),(.282,.072,.85),ms[11 if j%2 or x1==0 else 6],t)
        for i in range(3):box('Steps',(0,0,i*.53),(4.1-i*.82,3.93-i*.82,.49),ms[1],t)
        for i in range(3):box('Steps lit',(0,0,i*.53+.21),(4.11-i*.82,3.94-i*.82,.08),ms[6],t)
        lathe('Finial',[(1.026,1.29),(.32,2.6),(.07,4.21)],ms[2],t,n=8)
        oval('Red beacon',(0,0,4.26),.091,ms[13],t,12)
        oval('Clock',(0,-1.82,-2.15),(1.35,.13,1.35),ms[11],t)
        for j in range(12):
            a=tau*j/12
            tick=box('Index',(1.091*sin(a),-1.947,-2.15+1.091*cos(a)),(.139,.08,.31),ms[2],t)
            tick.rotation_euler.y=a
        path('Almost midnight',[(-.135,-2,-1.18),(0,-2,-2.15),(.043,-2,-1.35)],.119,ms[2],t,False)
