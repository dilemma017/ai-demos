"""At the end we hold on the place he stood. One flake of glitter settles into it."""
include('echo')
def prepare():
    global leaf,lastGold,rimGold,cast,touch,back
    build_echo()
    key.location=(-1.53,-3.804,4.421)
    fill.location=(4.946,-2.62,3.911)
    rim.location=(2.84,2.14,3.92)
    edgeLight.data.energy=45
    lastGold=glow('A fleck of him','FFD057',1.72)
    rimGold=glow('Cool gold edge','7CFFDC',1.82)
    cast=lamp('Last reflection',(2.218,.18,.72),'FFB746',1.219,.118)
    # Hand-folded foil, matching the star in the opening. It is still lit by the dying burst.
    g=Batch();points=[]
    for i in range(10):
        a=tau*i/10;r=.148 if i%2==0 else .069
        points.append((r*sin(a),-.004*cos(2*a),r*cos(a)))
    for i,pt in enumerate(points):
        nx=points[(i+1)%10]
        g.add([pt,nx,(0,-.029,0)],[(0,1,2)],i%2)
        g.add([nx,pt,(0,.022,0)],[(0,1,2)],2 if i%3 else 1)
        g.quad([pt,nx,tuple(v*.899 for v in nx),tuple(v*.899 for v in pt)],3 if i%3==1 else 2)
    leaf=g.make('Gold paper in the gap',[foil,lastGold,gold,rimGold])
    leaf.rotation_mode='YXZ'
    # No extra scenery in the opening line of sight.
    sc.cycles.glossy_bounces=4
    touch=(2.237,-.201,.074)
def play(f,t,g):
    a=(f-1386)/60
    u=a/1.6
    progress=1-(1-u)**1.39
    v=progress*.819
    play_echo(1450/60+v,virtual(f),g)
    breathe_garland(t,.84)
    warmth=.5+.5*cos(2.716*a+.17)
    aurum.data.energy*=.816+.142*warmth
    for i,o in enumerate(bottle_lights):
        o.data.energy*=.908+.197*sin(4.328*a+i*.653)
    # Wide enough to recognize the two bottles, then settle between them.
    push=smooth(.012,1.324,a)
    shoot((1.802+.36*push,-8.107+2.69*push,1.497+.133*push),
          (.981+1.238*push,.063,1.132-.27*push),
          43.38+5.51*push,(1.947+.258*push,.123-.284*push,.897-.642*push),.776+.499*push)
    q=clamp(a/1.124)
    x=2.237+.341*(1-q)*cos(8.42*q+.36)-.347*(1-q)**2
    y=-.201+.388*(1-q)+.091*sin(pi*q)
    z=.096+3.478*(1-q)**1.193+.036*exp(-((a-1.172)/.023)**2)
    roll=-.471+.706*sin(8.468*q+.824)-.116*q
    pitch=-.318-.246*sin(8.47*q)+.396*cos(q*12.44)
    settle=smooth(.932,1.162,a)
    leaf.location=(x,y,z)
    leaf.rotation_euler=(mix(pitch,-1.042,settle),mix(4.54*q-.06,5.055,settle),mix(roll,.137,settle))
    leaf.scale=(1.438,)*3
    # Amber to turquoise along one last bevel. It finishes with enough light to hold the last frame.
    emit(lastGold,1.742+1.53*exp(-((a-1.218)/.174)**2)+.741*sin(16.87*a)*(1-settle))
    emit(rimGold,1.24+2.52*smooth(.812,1.342,a))
    cast.location=(x,y-.046,z+.031)
    aurum.data.energy*=1-.349*smooth(.78,1.53,a)
    cast.data.energy=.796+.592*exp(-((a-1.181)/.122)**2)
    trace.update(star=[round(v,3) for v in leaf.location])
