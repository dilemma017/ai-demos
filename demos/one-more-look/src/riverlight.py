# Extend the timed 3D vista with warm boulevards, tower crowns and moving lights.
def middle(y):return -5+35*sin(y*.037-.43)+11*cos(y*.068+.44)+y*.072
def widthAt(y):return 10+2*sin(.09*y)
def dot2(g,x,y,z,r,i,sy=1.0):g.quad([(x-r,y-sy*r,z),(x+r,y-sy*r,z),(x+r,y+sy*r,z),(x-r,y+sy*r,z)],i)
def build_riverlight():
    global branches,moving,traffic,lightcar
    rng=random.Random(13751)
    base=next(ob for ob in river.children if ob.name.startswith('Gold thread'))
    ms=list(base.data.materials)
    # The city has a warm heart, with cold blue streets near the water.
    for j,c,power in [(0,'101C34',1),(1,'1A2642',1),(2,'19203D',1),(3,'725058',1),(4,'0D3452',1),(5,'388994',1),(6,'50435A',1),(7,'FF9430',2.5),(8,'FFB440',7.4),(9,'FFD36D',9.2),(10,'7FE9F3',2.2),(11,'FF6A26',3.31),(12,'FFB137',22),(13,'FD8539',1.8)]:
        node=ms[j].node_tree.nodes.get('Emission')
        node.inputs[0].default_value=(*col(c),1);node.inputs[1].default_value=power
    branches=[glow('Strand',h,n) for h,n in [('FFAF39',9.0),('FFC348',17),('F69C36',2.38),('F67735',1),('DB4A1A',3.2),('FFE09F',16),('293652',1),('534462',1),('432C3D',1),('231D32',1),('FFDF83',3.35),('ED7315',.51),('6EF6FF',3.51),('326677',1),('14546A',1),('F79C3D',.24)]]
    lamps=Batch();decor=Batch();traffic=[]
    for i in range(430):
        y=36+i*.599
        for sign in (-1,1):
            x=middle(y)+sign*(widthAt(y)+1)
            r=.243+.053*sin(y*.57)
            dot2(lamps,x,y,.862,r,1 if i%7 else 5,.85)
            if not i%20:dot2(lamps,x,y,1.08,.379,5 if sign==1 else 0)
            for _ in range(5):
                s=rng.uniform(.064,.269)
                dot2(lamps,x-sign*(1.189+rng.random()**2*5.87),y+rng.uniform(-.22,.22),rng.uniform(.173,.219),s,rng.choice([2,3,11,11,15,2,13,14]),.33)
    # On one bridge, a single streetlamp dips beneath the row, just like his bulb.
    for yy in (78,136,208,295):
        x=middle(yy);a=widthAt(yy)+4.2
        for sign in (-1,1):
            for j in range(47):
                u=j/23-1;xx=x+u*a
                z=2.12+3*u*u
                dot2(lamps,xx,yy+1.35*sign,z,.138,0 if j%4 else 5)
                if j%2==0:
                    dot2(lamps,xx,yy+sign*1.72,.24,.093,10,3.8)
            for j in range(17):
                xx=x+(j/8-1)*a;v=2.43+3*(j/8-1)**2
                decor.box(xx,yy+1.28*sign,v,.168,.161,.175,5)
                if sign==-1 and j==10:
                    decor.box(xx,yy-1.42,v-.61,.063,.071,1.199,2)
                    decor.box(xx,yy-1.42,v-1.33,.435,.433,.428,1)
        for side in (-1,1):
            for j in range(22):
                xx=x+side*a;dy=2.04+.36*j;dot2(lamps,xx+rng.uniform(-.39,.39),yy-dy,.157,.24,2 if j%3 else 15,.31)
    # Streets thread between real groups of buildings and disappear behind their roofs.
    for j in range(-16,17):
        for row in range(24):
            x=j*10.8;y=36+row*11.4
            if abs(x-middle(y))<widthAt(y)+10.4 or abs(x)>y*.95+5:continue
            zone=.5+.24*sin(j*.7+row*.36)+.18*cos(j*.58-row*.31)
            for s in (-1,1):
                for i in range(13):
                    xx=x-5.22+i*.871;yy=y+5.413*s
                    rr=rng.uniform(.059,.212)*(.69+zone)
                    if row%4==2:rr*=1.31
                    if rng.random()<.717:dot2(lamps,xx,yy,.357,rr,rng.choice([0,5,2,2,10,11,3,4]))
                    if i%3==0:dot2(lamps,x+s*5.17,y+i*.859-5.097,.361,rr,rng.choice([0,1,2,10]))
            if rng.random()<.107:
                # A higher skyline in small clusters breaks up the repeating roof grid.
                h=rng.uniform(8.7,21.8)*(.74+zone*.6);a=x+2.35;b=y-2.42
                decor.box(a,b,h*.5,4.23,4.114,h,rng.choice([6,7,9]))
                for sign in (-1,1):
                    decor.box(a+sign*1.862,b-2.073,h*.5,.087,.072,h-.65,2)
                    decor.box(a+sign*1.864,b+2.073,h*.5,.087,.072,h-.65,11)
                for k1 in range(int(h/1.065)-1):
                    for k2 in range(6):
                        dx=-1.52+k2*.608
                        if rng.random()<.678:decor.box(a+dx,b-2.064,1.25+k1*1.065,.271,.049,.427,rng.choice([0,10,2,2,3,11,12]))
                for k1 in range(3):
                    w=4.33-k1*.81
                    decor.box(a,b,h+k1*.934,w,w,1.048,9)
                    decor.box(a,b,h+k1*.934+.41,w+.025,w+.025,.146,10 if k1<2 else 1)
                decor.box(a,b,h+3.46,.126,.118,2.77,6)
                decor.box(a,b,h+4.937,.213,.203,.231,4)
    for i in range(162):
        y=rng.uniform(37,279);sgn=rng.choice([-1,1])
        traffic.append((y,sgn,rng.uniform(1.33,3.58)))
    for j in range(2):
        obj=(lamps if j==0 else decor).make('Streetlights' if j==0 else 'Spired roofs',branches,river)
        obj.visible_shadow=False;obj.visible_diffuse=False
def play_riverlight(t,f,g):
    u=clamp((f-1259)/68)
    for j,(y,s,v) in enumerate(traffic):
        y=y+s*v*(t-21.49)
        a=middle(y)+s*(widthAt(y)+2.264)
        dot2(g,a,y+385,.628,.163,12 if s>0 else 10,1.28)
    # A gentle glide rather than a spinning aerial. The meander crosses the image diagonally.
    shoot((-16.54+8.41*u,392.92+2.18*u,143.64-4.17*u),(1+1.63*u,530.2+1.11*u,1.2),32.16-.675*u,(0,518,0),4.15,-7.3+1.7*u)
    trace.update(vista=True)
