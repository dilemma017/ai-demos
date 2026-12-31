"""Warm, wind-sheared jets with individual filaments emerging under a short hot core."""
def jetcone(g,origin,t,power,r=1.0):
    if power<=.002:return
    rng=random.Random(49447)
    for i in range(228):
        h=rng.uniform(.09,.47)
        u=(rng.random()+t/h)%1
        a=rng.random()*tau+t*.024
        d=rng.uniform(.047,.97)*r
        c=(3 if u<.173 else 2 if u<.334 else 1 if u<.584 else 7 if i%3==0 else 0)
        v=Vector((cos(a)*d,sin(a)*d,-rng.uniform(1.7,4.3)*r))
        streamer(g,origin,v*power,u,rng.uniform(.026,.078),rng.uniform(.0028,.0141)*(1-u*.97)*power,c,1.5*power)
    # Threads of orange on the cool side, pale gold in the hot centre.
    for j in range(118):
        vel=rng.uniform(4.743,12.816)
        u=(rng.random()+t*vel)%1
        a=j*7.27+.24*sin(u*6.82+j)
        d=rng.uniform(.006,.069)*power*r
        fall=rng.uniform(.63,1.13)
        r0=rng.uniform(.0034,.0112)
        def where(v):
            e=power*v
            spread=d*(.42+.37*v+2.42*v*v)
            return origin+Vector((spread*cos(a)+.016*sin(53*t+3.1*v)+.107*e*e,spread*sin(a),-.81*e*r*fall))
        rd=r0*(.118+.9*(1-u)**1.39)*power
        c=3 if u<.126 else 4 if u<.27 else 1 if u<.454 else 9 if j%5==1 else 0
        streak(g,where(u),where(max(0,u-.153)),rd,c)
        if j%11==0:fleck(g,where(u),1.27*rd,c)
    for j in range(10):
        u=(j/10+t*2.15)%1
        puff(j,origin+Vector((u*(.65+.08*sin(j)),u*.36,-2.36*u)),(.139+.46*u)*r*power,.83*power*sin(pi*u),'FFCFAD',1.1)
    fxlight.location=origin+Vector((0,-.127,-.157))
    fxlight.data.energy=58*power*(1+.19*sin(87*t))
