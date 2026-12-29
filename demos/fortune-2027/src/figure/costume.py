"""The original painted wood serves as camera-projected albedo. Every hinge
turns in space. The carved surface, full neck, turban, eyes, eyelids and pendants
have their own depth; nothing in this rig scales the face per frame."""
waist=V((1450,-790,-135))
joint=V((1438,-370,-107))
spine=obj('01. Brass torso pivot')
cranium=obj('02. Head ball joint',None,spine)
def H(x,y,z):
    return V((x,-y,z))-joint
def B(x,y,z):
    return V((x,-y,z))-waist
def g(x,y,m,n,a,b):return exp(-((x-m)/a)**2-((y-n)/b)**2)
def zface(x,y):
    # Local centre line has 10 degrees of natural tilt.
    u=(x-1426)*.982-(y-238)*.19
    v=(x-1426)*.19+(y-238)*.982
    v+=238
    z=119*sqrt(max(.008,1-(u/122)**2-((v-240)/188)**2))
    z+=6*g(u,v,0,180,85,62)
    for i in (-1,1):
        z-=11*g(u,v,i*53,237,33,19)
        z+=7*g(u,v,i*50,206,35,16)+9*g(u,v,i*57,277,36,32)
    z+=21*g(u,v,0,258,14,39)+31*g(u,v,0,290,18,14)
    z+=10*g(u,v,20,295,9,10)+10*g(u,v,-20,295,9,10)
    z+=15*g(u,v,0,335,50,43)+5*g(u,v,0,334,30,7)+8*g(u,v,0,346,26,6)
    z+=23*g(u,v,0,378,42,29)
    return z-112
def skin(x,y):return H(x,y,zface(x,y))
# Explicit jawline, cheek, ears and brow silhouette.
bounds=[(108,1394,1434),(132,1378,1453),(152,1359,1478),(164,1340,1504),
(180,1324,1523),(201,1320,1524),(220,1324,1528),(242,1326,1534),(268,1329,1540),
(292,1337,1541),(309,1343,1539),(327,1351,1534),(347,1365,1523),(365,1382,1506),
(381,1407,1487),(392,1431,1471),(398,1446,1460),(399,1451,1457)]
def span(bounds,v):
    y=bounds[0][0]+v*(bounds[-1][0]-bounds[0][0])
    l=interp(y,[(t,a) for t,a,b in bounds]);r=interp(y,[(t,b) for t,a,b in bounds])
    return y,l,r
def head(u,v):
    y,a,b=span(bounds,v);x=a+u*(b-a)
    return skin(x,y),(x,y)
face=grid('Hand-painted face',124,146,head,skinPhoto,cranium)
# Return into the carved block at the jaw and temples.
edge=[]
for side in [0,1]:
    def sidepatch(u,v):
        y,a,b=span(bounds,v)
        x=b if side else a
        co=skin(x,y)
        co.z-=u*58
        co.x+=(-1 if side else 1)*u*min(28,(b-a)*.15)
        co.y+=u**1.5*max(0,(y-320)*.28)
        return co,(x+(-1 if side else 1)*(1+u*7),y-6*u)
    grid('Curve under jaw',6,140,sidepatch,skinPhoto,cranium,True,bool(side))
# A solid carved skull with longer black ringlets behind the ears.
ball('Hair under cap',H(1427,221,-154),(147,171,101),ebony,cranium)
ball('Nape',H(1431,328,-184),(142,137,80),ebony,cranium)
def locks(left):
    if left:
        k=[(97,1291,1399),(143,1265,1397),(162,1255,1386),(183,1252,1364),
           (208,1257,1332),(230,1259,1325),(270,1250,1325),(292,1250,1331),
           (319,1254,1336),(342,1250,1330),(361,1255,1321),(400,1257,1311),
           (423,1243,1364),(445,1248,1351),(463,1258,1330),(478,1278,1303)]
    else:
        k=[(107,1417,1542),(146,1421,1566),(164,1448,1576),(176,1475,1580),(190,1504,1578),
           (209,1520,1583),(234,1529,1594),(259,1537,1595),(278,1542,1591),
           (298,1547,1589),(321,1571,1587),(345,1582,1588),(371,1582,1590),
           (394,1541,1590),(429,1535,1588),(460,1549,1586),(470,1564,1582)]
    def val(u,v):
        y,a,b=span(k,v);x=a+(b-a)*u
        if left:
            side=interp(y,[(97,1270),(180,1250),(232,1260),(266,1256),(282,1262),(294,1252),(321,1255),
                 (346,1250),(395,1263),(410,1255),(428,1243),(443,1246),(459,1256),(470,1255),(478,1283)])
            center=interp(y,[(97,1403),(135,1406),(164,1390),(184,1366),(208,1334),(233,1328),(262,1330),(300,1342),(323,1350),(368,1381),(395,1380),(440,1370),(470,1345),(478,1319)])
            xx=side+(center-side)*u
            if y>301 and y<423:
                # Take the unadorned wave of hair beneath the physical earring.
                x=side+(min(b,1302)-side)*(.51-.46*cos(u*3.7))
                x=min(x,1298)
        else:
            side=interp(y,[(107,1560),(182,1582),(214,1581),(236,1597),(262,1600),(294,1589),(343,1595),(391,1594),(436,1593),(463,1582),(470,1570)])
            center=interp(y,[(107,1415),(136,1418),(152,1433),(175,1466),(191,1502),(204,1518),(224,1527),(254,1534),(285,1539),(324,1535),(371,1507),(399,1511),(427,1519),(457,1540),(470,1555)])
            xx=center+(side-center)*u
            if 275<=y<=405:
                x=1543+42*u
                yUV=407+40*(y-275)/130
                x=max(x,1540)
        z=-86+48*sin(u*pi)**.65+9*sin(6*u+sin(y/14))-max(0,(y-307)*.40)
        if y<222:z+=(222-y)*.47
        if (u>.82 if left else u<.18) and y<318:
            z=max(z,zface(xx,y)+.4+4*sin(u*pi))
        if not left and 256<y<275:
            x=1537+48*u;yUV=245+(y-256)*.82
        if not left and 265<=y<=409:
            x=1545+39*u;yUV=408+37*(y-265)/144
        if not left and 235<=y<265:
            x=1539+51*u;yUV=233+(y-235)*1.17
        if not left and y>=265 and y<268: x=1544+44*u;yUV=416
        if not left and y>=229:
            # One continuous lock of the original black waves from temple to nape.
            if y>=255:
                x=1544+38*u
                yUV=402+42*(.5+.5*cos((y-255)*pi/54))
            elif y>237:
                x=1537+51*u
                yUV=232+(y-237)*1.3
        return H(xx,y,z),(min(x,1587),locals().get('yUV',y))
    hair=grid('Ringlets',45,112,val,hairPhoto,cranium)
    # Discontinuous texture islands. Never interpolate through gold earring pixels.
    if not left:
        uv=hair.data.uv_layers.active.data
        for pol in hair.data.polygons:
            row=[uv[i] for i in pol.loop_indices]
            if max(t.uv.y for t in row)-min(t.uv.y for t in row)>.06:
                for t in row:
                    if t.uv.y<.64:t.uv.y=1-255/941
locks(True);locks(False)
# Crown. Cap cloth is continuous over the top of the original camera framing.
hem=[(1220,170),(1231,220),(1248,247),(1250,273),(1257,273),(1263,249),(1276,240),(1293,222),(1306,209),(1327,201),(1340,188),(1360,171),(1373,157),(1390,148),(1406,129),(1420,129),(1440,146),(1472,154),(1494,163),(1528,179),(1551,195),(1579,211),(1589,216),(1594,185),(1604,137)]
crownMat=mat('Satin shadows','082f38',.17,.54,55,.32)

def headdress(u,v):
    # Polar silhouette. Silk over the crown extends down the far side.
    x=1226+376*(.5-.5*cos(u*pi))
    k=sin(u*pi)
    edge=hermite(x,[(1226,203),(1232,226),(1246,249)]+hem[3:-1]+[(1598,178),(1602,141)])
    top=187-277*k-.16*(x-1400)
    y=top+v*(edge-top)
    tx=clamp(x,1251,1575)
    tip=hermite(tx,[(1228,141),(1236,98),(1249,77),(1265,46),(1290,25),(1310,2),(1350,-39),(1420,-62),(1493,-21),(1522,2),(1551,36),(1570,65),(1580,81),(1593,106),(1603,139)])
    if y<0:
        tx=1406+(tx-1406)*(1-.001*abs(y))
        yc=abs(y)*(.51-.34*(1-ease((abs(x-1407)-27)/30)))
    else:yc=y
    if tip>0 and yc<tip+6:yc=tip+6+(tip+6-y)*.51
    # The return of the silk carries neither the front jewel nor the painted fringe.
    w=sqrt(max(0,(1-((x-1414)/191)**2)))
    z=-140+185*w*sqrt(max(.0,1.0-((y-124)/234)**2))
    z+=6*sin((y+abs(x-1407)*.55)*.067)+4*cos((y-abs(x-1407)*.55)*.1)
    z+=24*g(x,y,1407,64,33,44)
    if x<1251:tx=1251+(1251-x)*.56
    if x>1575:tx=1575-(x-1575)*.8
    return H(x,y,z),(tx,min(abs(yc),interp(tx,hem)-4))
cap=grid('Pleated silk',152,103,headdress,turbanPhoto,cranium)
# Detached pendants follow gravity and the lateral cam acceleration.
earrings=[]
for side,x,y,z in [(-1,1336,325,-29),(1,1547,298,-30)]:
    tip=H(x,y,z)
    ear=obj('Cradle pivot',None,cranium)
    ear.location=tip
    ball('Stud',(0,0,0),(6,7,5),gold,ear)
    ball('Stud ruby',(0,1,4),(3.4,4,2),wine,ear)
    ring('Small loop',(0,-7,0),4,7,1.3,yellow,ear)
    def loopfn(u,v):
        a=u*tau;t=v*tau
        thick=3.0+5.1*(.5-.5*cos(a))
        return (sin(a)*(25+thick*cos(t)),(37+thick*cos(t))*cos(a)-47,thick*sin(t))
    grid('Hammered drop hoop',72,18,loopfn,gold,ear,False,True)
    wire('Hammered edge',[(sin(a)*(26+1.6*cos(a)),(37+1.5*cos(a))*cos(a)-47,2+4*(.5-.5*cos(a))) for a in [tau*i/70 for i in range(70)]],.65,yellow,ear,True)
    earrings.append((side,ear))

# Fitted neck, turning in the same socket as the head.
def neck(u,v):
    a=pi*(u-.5)*1.32
    y=307+v*191
    w=76+15*(1-ease((y-335)/65))+25*ease((y-446)/59)
    x=1448+w*sin(a);z=-127+cos(a)*(w*.99)
    tx=1448+sin(a)*68
    ty=interp(y,[(307,401),(370,407),(410,418),(444,444),(498,474)])
    if v>.74:ty=min(ty,442+20*cos(a)**2)
    return B(x,y,z),(tx,ty)
neckMat=photo('Shaded painted neck',.48,.29,.067,.4)
neckObj=grid('Carved neck',68,30,neck,neckMat,spine)
# Braid, pendant and velvet bodice on a fully shaped torso.
def top(x):return interp(x,[(1230,571),(1241,491),(1256,481),(1298,478),(1312,480),(1349,462),(1366,440),(1382,425),(1419,422),(1510,420),(1532,442),(1541,460),(1574,476),(1597,467),(1634,484),(1665,552)])
def dress(u,v):
    x=1213+456*u
    bot=891
    xx=x
    l=top(x)
    y=l+v*(bot-l)
    z=-104+125*sqrt(max(.012,1-((x-1446)/241)**2))-43*ease((y-687)/89)
    z+=27*g(x,y,1360,656,96,60)+18*g(x,y,1560,649,73,71)+12*g(x,y,1486,577,29,39)
    z-=52*(1-ease((y-422)/99))
    if x>=1588:xx=1588-(x-1588)*.155
    z-=54*ease((x-1570)/51)*(1-ease((y-561)/80))
    if x<=1251:xx=1252+(1251-x)*.47
    lim=interp(xx,[(1210,693),(1290,714),(1362,741),(1400,759),(1500,814),(1600,813)])
    yy=y if y<=lim else lim-.55*(y-lim)
    return B(x,y,z),(xx,yy)
dressObj=grid('Royal claret dress',139,86,dress,clothPhoto,spine)
ball('Bodice backing',B(1458,673,-149),(221,182,117),shadow,spine)


# Neck collar hides the original timber pivot where the head meets the dress.
def neckline(a,h=0,extra=0):
    return B(1448+(83+extra)*sin(a),416+7.5*cos(a)+h,-93+(114+extra)*cos(a))
def ribbon(u,v):
    return neckline((u-.5)*pi*1.1,14*(v-.5))
grid('Silk throat ribbon',54,4,ribbon,jade,spine,False)
for dy,w in [(-7.3,1.73),(7.2,1.48)]:
    wire('Twisted thread',[neckline((u/56-.5)*pi*1.16,dy,1) for u in range(57)],w,gold,spine)
for j in range(-13,14):
    a=j*.106
    ball('Knot',neckline(a,.1,1.7),(1.6,1.6,1.6),yellow,spine,N=10)
for w,h,d,m0 in [(13,15,2,gold),(10.2,12.6,5,bronze),(9,11.1,6.6,yellow),(7.0,9.3,8.5,wine)]:
    ball('Collar cabochon',neckline(.08,1.4,d),(w,h,3.8),m0,spine)

# A rolled band across the top and the far side of the headdress.
# A shallow, fabric-clad shell behind the leading fold stops any see-through.
def caprear(u,v):
    a=pi*(u-.5);k=cos(a)
    x=1412+169*sin(a);y=127-238*k+v*66
    z=-143+124*k+10*sin(pi*v)+3.6*sin(v*4*pi+.4*a)
    tx=1322+38*sin(4*a+v*.45)
    ty=86+.34*(1322-tx)+38*v-18*k
    return H(x,y,z),(tx,ty)
grid('Inner wrap',108,44,caprear,turbanPhoto,cranium)
def fold(u,v):
    a=pi*(u-.5);k=cos(a)
    x=1412+166*sin(a)
    y=119-249*k+(83+11*cos(5*a))*v+4*sin(5*a)
    z=-102+154*k+13*sin(pi*v)+5.7*sin(5*pi*v)
    # Use continuous silk from the side of the turban, away from the ornament.
    tx=1323+36*sin(4.3*a)+5*cos(2*pi*v)
    ty=67+.29*(1322-tx)+49*v-10*k
    return H(x,y,z),(tx,ty)
grid('Peacock silk crown',122,30,fold,turbanPhoto,cranium)

# Facial cams lift the carved mouth corners, the cheek volumes and one brow.
# Displacements are expressed in object-space millimetres on the sculpt.
face0=np.empty((len(face.data.vertices),3),dtype=np.float32)
face.data.vertices.foreach_get('co',face0.ravel())
pxx=face0[:,0]+joint.x;pyy=-face0[:,1]-joint.y
def softpatch(x,y,sx,sy):
    return np.exp(-((pxx-x)/sx)**2-((pyy-y)/sy)**2)
def deltas(x,y,z):return np.array([x,y,z],dtype=np.float32).T.copy()
qleft=softpatch(1408,333,17,15);qright=softpatch(1486,317,21,17)
cheeks=softpatch(1500,289,23,21)+softpatch(1371,302,22,22)
smile=deltas(-3.2*qleft+3.2*qright,5.2*qleft+6*qright+1.6*cheeks,3.8*cheeks-1.6*(qleft+qright))
brow0=softpatch(1360,210,29,11)
brow1=softpatch(1467,196,31,11)
arch=deltas(.35*brow0,4*brow0+5.9*brow1,1*brow0+2*brow1)
def expression(f):
    archv=hermite(f,[(0,.15),(7,.48),(17,-.30),(48,-.4),(87,.1),(98,.57),(113,.09),
       (127,1.05),(138,.68),(158,.31),(178,.92),(201,.24),(227,.12),(243,-.14),(295,-.24),
       (311,.61),(336,.24),(360,.15)])
    smilev=hermite(f,[(0,-.08),(9,-.08),(30,-.56),(54,-.58),(92,-.34),(112,-.44),
       (127,.17),(159,.61),(181,1.05),(203,.85),(231,.36),(252,-.33),(293,-.51),(318,.47),
       (331,.61),(345,.15),(360,-.08)])
    setverts(face,face0+smile*smilev+arch*archv)
