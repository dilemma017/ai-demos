from core import *
# Negative Y is house centre. Each setup is defined by a point, gate width, azimuth, elevation, roll and lens.
legacy=[
(0,'The survivors',(0,-.04,1.42,8.52,-12,9.5,-1,64),(0,0,1.63,6.35,1,6.3,0,73)),
(149,'Crown to crown',(0,0,2.38,4.92,9,4,0,77),(0,0,2.338,3.98,-1,2.9,-1,76)),
(190,'Everyone rises',(0,0,1.35,9.41,-5,14,-4,45),(0,.22,1.08,13.07,15,34,2,49)),
(278,'Ivory deploys',(-2.39,-.07,1.074,2.868,34,8,-8,68),(-2.32,-.06,1.253,3.16,22,10,-3,72)),
(309,'Glass answers',(2.28,-.04,1.2,2.95,-28,14,7,67),(2.32,0,1.28,3.46,-36,7,3,68)),
(344,'Draw',(0,-.028,.642,6.44,-7,7,-1,62),(0,0,1.575,7.83,6,9,1,56)),
(430,'First bind',(0,-.03,1.53,7.67,7,10,1,61),(.021,0,1.814,5.896,19,12,2,68)),
(494,'Twin cuts',(.032,.15,1.17,6.105,18,28,5,50),(0,.24,.867,5.718,-13,15,-5,55)),
(551,'A feint',(0,-.31,1.42,6.492,-18,35,-5,54),(-.42,-.22,1.528,5.57,-7,14,1,62)),
(619,'A borrowed spear',(.443,.035,1.281,6.76,-12,12,1,56),(0,-.01,1.42,7.512,8,7,-1,66)),
(692,'Catch',(-.948,-.30,1.831,4.953,20,7,5,67),(-.99,-.29,1.79,4.518,7,11,0,64)),
(739,'Knight overhead',(.034,-.2,1.50,7.061,4,11,-3,54),(-.885,-.36,1.484,6.666,-21,5,6,61)),
(809,'An exact answer',(.012,-.072,1.453,6.412,14,9,1,62),(.261,-.211,1.646,5.622,-12,14,-3,65)),
(870,'A hairs breadth',(0,0,1.615,6.745,-12,11,-3,58),(0,0,1.557,6.224,346,10,-2,56)),
(1065,'Return at speed',(0,.015,1.592,6.12,-14,8,-2,59),(-.06,.02,1.497,5.873,1,14,1,63)),
(1121,'Broken crowns',(-.057,-.22,1.514,5.747,17,14,0,62),(0,.0,1.56,6.762,-3,8,-1,48)),
(1179,'Two far corners',(0,.12,.87,17.093,-1,44,0,54),(0,.19,.99,20.07,3,49,1,64)),
(1260,'One last charge',(0,0,1.4,17.985,2,5,1,69),(0,0,1.481,6.48,-4,7,0,61)),
(1318,'Mutual check',(0,0,1.59,6.559,-4,8,-1,72),(0,0,1.795,5.63,-1,4,0,77)),
(1393,'Hold your breath',(0,0,1.952,4.194,-1,3,0,91),(0,0,1.978,4.092,2,3.2,0,94)),
(1440,'Collection',(0,0,1.62,6.684,7,10,0,60),(0,.0,1.313,7.714,-8,17,-2,54)),
(1532,'In the same box',(0,.023,1.524,7.498,12,51,2,56),(0,.116,.614,6.565,3,62,0,55)),
(1595,'Close the book',(.0,.062,.605,6.703,3,62,0,55),(.0,-.018,.788,7.283,0,37,0,65))]
legacyCuts=[k[0] for k in legacy]+[1680]
oldproofs=[0,121,180,228,302,336,368,419,480,510,540,570,600,660,720,780,840,895,928,977,1034,1080,1110,1140,1170,1215,1294,1320,1419,1479,1516,1556,1596,1649,1676]
def oldshot(f):return min(len(legacy)-1,max(0,bisect_right(legacyCuts,f)-1))
def inherited(f):
    i=oldshot(f)
    beg,key,a,b=legacy[i]
    u=t01(f,beg,legacyCuts[i+1])
    v=.48*u+.52*sm(u)
    x,y,z,w,az,el,r,mm=mix(a,b,v)
    if i==0:
        w=8.37-.782*v-1.071*step(f,89,150)
    if i==1:
        w+=1.36*step(f,182,196)
    if i==2:
        w=10.14+4.46*step(f,190,249)-.79*step(f,253,278)
    if i==5:
        z=lerp(.908,1.66,step(f,361,417))
        el+=15.39*(1-step(f,364,402))
        w+=.519*(1-step(f,367,410))
        az=lerp(11,5,v)
    if i==6:w+=.45-.17*bump(f,464,480,488);z-=.107;az=3+4*v
    if i==7:
        if f<522:
            w=5.23-.37*u;el=23+4*u;az=-17+20*u;x=.083;y=-.45;z=1.047
        else:
            w=4.736+.347*u;el=55-8*u;az=28-15*u;x=-.169;y=.563;z=.93
    if i==8:w+=.72;z+=.085
    if i==10:w+=.54;z-=.11
    if i==12:w+=.912;z-=.025
    if i==14 or i==15:w+=.693;z+=.061
    if i==8:x-=.38*bump(f,588,604,620)
    if i==9:
        x+=.206*bump(f,618,643,670);w+=.858;z+=.16
        el+=13.8*(1-step(f,657,688));az+=19.3*(1-step(f,654,691))
    if i==11:
        x-=.015*step(f,757,790);z+=.65*bump(f,750,784,808);w+=1.22
        el+=18.4*(1-step(f,750,777));az+=16.3*(1-step(f,747,785))
    if i==13:
        # Clear the axis quickly and hold the reverse low enough to see the daylight between the edges.
        az=lerp(-12,346,u+.051*sin(2*pi*u)+.033*sin(u*pi))
        b1=abs(sin(radians(az)))**2.5
        el=10+43*b1+3*sin(u*pi)
        w=7.49-.904*sin(u*pi)**3+2.61*b1
        z=1.614-.019*sin(u*pi);r=-1+4*sin(2*pi*u)
    if i==16:w=13.52+7.97*step(f,1178,1196)-1.12*step(f,1231,1260)
    if i==17:w=2*abs(oldbody(f,0)[0][0])+3.77;el=lerp(11,7,u);mm=lerp(49,62,u)
    if i==20:z+=.475*oldbody(f,0)[0][2]+.32;w+=.98;az=3-17*u
    if i==21:
        z+=3.08*(1-step(f,1532,1590))+.608*bump(f,1532,1557,1590)
        w+=1.11+.42*bump(f,1533,1558,1582)
        y+=.35*bump(f,1535,1557,1581)-.067+.397*(1-step(f,1554,1584))
        z+=.17*(1-step(f,1555,1587))
    if i==22:
        w+=1.17+.54*sin(u*pi)-.198*(1-v);z+=.19-.181*(1-v);y-=.013*(1-v)
        el+=3.82*sin(u*pi)
    # Restrained recoil is causal, never a loop on an otherwise stationary camera.
    for k,g in [(180,.115),(270,.052),(300,.026),(330,.03),(420,.026),(480,.053),(510,.07),(540,.067),(600,.075),(660,.033),(720,.053),(750,.046),(840,.065),(1080,.05),(1110,.066),(1140,.066),(1170,.134),(1200,.08),(1665,.024)]:
        d=f-k
        if d>=0 and d<16:
            kick=sin(d*.98)*exp(-d*.26)*g
            x+=kick*.32;z+=kick;r+=kick*4
    az,el,r=map(radians,(az,el,r))
    aim=V((x,y,z))
    offset=V((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
    distance=w*mm/36
    return aim+offset*distance,(-offset).to_track_quat('-Z','Y')@Quaternion((0,0,1),r),mm,distance

# A gate is a point to look at, a physical width, azimuth, elevation, roll and lens.
# Re-use established camera paths only where the local gesture has not changed.
setups=[
(0,'The refusal',(0,-.05,1.92,8.361,-6,9,-2,61),(0,-.06,1.575,7.901,3,7,0,66)),
(50,'Rush',(0,-.02,1.67,7.36,5,8,1,65),(0,0,1.777,6.14,0,4,0,68)),
(67,'Collision',None,None),(85,'The field rises',None,None),
(107,'Past the lens',(0,0,1.572,8.84,-7,-4,-2,49),(0,-.008,1.505,7.65,1,-5,2,47)),
(125,'Draw',None,None),(140,'First bind',None,None),(179,'Rook one',None,None),(201,'Rook two',None,None),
(219,'The outside line',None,None),(265,'A borrowed spear',None,None),(309,'Catch',None,None),
(349,'Overhead',None,None),
(376,'The duck',(-.795,-.72,2.253,8.756,8,4,-3,58),(-1.68,-1.367,2.249,8.429,2,4,3,53)),
(393,'The knight turns',(-2.371,-1.707,1.053,7.66,-45,79,0,61),(-2.482,-1.737,1.16,7.849,-45,78,0,64)),
(426,'The second step',(-3.424,-1.584,1.508,6.105,-51,13,3,64),(-3.644,-1.325,1.507,6.312,-31,10,-1,65)),
(453,'An answer',(0,0,0,9.45,-1,17,0,58),(0,0,0,5.78,14,9,2,68)),
(486,'Watch the hilt',(0,0,0,6.57,-1,12,-4,45),(0,0,0,5.28,24,17,1,55)),
(531,'Unarmed',(0,0,0,9.23,1,35,-1,54),(0,0,0,7.75,-12,18,0,56)),
(570,'Second cut',(0,0,0,7.59,14,11,3,56),(0,0,0,6.991,-2,21,-2,60)),
(614,'Run out of board',(0,0,0,7.51,13,26,-4,50),(0,0,0,6.93,6,13,2,57)),
(649,'The trap',(7.69,-.598,.65,4.59,18,26,-4,63),(7.771,-.431,.819,3.862,3,11,1,70)),
(667,'The concession',(5.971,-.06,1.578,7.681,-10,11,1,58),(6.912,-.11,1.546,8.071,4,9,0,60)),
(734,'The brace',(8.942,-.372,1.348,5.81,17,12,2,67),(9.215,-.387,1.035,5.38,8,7,-4,61)),
(769,'Back from the brink',(0,0,0,9.02,5,18,-2,51),(0,0,0,6.903,6,11,2,57)),
(819,'Hairline',None,None),(950,'Return at speed',None,None),(996,'Broken crowns',None,None),
(1044,'Two far corners',None,None),(1100,'One last charge',None,None),(1139,'Mutual check',None,None),
(1170,'Still life',(0,-.011,1.953,4.214,-1,3,0,91),(0,0,1.965,4.05,2,4,0,94)),
(1203,'The fault',(0,-.375,.571,6.64,-15,47,3,51),(0,0,.37,24.73,4,66,-2,61)),
(1249,'Collection',None,None),(1318,'In the same box',None,None),(1370,'Lid',None,None),
(1448,'Still fighting',(.026,-.175,.828,8.277,-6,26,.1,65),(0,-.544,1.085,7.842,1,16,0,69)),
(1519,'Enough',(.01,-1.06,1.081,7.212,1,13,0,65),(.01,-.58,1.321,7.103,3,16,0,68))]
allcuts=[k[0] for k in setups]+[FRAMES]
proofs=[0,12,15,28,44,58,75,97,116,122,130,165,195,210,239,255,285,330,360,387,405,420,435,480,493,510,525,555,588,600,645,656,678,718,740,750,767,780,810,834,856,885,925,960,990,1005,1035,1065,1126,1140,1182,1209,1221,1240,1265,1294,1330,1366,1380,1410,1427,1463,1474,1489,1502,1522,1530,1555]
def shotid(f):return min(len(setups)-1,max(0,bisect_right(allcuts,f)-1))
# Bind custom event shots to the same gesture, including the terminal splice.
maps={67:(149,189.99),85:(190,249.85),125:(355,429.99),140:(430,493.99),
179:(494,521.99),201:(522,550.99),219:(551,618.99),265:(619,691.99),309:(692,738.99),349:(739,777.99),
819:(870,1064.99),950:(1065,1120.99),996:(1121,1178.99),1044:(1179,1259.99),1100:(1260,1317.99),1139:(1318,1392.99)}
def lens(f):
    i=shotid(f)
    beg,key,a,b=setups[i]
    end=allcuts[i+1];u=t01(f,beg,end)
    if a==None:
        t=old(f)
        if beg in maps:
            c,d=maps[beg]
            t=min(d,max(c,t))
            if beg in (67,85,125,819,1139):t=lerp(c,d,u)
            if beg==67:t=lerp(162,180,(f-67)/8) if f<75 else f+105
            if beg==85:t=lerp(190,251,u)
        if beg==1370:t=min(t,1679.98)
        if beg==1249:
            p,q,m,d=inherited(t)
            v=gap(where(f))*(1-step(where(f),1633,1665))
            p+=q@V((0,0,1.61*v))
            return p,q,m,d+1.61*v
        return inherited(t)
    v=u*.59+sm(u)*.41
    x,y,z,w,az,el,r,mm=mix(a,b,v)
    if beg==0:
        w=8.24+2.82*step(f,-2,15)-3.835*step(f,21,49)
        z=1.86-.65*step(f,0,15)+.43*step(f,21,39)
        el=lerp(14,7,v);az=lerp(-1.2,3,v);r=lerp(-.34,0,v)
    if beg==426:
        z+=.14;w+=.39
    if beg in (453,531,570,614,769):
        x1,y1,h1=body(f,0)[0];x2,y2,h2=body(f,1)[0]
        x=(x1+x2)/2;y=(y1+y2)/2;z=1.506
        if beg==453:w=x2-x1+2.99;z+=.163
        if beg==531:
            z=1.514-.262*step(f,541,555);x+=.18
            w=x2-x1+3.63
        if beg==570:z-=.094;w+=.269;x+=.31
        if beg==614:x+=.277;w+=.46
        if beg==769:
            w=x2-x1+4.74-1.42*step(f,781,809)+.92*(1-step(f,783,799))
            x+=1.36*(1-step(f,776,794))
            z+=.115*bump(f,771,784,806)+.11*step(f,799,810);w+=.12*step(f,799,810)
    if beg==486:
        x,y,z=spline([(636,1.192,-1.019,1.982),(645,3.376,-1.46,2.011),(660,5.026,-1.37,.917),(679,6.386,-1.18,.71),(698,7.063,-.833,.749)],where(f))
        w-=.498*step(f,513,530);el+=12*step(f,495,519)
        az=-34+57*step(f,495,526);el+=7*(1-step(f,501,518))
        w+=.69*bump(f,486,495,513)
    if beg==667:
        x+=.203*step(f,692,731)
        w+=.673*step(f,692,734)
        z-=.26*step(f,699,734)
    if beg==1170:w+=.32;z+=.07
    if beg==1448:
        # A low look through the latch keeps the last pair of points in view.
        q=step(f,1484,1503)
        y-=.843*q;z+=.013*q
        w-=.64*q
    if beg==1519:
        q=step(f,1519,1532)
        y=-1.06+.48*q
        z=1.081+.24*q
    if beg==1203:
        w=7.587+17.39*step(f,1203,1233)-.7*step(f,1238,1249)
        az=lerp(-17,5,step(f,1203,1247))
        el=lerp(45,74,step(f,1203,1235))
    for k,g in [(15,.045),(45,.041),(405,.062),(435,.085),(480,.069),(510,.026),(525,.033),(555,.047),(600,.072),(660,.029),(750,.053),(780,.058),(810,.085),(1215,.139),(1245,.069),(1470,.031),(1485,.026),(1500,.032),(1530,.018)]:
        d=f-k
        if 0<=d<17:
            kick=sin(d*.98)*exp(-d*.26)*g
            x+=kick*.32;z+=kick;r+=kick*4
    az,el,r=map(radians,(az,el,r))
    offset=V((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
    distance=w*mm/36
    return V((x,y,z))+offset*distance,(-offset).to_track_quat('-Z','Y')@Quaternion((0,0,1),r),mm,distance
def makecam():
    cam=bpy.data.cameras.new('Anamorphic close focus')
    c=bpy.data.objects.new('Lens',cam);scene.collection.objects.link(c);scene.camera=c
    cam.sensor_width=36;cam.clip_start=.08;cam.clip_end=160
    cam.dof.aperture_blades=9;cam.dof.aperture_rotation=.27
    return c
def point(c,f):
    p,q,m,d=lens(f);moveq(c,p,q);c.data.lens=m
    if f>=1448:
        d-=1.15*(1-step(f,1520,1530))
    c.data.dof.focus_distance=d;c.data.dof.aperture_fstop=(.378 if shotid(f) in [1,2,5,6,21,30,31] else .536 if shotid(f) not in [14,17,32,37] else .71)
