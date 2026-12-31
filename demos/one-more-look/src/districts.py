"""POV miniature. Copper rooftops, stepped towers and the old quays bend around the river."""
def panorama():
    rng=random.Random(63151)
    pick=rng.choice
    uniform=rng.uniform
    ms=[glow('Canals',c,p) for c,p in [('09162E',1),('182642',1),('122348',1),('233A56',1),('112854',1),('1F4F75',1),('3A546C',1),('F69C47',1.22),('FFB143',5),('FFDE8E',6),('59CCE9',3.3),('FD7651',4),('FFB559',15),('FFCF78',.47),('C13629',1),('FFF0B7',2)]]
    ms.extend(glow('Tin and slate',h,p) for h,p in [('203658',.91),('152036',.8),('28536B',.81),('341F33',.88),
        ('322D49',1),('493853',.91),('74484B',.9),('5B493F',.83),('202839',.9),('2A3756',1),
        ('385374',.91),('0C152B',.88),('776050',.87),('FFB14C',.63),('F59949',1.6),('B34F28',.83),
        ('FFF294',6.82),('1C6468',.97),('0B2336',.79),('68D6E8',1.71),('F4962F',4.03),('9E5E4E',.77)])
    g=Batch()
    g.box(0,200,-.68,980,1100,.35,0)
    def dot(x,y,z,r,i):dot2(g,x,y,z,r,i)
    lights=(7,8,7,9,13,13,30,31,31,30,29,30,29,11,7,8,10)
    def window(x,y,z,w,h,side,m):
        u,v=w*side[0],w*side[1]
        g.quad([(x-u,y-v,z),(x+u,y+v,z),(x+u,y+v,z+h),(x-u,y-v,z+h)],m)
    # Quays, warm harbours and short, irregular traces of lamp light.
    for k in range(365):
        y=k+24
        g.quad([(middle(t)+s*widthAt(t),t,0) for t,s in [(y,-1),(y,1),(y+1,1),(y+1,-1)]],4)
        for s in (-1,1):
            x=middle(y)+s*(widthAt(y)+1)
            for x1,x2,z,c in [(0,.33,.238,22),(.33,3.8,.21,24),(3.8,7.17,.179,17),(.52,.61,.255,29),(2.81,2.88,.27,20)]:
                g.quad([(middle(t)+s*(widthAt(t)+d),t,z) for t,d in [(y,x1),(y,x2),(y+1,x2),(y+1,x1)]],c)
            if k%2==0:
                dot(x,y,.76,.213,12)
                for j in range(5):
                    a=x-s*uniform(1,4.55)
                    dot2(g,a,y-j*.32,.12,uniform(.127,.324),pick([13,5,7,5]),.311)
            dot(x+s*1.35,y+rng.random(),.64,.123,pick([9,11,15,7]))
    for y in [78,136,208,295]:
        cx=middle(y);r=widthAt(y)+4.2
        g.box(cx,y,1.3,2*r,3.21,.39,3)
        for s in (-1,1):
            for i in range(-19,20):
                u=i/19;x=cx+r*u;z=2.15+3*u*u
                g.box(x,y+s*1.32,(1.6+z)/2,.041,.045,z-1.6,7)
                g.box(x,y+s*1.32,z,.155,.145,.165,9)
            g.box(cx+r*s,y,3.5,.7,3.6,5,6)
            for j in range(15):
                a=j/15
                g.box(cx+s*(r+.3+j*.727),y,1.37-1.041*a,.781,3.03,.256,21)
                for m in (-1,1):dot(cx+s*(r+.3+j*.727),y+m*1.346,1.617-1.04*a,.144,pick([7,9,30,12]))
    # River houses run with the bank instead of across the water.
    for sign in (-1,1):
        for j in range(121):
            start=39+j*1.88
            if min(abs(start-p) for p in (78,136,208))<3.51:continue
            if rng.random()<.14:continue
            end=start+uniform(1.34,1.839)
            def follow(y,o):return (middle(y)+sign*(widthAt(y)+o),y)
            lo=4.46+uniform(-.165,.481)
            hi=lo+uniform(1.21,2.82)
            p0,p1,p2,p3=follow(start,lo),follow(end,lo),follow(end,hi),follow(start,hi)
            h=uniform(1.06,3.52)
            g.quad([(*a,h) for a in (p0,p1,p2,p3)],pick([16,17,18,19,21,24,26,34,37]))
            for a,b in [(p0,p1),(p1,p2),(p2,p3),(p3,p0)]:
                g.quad([(*a,0),(*b,0),(*b,h),(*a,h)],pick((17,20,24,25)))
            for level in range(int(h/.59)):
                for p in (.19,.48,.77):
                    if rng.random()<.65:
                        a,b=follow(mix(start,end,p),lo-.089)
                        dot(a,b,.36+.59*level,.124,pick(lights))
            if j%3!=0:dot(*p0,h+.053,.107,29)
    def roof(x,y,z,w,d,c):
        # A shallow, asymmetrically lit ridge with a chimney or a dormer.
        dx=w*.508;dy=d*.508;h=uniform(.47,1.06)
        hi=[(x-dx*.79,y,z+h),(x+dx*.79,y,z+h)]
        lo=[(x-dx,y-dy,z),(x+dx,y-dy,z),(x+dx,y+dy,z),(x-dx,y+dy,z)]
        g.add(lo+hi,[(0,1,5,4),(0,4,3),(1,2,5)],c)
        g.add(lo+hi,[(2,3,4,5)],pick([17,19,24,25]))
        if rng.random()<.58:g.box(x+.54*dx,y-.163,z+h,.19,.223,.638,24)
        if rng.random()<.33:
            for i in (-1,1):g.box(x+.46*dx*i,y-.69*dy,z+.26,.294,.212,.211,29)
    def block(x,y,w,d,h,kind):
        facade=pick([17,17,19,20,25,24,34]) if kind else pick([1,17,20,24,25,34,2])
        g.box(x,y,-.04+h*.5,w,d,h+.08,facade)
        sign=1 if x<0 else -1
        if kind==1:
            roof(x,y,h,w,d,pick([18,19,21,22,23,26,33,37,25]))
        elif kind==2:
            g.box(x,y,h,w+.09,d+.08,.094,26)
            g.box(x,y,h+.19,w*.78,d*.7,.424,20)
            g.box(x,y,h+.426,w*.789,d*.713,.085,18)
            if rng.random()<.7:
                g.box(x-w*.23,y,h+.708,.106,.091,1.304,24)
                dot(x-w*.23,y,h+1.406,.159,11)
            for level in range(2,max(3,int(h)),4):
                if rng.random()<.55:g.box(x,y,level*.89,w+.032,d+.043,.068,pick((26,30,33)))
        else:
            g.box(x,y,h+.074,w+.069,d+.09,.166,pick([17,18,20,21,23,24,25,26]))
            for j in range(rng.randint(0,3)):
                x1=x+w*uniform(-.31,.31);y1=y+d*uniform(-.279,.31)
                g.box(x1,y1,h+.253,uniform(.31,.952),uniform(.41,.761),uniform(.219,.737),pick((1,16,24,25,26)))
        for j in range(int((h-.245)/.706)):
            streaks=rng.random()
            z=.308+.706*j
            if w>2.475 and streaks<.208:
                window(x,y-d*.5-.031,z,w*uniform(.29,.466),.122,(1,0),pick(lights))
                continue
            for side,span in ((0,w),(1,d)):
                if side and abs(x)<14 and rng.random()<.47:continue
                qty=max(2,int(span/.681));step=span/qty
                for a in range(qty):
                    if rng.random()>.43:continue
                    delta=(a-qty*.5+.5)*step
                    col_idx=pick(lights)
                    if side:
                        window(x+sign*(w*.5+.029),y+delta,z,step*.201,.276,(0,1),col_idx)
                    else:
                        window(x+delta,y-d*.5-.029,z,step*.233,.265,(1,0),col_idx)
    # The darkest seams between the embankment and the houses are pocket parks.
    # A separate seed keeps the architectural layout independent of the trees.
    grove=random.Random(31057)
    def tree(x,y,r):
        top=grove.uniform(.95,1.86)
        g.box(x,y,.708,.073,.081,1.088,27)
        ring=[(x+r*cos(a*tau/6),y+r*sin(a*tau/6),.61+grove.random()*.37) for a in range(6)]
        g.add(ring+[(x,y,top+.334)],[(j,(j+1)%6,6) for j in range(6)],grove.choice([16,17,17,18,24,33,34,34,34]))
        if grove.random()<.39:dot(x+.416*r,y-.318*r,top,.079,grove.choice([7,13,30,31]))
    for side in (-1,1):
        for j in range(430):
            y=58+j*.419
            if min(abs(y-p) for p in (78,136,208))<2.17:continue
            x=middle(y)+side*(widthAt(y)+7.04+.392*sin(.581*y))
            dot(x,y,.397,grove.uniform(.04,.152),grove.choice([7,7,9,13,29,30]))
            if j%2==1:
                b=grove.uniform(.43,.88)
                tree(x+side*grove.uniform(.65,1.69),y,b)
            if j%3==0:
                tree(x+side*grove.uniform(2.162,3.43),y+.14,.648)
    # Vary lots, yards and signs of life. Open squares survive amid the denser clusters.
    for row in range(22):
        y=36+row*11.4
        for j in range(-15,16):
            x=j*10.8
            if abs(x-middle(y))<widthAt(y)+9.81 or abs(x)>y*.95+5:continue
            district=.46+.271*sin(x*.034+y*.067)+.19*cos(x*.119-y*.041)
            g.box(x,y,-.167,9.95,10.38,.49,17 if j%2 else 24)
            for s in (-1,1):
                for i in range(9):
                    if rng.random()<.684:dot(x-4.9+1.2*i,y+s*5.21,.269,uniform(.052,.184),pick([7,13,9,7,11,12]))
                dot(x+s*5.13,y+1.1,.24,.21,8)
                dot(x+s*5.23,y-2.1,.24,.185,7)
            if rng.random()<.089:
                square=grove.randrange(5)
                for i in range(39):
                    a=i/39*tau;r=uniform(2.544,2.738);c=pick([9,7,13,13,29])
                    if square==0:dot(x+r*cos(a),y+r*sin(a),.413,.094,c)
                    elif i%3==0:dot(x+4.66*sin(a),y+3.967*sin(a+.45),.549,.142,c)
                if square==0:
                    g.box(x,y,.395,1.98,1.98,.49,33)
                    g.box(x,y,.656,1.84,1.84,.113,35)
                elif square==1:
                    blocksize=grove.uniform(2.91,4.84)
                    g.box(x,y,.923,6.105,blocksize,1.756,21)
                    g.box(x,y,1.922,6.24,blocksize+.29,.416,26)
                    for e in range(5):g.box(x+(e-2)*1.12,y-.504*blocksize,.971,.39,.148,1.164,7)
                else:
                    for m in range(26):
                        a=grove.uniform(-4.25,4.25);b=grove.uniform(-4.22,4.22)
                        if abs(a-b*.866)>1.026:tree(x+a,y+b,grove.uniform(.536,1.052))
                continue
            cut=uniform(-.95,1.05);cut2=uniform(-.78,.91)
            for xb,xe in [(-4.83,cut-.41),(cut+.37,4.83)]:
                for yb,ye in [(-4.99,cut2-.31),(cut2+.38,4.99)]:
                    a=x+(xb+xe)*.5;b=y+(yb+ye)*.5
                    w=(xe-xb)*uniform(.725,.984);d=(ye-yb)*uniform(.621,.98)
                    if any(abs(a-middle(k))<widthAt(k)+6.49+w*.5 for k in (b-d/2,b,b+d/2)):continue
                    if min(abs(b-p) for p in [78,136,208])<2.8 and abs(a-middle(b))<widthAt(b)+16.8:continue
                    h=uniform(1.31,5.77)*(.773+.691*district)
                    kind=1 if rng.random()<.4 and h<4.96 else 0
                    if rng.random()<.079 and district>.31:
                        kind=2;h*=uniform(2.14,3.74)
                    if kind==1 and w>4.2:
                        for shift in (-.26,.26):block(a+shift*w,b,w*.463,d,h*uniform(.74,1.02),1)
                    else:block(a,b,w,d,h,kind)
    g.make('Gold thread',ms,river)
    river.location.y=385
