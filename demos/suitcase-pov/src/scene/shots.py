import bpy, math, random
import numpy as np
from mathutils import Matrix, Vector
from core import *

OWN = (.035, .13, .15)      # our own shell colour, petrol
STEELB = (.42, .43, .44)

def shake(t, amp=1., seed=0):
    """roller rattle: position (m) and angles (deg)"""
    f = lambda k, w: noise1(t*w+k*13.7, seed+k)
    return (np.array([f(1, 19)*.0011+f(2, 4)*.002, f(3, 9)*.001, f(4, 27)*.0019+f(5, 6)*.0015])*amp,
            np.array([f(6, 5)*.35+f(7, 21)*.12, f(8, 23)*.26+f(9, 6)*.3, f(10, 17)*.24+f(11, 3.1)*.7])*amp)

def bumps(t, times, amp=1., freq=6.5, dec=7.):
    r = 0
    for b in times:
        if t > b: r += math.exp(-(t-b)*dec)*math.sin((t-b)*freq*2*math.pi)
    return r*amp

# ================================================================ A: check-in belt
VA = 1.02
def yA(t): return -1.66+ (0 if t < .12 else VA*((t-.12)-.10*(1-math.exp(-(t-.12)/.10))))
def panelwall(x0, x1, y, z0, z1, mat, step=.9, gap=.006, d=.03):
    x = x0
    while x < x1-.01:
        w = min(step, x1-x); box((w-gap, d, z1-z0-gap), (x+w/2, y+d/2, (z0+z1)/2), mat, .003); x += step
def conveyor(x, y0, y1, z, w, floor, legs=2.2, guard=.10, belt=None, seed=0, beltshift=None, skirt=True, r=None):
    r = r or random.Random(seed); fr = worn((.36, .37, .38), rough=.42, metal=.9, scr=.9, dirt=.6, scol=(.7, .7, .7), dust=.5, ns=4.); st = steel(.30, brush=1); L = y1-y0; yc = (y0+y1)/2
    b = box((w, L, .012), (x, yc, z-.006), belt or rubber_belt(), 0)
    for s in (-1, 1):
        X = x+s*(w/2+.035)
        box((.05, L, .16), (X, yc, z-.085), fr, .006); box((.018, L, .02), (X+s*.028, yc, z-.03), fr, .003); box((.018, L, .02), (X+s*.028, yc, z-.14), fr, .003)
        if guard:
            y = y0
            while y < y1-.05:
                l = min(2.4, y1-y); box((.004, l-.006, guard), (X-s*.012, y+l/2, z+guard/2+.004), st, .0015); 
                tube([(X-s*.012, y+.004, z+guard+.004), (X-s*.012, y+l-.004, z+guard+.004)], .0065, st)
                for q in np.arange(y+.1, y+l, .4): cyl(.007, .008, (X-s*.018, q, z+.03), st, (0, math.pi/2, 0), 6, .001)
                y += 2.4
    y = y0+.3
    while y < y1:
        for s in (-1, 1):
            box((.05, .05, z-.17-floor), (x+s*(w/2+.02), y, (z-.17+floor)/2), fr, .004); box((.12, .12, .01), (x+s*(w/2+.02), y, floor+.005), fr, .002)
        box((w, .04, .05), (x, y, floor+(z-floor)*.4), fr, .004); y += legs
    return b

def shotA(f0, f1):
    world((.75, .82, .9), .05); FL = -.36
    def cam(t):
        p, a = shake(t, .55, 1); b = bumps(t, [.12, .95, 1.45], 1.)
        k = bumps(t, [.72], 1., 5, 9)       # the slap of the tag
        return trs((p[0]+k*.004, yA(t)+p[1], .375+p[2]+b*.0025), 2.2+a[0]+k*1.6, -1.5+a[1]+b*.55-k*.8, a[2]*.7+k*1.2+.6)
    cm = camera(f0, f1, cam, fstop=13, focus=1.5)
    lip(cm, OWN)
    # belt (moves with us)
    b = conveyor(0, -5, -.02, 0, .92, FL, legs=1.4, guard=.13, seed=1)
    b.hide_render = True
    belt = box((.92, 9, .012), (0, 0, -.006), rubber_belt(.0065, scuff=.75), 0); bake(belt, f0-1, f1+1, lambda t: Matrix.Translation((0, yA(t)+1.2, -.006)))
    lam = worn((.66, .66, .63), (.62, .62, .59), rough=.30, scr=.55, dirt=.13, scol=(.42, .41, .39), prints=.9, bump=.03, ns=1.3, dcol=(.16, .13, .1), streak=0); wood = worn((.30, .185, .10), (.2, .115, .058), rough=.4, scr=.6, dirt=.3, scol=(.45, .33, .22), streak=0, bump=.15, prints=.6)
    st = steel(.27, brush=2, dirt=.4); fr = worn((.05, .052, .055), rough=.5, scr=.9, dirt=.5, scol=(.35, .35, .34)); yel = worn((.62, .40, .02), rough=.45, scr=1., dirt=.7, scol=(.12, .11, .1)); blk = worn((.02, .02, .02), rough=.5, scr=1., dirt=.6, scol=(.3, .29, .27))
    fm = flapmat()
    W, HT = 1.02, .70
    for k, X in enumerate((-2.05, 0, 2.05)):
        # portal frame
        for s in (-1, 1): box((.07, .12, HT+.05), (X+s*(W/2+.03), .0, HT/2), st, .006)
        box((W+.13, .12, .07), (X, 0, HT+.05), st, .006)
        # hazard tape, broken
        for i in range(11):
            if (i*7+k*3) % 9 != 4: box((.085, .004, .046), (X-W/2-.02+i*.106, -.0625, HT+.05), yel if i % 2 else blk, .001, (0, .5, 0))
        if k != 1:
            curtain(.03, W-.02, HT, HT-.012, .3, lambda t: 0, f0, f0+1, fm, seed=k+3, layers=1)
            conveyor(X, -5, .3, 0, .92, FL, legs=1.4, guard=.13, seed=k)
        # above portal: panel with display
        box((1.96, .05, .52), (X, .03, HT+.35), lam, .004)
        box((1.04, .05, .20), (X, -.015, HT+.33), worn((.012, .012, .014), rough=.22, scr=.4, dirt=.25, prints=1.), .008)
        led = glow((1, .50, .10), 5.)
        text(('LISBON', 'HONOLULU', 'CLOSED')[k], .105, (X, -.0415, HT+.352), (math.pi/2, 0, 0), led, spacing=1.12); text(('10:35   BELT 13', '11:20   BELT 14', 'BELT 15')[k], .036, (X, -.0415, HT+.268), (math.pi/2, 0, 0), led, spacing=1.2)
        for s in (-1, 1):
            for z in (.16, .55): cyl(.008, .006, (X+s*.93, .002, HT+z), st, (math.pi/2, 0, 0), 12, .001)
    curtain(.04, W-.02, HT, HT-.012, HT-.42, lambda t: yA(t)-.04, max(f0, 45), f1+1, fm, seed=1, half=.30)
    # wall columns between portals, wall above
    for X in (-3.08, -1.025, 1.025, 3.08): box((.84 if abs(X) < 2 else .9, .10, HT+.10+.36), (X, .06, (HT+.1+FL)/2), lam, .004)
    box((9, .3, .05), (0, .16, 1.34), st, .006)
    box((9, .02, .30), (0, .28, 1.52), wood, .003)
    # desks between the belts
    for X in (-1.03, 1.03):
        for i in range(3): box((.56, 1.18, .92), (X, -.75-i*1.2, FL+.46), (lam, wood, lam)[i], .006)
        box((.70, 3.7, .035), (X, -1.95, FL+.95), fr, .012); box((.04, 3.7, .02), (X-.31*np.sign(X), -1.95, FL+.02), st, .004)
        box((.012, .50, .34), (X+.05, -1.15, FL+1.19), fr, .006, (0, .15*np.sign(X), .1)); cyl(.02, .16, (X+.05, -1.15, FL+1.03), fr)
    # weight display on the side
    box((.05, .20, .10), (.585, -1.02, .235), fr, .008); text('19.4', .062, (.5575, -1.02, .238), (math.pi/2, 0, -math.pi/2), glow((1, .08, .03), 5.), spacing=1.1); text('kg', .025, (.5575, -1.095, .222), (math.pi/2, 0, -math.pi/2), glow((1, .08, .03), 4.))
    # stickers / paper scraps
    box((.14, .0008, .09), (-.86, -.0005+.008, .30), paper(), 0, (0, .06, 0)); text('NO LOOSE STRAPS', .017, (-.86, -.012+.018, .315), (math.pi/2, .06, 0), plain((.5, .03, .02), .6))
    box((.20, .03, .0006), (.21, -.75, .001), paper(), 0, (0, 0, .4))
    # hall
    box((30, 30, .02), (0, -5, FL-.01), worn((.36, .355, .34), (.31, .305, .29), rough=.2, scr=.5, dirt=.35, scol=(.5, .5, .48), prints=.4, bump=.03, ns=1.2), 0)
    ce = worn((.62, .62, .60), rough=.85, scr=0, dirt=.12, bump=.1, ns=1.); box((30, 30, .02), (0, 0, 3.45), ce, 0)
    for i in range(-6, 7): box((.05, 30, .06), (i*1.2, 0, 3.40), worn((.45, .45, .45), rough=.5), .004)
    gl = glow((1, .965, .90), 14., .15, True)
    for i in range(-3, 4):
        for j in range(-3, 7):
            if (i*5+j*3) % 11 != 7: box((.18, 1.4, .02), (i*1.8+.3, j*2.1-1, 3.38), gl, .004)
    box((30, .2, 5), (0, 13, 1.5), lam, 0)
    for X in (-6, 6.5): cyl(.35, 5, (X, 5, 1.4), lam, bev=0)
    area((0, -1.6, 3.2), (0, 0, 0), (5, 5), 210, (1, .96, .9))
    # hand and tag
    H = hand(dict(idx=(16, 20, 12), mid=(12, 16, 10), ring=(18, 24, 16), lit=(24, 30, 18)), (8, 12, 14), .9)
    sl = clothtube([(0, -.115, -.004), (.0, -.20, -.004), (.02, -.34, .0), (.07, -.62, .03)], [.041, .046, .054, .066], fabric((.012, .02, .05), fuzz=.25, wear=.12), 3, .007, name='sleeve'); cf = clothtube([(0, -.100, -.004), (0, -.135, -.004)], [.0365, .0385], fabric((.55, .58, .62), weave=1400, wear=.05), 5, .002, nv=30); sl.parent = H; cf.parent = H
    tg = tag_big(); 
    def hm(t):
        # palm faces the lens (-Y), fingers point up-left; comes from the lower right
        rv = keys(t, [(.0, 0), (.62, 1), (.80, 1.0), (1.18, 0)])
        out = Vector((.42, .16, -.26)) if t < .7 else Vector((.36, .06, -.30))
        press = keys(t, [(.38, .125), (.66, .052), (.80, .050), (.95, .12)])
        c = Vector((.050, press, -.030))+out*(1-rv)
        j = Vector((noise1(t*7, 3), noise1(t*6, 4), noise1(t*8, 5)))*.004
        m = Matrix((( .62, -.72, .31, 0), (.10, -.31, -.945, 0), (.777, .62, -.12, 0), (0, 0, 0, 1)))
        q = m.to_3x3(); q = Matrix.Rotation(math.radians(34+(1-rv)*18), 3, 'Y') @ Matrix.Rotation(math.radians(90), 3, 'X') @ Matrix.Rotation(math.radians(180), 3, 'Y') @ Matrix.Rotation(math.radians(0), 3, 'Z')
        return camM(t) @ Matrix.Translation(c+j) @ q.to_4x4() @ Matrix.Translation((0, -.13, 0))
    def camM(t): return Matrix.Translation((0, yA(t), .375)) @ Matrix.Rotation(math.radians(2.2), 4, 'Z')
    bake(H, f0-1, f1+1, hm)
    def tm(t):
        # carried by the fingertips, then stuck half over the lens
        a = ss(.50, .68, t); h = hm(t).translation; hold = hm(t) @ Matrix.Translation((-.012, .12, -.022))
        stuck = camM(t) @ Matrix.Translation((.036, .036, -.012)) @ Euler((math.radians(4), math.radians(-7), math.radians(-6))).to_matrix().to_4x4()
        fl = bumps(t, [.72, 1.45], 3, 4, 6)
        stuck = stuck @ Euler((math.radians(fl), 0, 0)).to_matrix().to_4x4()
        p0 = Matrix.Translation(hold.translation) @ Matrix.Rotation(math.radians(24), 4, 'Y') @ Matrix.Translation((-.07, .008, .0))
        q = p0.to_quaternion().slerp(stuck.to_quaternion(), a); return Matrix.Translation(p0.translation.lerp(stuck.translation, a)) @ q.to_matrix().to_4x4()
    bake(tg, f0-1, f1+1, tm)

def tag_big(dest='HONOLULU'):
    def mk():
        def f(u, v):
            x = (u-.5)*.25; z = (v-.5)*.054; return x, .010*np.sin(u*3.0)+.003*np.sin(u*9+v*2), z
        grid(f, 60, 8, paper((.82, .81, .78), .4), 'tagbig'); ink = plain((.015, .015, .015), .55)
        def Y(x): u = x/.25+.5; return .010*math.sin(u*3)+.003*math.sin(u*9+1)-.0006
        text(dest, .026, (-.035, Y(-.035)-.0012, .010), (math.pi/2, 0, 0), ink, spacing=1.05); text('BAG 1 / 1     19.4 KG', .0085, (-.035, Y(-.035)-.001, -.008), (math.pi/2, 0, 0), ink); text('0417 882 603', .0085, (-.035, Y(-.035)-.001, -.019), (math.pi/2, 0, 0), ink)
        r = random.Random(4); x = .042
        while x < .115:
            w = r.choice([.0008, .0014, .0022]); box((w, .0002, .044), (x, Y(x), 0), ink, 0); x += w+r.choice([.0009, .0016])
    return newobs(mk)

def stub(cam, f0, f1, wind=1., seed=0, x=.052, y=-.034, rot=7, sc=.36):
    """the bag tag, folded over our top edge, trembles in front of the lens for the rest of the trip"""
    T = tag_big(); T.scale = (sc,)*3; T.parent = cam; T.rotation_mode = 'XYZ'
    w = wind if callable(wind) else (lambda t: wind)
    for f in range(f0-1, f1+2):
        t = f/FPS; k = w(t); T.location = (x+noise1(t*9, seed)*.0012*k, y+noise1(t*11, seed+1)*.0016*k, -.108)
        T.rotation_euler = (math.radians(-90-8+noise1(t*8, seed+2)*9*k), math.radians(-noise1(t*7, seed+3)*5*k), math.radians(0)); T.rotation_euler = (Matrix.Rotation(math.radians(rot+noise1(t*6, seed+4)*4*k), 4, 'Z') @ Euler(T.rotation_euler).to_matrix().to_4x4()).to_euler()
        T.keyframe_insert('location', frame=f); T.keyframe_insert('rotation_euler', frame=f)
    return T

def lookA(t): return dict(ev=keys(t, [(0, 1.0), (.4, .6), (.75, .55), (1.05, .7), (1.6, .7), (1.9, .8)]), wb=(1.05, 1, .93), grain=.8)

# ================================================================ B: baggage hall
VB = 1.70; ROL = (4.7, 6.5); XR = 8.95
def yB(t):
    u = t-2.0; hit = .10*ss(5.05, 5.2, t)-.10*ss(5.3, 5.9, t)
    return .20+VB*u-hit
def zB(y): return .03*(ss(ROL[0]-.12, ROL[0]+.05, y)-ss(ROL[1]-.05, ROL[1]+.12, y))
def topple(th0, L=.62, e=.28):
    """angle over time of a case tipping over its lower edge; returns (function, impact times)"""
    dt = 1/600; th, w, T, out, hits = th0, .25, 0, [], []
    while T < 3:
        w += 1.5*9.81/L*math.sin(th)*dt*.8; th += w*dt
        if th > math.pi/2: th = math.pi/2; hits.append((T, w)); w = -w*e if w > .5 else 0
        out.append(th); T += dt
    return (lambda t: out[int(min(max(t, 0)*600, len(out)-1))]), [h for h in hits if h[1] > .4]
TOP0 = 4.12; TOPF, TOPH = topple(.05)

def worklamp(loc, power, seed, col=(1, .62, .28)):
    r = random.Random(seed); sh = worn((.10, .13, .11), rough=.45, scr=.8, dirt=.6, dust=.9, rust=.8, ns=6.); x, y, z = loc
    def mk():
        lathe([(.022, .13), (.03, .125), (.034, .08), (.075, .055), (.15, .0), (.153, -.004), (.147, .0), (.07, .048), (.03, .07)], (0, 0, 0), sh)
        lathe([(.0, -.028), (.018, -.022), (.029, -.002), (.028, .015), (.016, .045), (.013, .07)], (0, 0, 0), glow(col, 160.), 20)
        for i in range(6): a = i*math.pi/3; tube([(.06*math.cos(a), .06*math.sin(a), .03), (.052*math.cos(a), .052*math.sin(a), -.03), (.02*math.cos(a), .02*math.sin(a), -.065), (0, 0, -.07)], .0016, sh, smooth=True)
        tube([(0, 0, .12), (r.uniform(-.03, .03), r.uniform(-.03, .03), .5), (0, 0, 3)], .004, plain((.02, .02, .02), .6), smooth=True)
    e = newobs(mk); e.location = loc; e.rotation_euler = (r.uniform(-.16, .16), r.uniform(-.16, .16), 0)
    spot((x, y, z-.035), (x+r.uniform(-.1, .1), y, z-2), power, 2.5, col, .03, .5); return e

def shotB(f0, f1):
    world((.35, .42, .5), .02); fog((9.2, 47, 3.55), (.5, 21.5, .75), (1, .74, .5), .0019); FL = -1.05; r = random.Random(5)
    H, L, drop = .70, .688, .28
    belt_t = [2.62, 3.5, 4.05]; rb = [2.0+(ROL[0]-.2)/VB, 2.0+(ROL[1]-.2)/VB]; land = [TOP0+h[0] for h in TOPH]
    def cam(t):
        y = yB(t); on = ss(ROL[0]-.05, ROL[0]+.05, y)-ss(ROL[1]-.05, ROL[1]+.05, y); p, a = shake(t, 1.+1.7*on, 2)
        b = bumps(t, belt_t, .7)+bumps(t, rb, 1.6, 7.5, 6)+bumps(t, [5.1], 1.5, 5, 5)
        yaw = keys(t, [(2, 1), (3.3, -5), (4.4, 1), (5.12, 3), (5.4, 8), (6.4, 3), (7, 0)])
        return trs((p[0]+.02*math.sin(t*1.7), y+p[1], .375+zB(y)+p[2]+b*.003), yaw+a[0], keys(t, [(2, 1.5), (3.2, 2.5), (4.6, .5), (5.12, -2.5), (5.6, 1), (7, -1)])+a[1]+b*.8, a[2]+b*.5+keys(t, [(2, 0), (5.1, 0), (5.35, -3.2), (6.2, -1.4)]))
    cm = camera(f0, f1, cam, fstop=13, focus=1.8); lip(cm, OWN); stub(cm, f0, f1, .6, 1)
    fr = worn((.36, .37, .38), rough=.42, metal=.9, scr=.9, dirt=.6, scol=(.7, .7, .7), dust=.6, ns=4.); st = steel(.30, brush=1, dirt=.5); fm = flapmat(); dk = worn((.03, .032, .035), rough=.5, scr=.7, dirt=.6, scol=(.25, .25, .24), dust=.7)
    yel = worn((.60, .36, .015), rough=.45, scr=1., dirt=.75, scol=(.2, .19, .17), dust=.5, rust=.5); red = worn((.42, .02, .015), rough=.4, dirt=.5, dust=.5)
    conc = concrete((.27, .255, .235)); wl = worn((.42, .43, .40), (.36, .37, .35), rough=.7, scr=.4, dirt=.6, scol=(.2, .19, .18), bump=.5, ns=1.1, streak=2, dcol=(.12, .1, .08))
    # our belt line
    c = conveyor(0, -.6, XR+.4, 0, .92, FL, legs=2.1, guard=.15, seed=2, r=r); c.hide_render = True
    belt = box((.92, 24, .012), (0, 0, -.006), rubber_belt(.0065, scuff=.9), 0); bake(belt, f0-1, f1+1, lambda t: Matrix.Translation((0, yB(t)+5, -.006)))
    box((.92, ROL[1]-ROL[0], .01), (0, sum(ROL)/2, -.001), dk, 0)
    ro = cyl(.026, .90, (0, ROL[0], .004), steel(.24, (.55, .55, .54), .3, .5, 1), (0, math.pi/2, 0), 28, .002); n = int((ROL[1]-ROL[0])/.075)
    for i in range(1, n+1): inst(ro, (r.uniform(-.004, .004), ROL[0]+i*.075, .004+r.uniform(-.0012, .0012)), (0, math.pi/2, 0))
    curtain(0, 1.0, H, L, drop, lambda t: yB(t), f0, max(f0+30, 85), fm, seed=1, half=.30)
    for s in (-1, 1): box((.07, .12, H+.05), (s*.54, 0, H/2), st, .006)
    # hall shell
    X0, X1, Y1, ZC = -4.2, 5.2, 46, 2.55
    box((X1-X0, Y1+3, .02), ((X0+X1)/2, Y1/2-1, FL-.01), conc, 0); box((X1-X0, Y1+3, .2), ((X0+X1)/2, Y1/2-1, ZC+.1), concrete((.17, .165, .155)), 0)
    for X in (X0, X1):
        box((.2, Y1+3, 2.1), (X, Y1/2-1, FL+1.05), worn((.075, .13, .115), (.06, .105, .095), rough=.5, scr=.7, dirt=.7, scol=(.3, .3, .28), bump=.4, ns=1.2, streak=2), 0); box((.2, Y1+3, ZC-FL-2.1), (X, Y1/2-1, (FL+2.1+ZC)/2), wl, 0)
    box((X1-X0, .2, 4), (0, Y1, .8), wl, 0)
    for i in range(12): box((X1-X0, .32, .34), ((X0+X1)/2, 2.5+i*3.9, ZC-.16), concrete((.2, .19, .18)), .01)
    colm = concrete((.31, .30, .28))
    for i in range(11):
        for X in (-2.75, 2.95):
            y = 1.9+i*3.9; box((.42, .42, ZC-FL), (X, y, (ZC+FL)/2), colm, .015)
            for k in range(6): box((.425, .425, .09), (X, y, FL+.09+k*.18), floorpaint((.5, .31, .02), .46), .015)
    # floor markings
    fp = floorpaint((.62, .40, .03), .50)
    for X in (-.98, .98, 2.35, -2.3): box((.09, Y1, .001), (X, Y1/2, FL+.0008), fp, 0)
    for i in range(9): box((1.0, .09, .001), (1.66, 2+i*.42, FL+.0009), fp, 0, (0, 0, .7))
    # parallel lines with bags
    def bag(i, w=None):
        k = i % 7; cols = [(.30, .035, .03), (.03, .03, .035), (.42, .40, .37), (.05, .07, .16), (.45, .22, .02), (.10, .16, .09), (.26, .10, .20)]
        if k in (2, 5): return softbag((r.uniform(.5, .68), .34, r.uniform(.26, .33)), cols[(i*3) % 7], i)
        if k == 6: return carton((.46, .36, .32), i)
        return suitcase((r.uniform(.40, .48), r.uniform(.22, .28), r.uniform(.56, .72)), cols[(i*4+1) % 7], r.choice([5, 7, 9, 11]), i, strap=(.5, .05, .04) if i % 5 == 0 else None)
    def lay(e, i): # random resting pose: rotation and height
        return e
    conveyor(1.68, -2, 32, .10, .86, FL, legs=2.6, guard=.12, belt=rubber_belt(.0065, scuff=.95), seed=4, r=r); conveyor(-1.72, 1.2, 30, .55, .80, FL, legs=2.6, guard=.12, belt=rubber_belt(.0065, scuff=.9), seed=5, r=r)
    stock = [bag(i) for i in range(9)]
    for k, e in enumerate(stock): e.location = (0, -30-k*2, 0)
    def mover(e, x, y, z, yaw, v, flat=False, D=.25):
        n = clone(e, (0, 0, 0)); h = D/2
        def fn(t):
            m = Matrix.Translation((x, y+v*(t-2), z)) @ Matrix.Rotation(yaw, 4, 'Z')
            return m @ Matrix.Translation((0, 0, h+.004)) @ Matrix.Rotation(math.pi/2, 4, 'X') @ Matrix.Translation((0, 0, -.31)) if flat else m
        bake(n, f0-1, f1+1, fn); return n
    y = .8; i = 0
    while y < 24:
        k = (i*4+3) % 9; soft = k % 7 in (2, 5, 6); mover(stock[k], 1.68+r.uniform(-.08, .08), y+4.0, .10, r.uniform(-.5, .5)+(1.5 if i % 3 else 0), -.55, (not soft) and i % 2 == 0); y += r.uniform(1.1, 2.3); i += 1
    y = 1.9
    while y < 24:
        k = (i*5+1) % 9; soft = k % 7 in (2, 5, 6); mover(stock[k], -1.72+r.uniform(-.06, .06), y, .55, r.uniform(-.4, .4)+(1.57 if i % 2 else 0), .42, (not soft) and i % 3 != 0); y += r.uniform(1.4, 2.8); i += 1
    # bags ahead of us, riding the same belt
    def ride(e, off, x, yaw, flat=False, z=0, D=.26):
        def fn(t):
            y = .20+VB*(t-2)+off; j = noise1(t*17, int(off*9))*.0016*(1+2*(ROL[0] < y < ROL[1])); m = Matrix.Translation((x, y, zB(y)+z+j)) @ Matrix.Rotation(yaw+noise1(t*2, int(off*7))*.02, 4, 'Z') @ Matrix.Rotation(noise1(t*11, int(off*5))*.008, 4, 'X')
            return m @ Matrix.Translation((0, 0, D/2+.004)) @ Matrix.Rotation(math.pi/2, 4, 'X') @ Matrix.Translation((0, 0, -.31)) if flat else m
        bake(e, f0-1, f1+1, fn)
    ride(softbag((.60, .33, .25), (.03, .045, .09), 21), 1.18, -.13, .35)
    ride(carton((.44, .34, .30), 5), 3.25, .10, -.3); ride(suitcase((.46, .26, .66), (.44, .42, .39), 9, 31), 4.35, -.10, .2); ride(softbag((.62, .34, .3), (.18, .05, .03), 8), 5.5, .12, 1.2); ride(suitcase((.44, .25, .64), (.05, .07, .17), 7, 33), 6.6, .05, .5, True); ride(suitcase((.44, .25, .64), (.40, .19, .02), 11, 35), 7.8, -.1, .1)
    T = suitcase((.45, .25, .66), (.36, .032, .028), 7, 41, strap=(.75, .5, .05))
    def tf(t):
        y = .20+VB*(t-2)+2.12; th = TOPF(t-TOP0); wob = noise1(t*5, 77)*.018*(t < TOP0); yw = .12+.12*ss(TOP0, TOP0+.8, t)
        return Matrix.Translation((.10, y, zB(y-.3))) @ Matrix.Rotation(yw, 4, 'Z') @ Matrix.Translation((0, -.125, 0)) @ Matrix.Rotation(th+wob, 4, 'X') @ Matrix.Translation((0, .125, 0))
    bake(T, f0-1, f1+1, tf)
    # x-ray machine at the end
    ho = worn((.50, .49, .44), (.46, .45, .41), rough=.45, scr=.8, dirt=.45, scol=(.2, .19, .18), dust=.6, ns=1.6, streak=2, prints=.8); W = 1.62
    for s in (-1, 1): box((.32, 2.8, 1.55), (s*(.50+.16), XR+1.4, .05), ho, .02)
    box((W, 2.8, .5), (0, XR+1.4, .72+.25), ho, .03); box((1.0, 2.6, .02), (0, XR+1.5, .725), dk, 0)
    curtain(XR, .99, .715, .705, .3, lambda t: yB(t)-XR, max(f0, 150), f1+1, fm, seed=5, half=.30, layers=2)
    for i in range(12): 
        if i != 7: box((.08, .004, .04), (-.55+i*.1, XR-.004, .765), yel if i % 2 else dk, .001, (0, .5, 0))
    text('X-RAY ON', .085, (-.18, XR-.004, .93), (math.pi/2, 0, 0), plain((.03, .03, .03), .5)); cyl(.035, .06, (.48, XR+.12, 1.27), fr); lathe([(.0, .09), (.022, .085), (.034, .06), (.036, 0)], (.48, XR+.12, 1.30), glow((1, .06, .02), 14., 0., True))
    box((.10, .02, .14), (.62, XR-.012, .55), yel, .006); cyl(.028, .035, (.62, XR-.035, .56), red, (math.pi/2, 0, 0), 24, .008)
    # e-stops, sensors, boxes along our line
    for y, s in ((2.6, 1), (5.6, -1), (7.4, 1)):
        box((.07, .07, .30), (s*.56, y, .07), fr, .005); box((.09, .07, .11), (s*.555, y, .27), yel, .008); cyl(.026, .03, (s*.50, y, .275), red, (0, math.pi/2, 0), 24, .008); tube([(s*.58, y, .22), (s*.62, y+.05, .0), (s*.60, y+.02, -.4), (s*.60, y+.4, -.6)], .007, dk, smooth=True)
    for y in (1.6, 4.3, 6.8): box((.03, .04, .05), (.50, y, .19), dk, .004); box((.012, .05, .05), (-.50, y, .19), worn((.5, .12, .05), rough=.15), .003)
    for y, s in ((3.4, -1), (8.0, 1)): box((.22, .34, .20), (s*.66, y, -.16), worn((.06, .10, .17), rough=.5, dirt=.7, dust=.8, scr=.8), .02); cyl(.09, .30, (s*.86, y, -.16), worn((.07, .11, .18), rough=.5, dirt=.7, dust=.8), (0, math.pi/2, 0))
    # ceiling services
    galv = worn((.40, .41, .42), (.33, .34, .35), rough=.38, metal=.85, scr=.3, dirt=.5, dust=.7, ns=2.4)
    for X, z, q in ((-1.0, 2.12, .22), (2.2, 2.05, .28)):
        cyl(q, 44, (X, 22, z), galv, (math.pi/2, 0, 0), 40, 0)
        for i in range(30): cyl(q+.012, .03, (X, 1.2+i*1.45, z), galv, (math.pi/2, 0, 0), 40, .003)
    for i, (X, q) in enumerate(((.55, .035), (.66, .028), (.74, .028), (-1.55, .05), (3.6, .06), (3.45, .03))): cyl(q, 44, (X, 22, 2.16-.03*(i % 3)), (red if i == 3 else galv if i % 2 else dk), (math.pi/2, 0, 0), 20, 0)
    for X in (.05, -2.3):
        for s in (-1, 1): box((.006, 44, .07), (X+s*.15, 22, 1.98), galv, 0)
        for i in range(60): box((.30, .025, .004), (X, .7*i+.3, 1.95), galv, 0)
        for i in range(9): tube([(X-.12+i*.028+.012*math.sin(j*.9+i*2), j*1.1, 1.965+.008*math.sin(j*1.7+i)) for j in range(40)], .008+.003*(i % 3), (dk, plain((.03, .05, .12), .5), plain((.2, .19, .17), .5))[i % 3], res=2)
    # crossing overhead conveyor
    def cross():
        conveyor(0, -5.2, 5.2, 0, .8, -.6, legs=3.1, guard=.12, seed=9)
        for k, x in enumerate((-3.1, -1.4, .3, 1.9)): clone(stock[(k*2+1) % 9], (0, x, .0), (0, 0, k*1.1+1.5))
    e = newobs(cross); e.location = (0, 13.2, 1.18); e.rotation_euler = (0, 0, math.pi/2); e2 = clone(e, (0, 26, .9), (0, 0, math.pi/2+.0))
    # lamps
    for k in range(9): worklamp((( .78, -.80)[k % 2]+r.uniform(-.05, .05), 2.1+k*2.35, 1.42+r.uniform(-.08, .10)), 210, k)
    for k in range(5): worklamp((2.9*(-1)**k*.9, 6+k*5.2, 1.5), 170, k+20)
    tb = glow((.80, .95, 1), 9., .3, True)
    for k in range(8):
        if k != 3: box((.05, 1.2, .04), (-3.3 if k % 2 else 3.9, 4.2+k*4.6, 2.05), tb, .01); box((.10, 1.3, .05), (-3.3 if k % 2 else 3.9, 4.2+k*4.6, 2.10), galv, .01)
    box((1.6, .02, 2.1), (3.2, Y1-.12, FL+1.05), glow((.75, .9, 1), 14., 0., True), 0)
    # litter
    for i in range(16): grid(lambda u, v, q=i: ((u-.5)*.16, (v-.5)*.05, .008*np.sin(u*5+q)+.008), 14, 3, paper(), loc=(r.choice([-.95, .85, 1.1, -1.2])+r.uniform(-.15, .15), r.uniform(1, 14), FL+.004), rot=(0, 0, r.uniform(0, 3)))
    # a parked tug silhouette + wall boxes
    for i in range(7): box((.18, .6, .8), (X0+.18, 4+i*4.1, .3), worn((.32, .33, .31), rough=.5, dirt=.6, dust=.6, scr=.6), .015)

def lookB(t): return dict(ev=keys(t, [(2.0, -.2), (2.25, 1.6), (2.7, 1.6), (3.4, 1.4), (7, 1.5)]), wb=(.98, 1, 1.04))

# ================================================================ C: inside the x-ray tunnel
def yC(t): return keys(t, [(7.3, .16), (7.62, .66), (8.35, 1.33), (9.5, 2.05), (10.0, 2.72), (10.3, 3.3)], False)
def shotC(f0, f1):
    world((0, 0, 0), 0); r = random.Random(8); W, H = 1.0, .72; fm = flapmat(); SL = 1.72
    def cam(t):
        p, a = shake(t, .8, 5); return trs((p[0], yC(t)+p[1], .375+p[2]), a[0]+1.2, a[1]-1, a[2]+1.4)
    cm = camera(f0, f1, cam, fstop=13, focus=1.); lip(cm, OWN); stub(cm, f0, f1, .5, 5)
    belt = box((.92, 14, .012), (0, 0, -.006), rubber_belt(.0065, scuff=.7), 0); bake(belt, f0-1, f1+1, lambda t: Matrix.Translation((0, yC(t), -.006)))
    st = steel(.30, (.42, .43, .43), brush=1, dirt=.55, scr=1.); st2 = steel(.36, (.36, .37, .37), brush=2, dirt=.7, scr=1.); dk = worn((.03, .032, .035), rough=.5, dirt=.6, dust=.5); L0, L1 = 0, 2.8
    box((.05, 3.2, .05), (-.485, 1.4, -.01), dk); box((.05, 3.2, .05), (.485, 1.4, -.01), dk)
    for a, b in ((L0, SL-.03), (SL+.03, L1)):
        y = a
        while y < b-.02:
            l = min(.56, b-y); q = r.uniform(.0, .003)
            for s in (-1, 1): box((.02, l-.004, H), (s*(W/2+.01+q), y+l/2, H/2), r.choice((st, st2)), .002)
            box((W+.04, l-.004, .02), (0, y+l/2, H+.01+q), r.choice((st, st2)), .002)
            for zz in np.arange(.08, H, .14):
                for s in (-1, 1): cyl(.007, .006, (s*(W/2+.0), y+.03, zz), st, (0, math.pi/2, 0), 12, .002)
            for xx in np.arange(-.42, .45, .14): cyl(.007, .006, (xx, y+.03, H), st, (0, 0, 0), 12, .002)
            y += .56
    # scanning slot: a recessed glowing ring and red positioning lines
    gl = glow((.62, 1, .80), 7., .5, True)
    for s in (-1, 1): box((.02, .012, H), (s*(W/2+.06), SL, H/2), gl, 0); box((.08, .004, H), (s*(W/2+.03), SL-.03, H/2), dk, 0); box((.08, .004, H), (s*(W/2+.03), SL+.03, H/2), dk, 0)
    box((W, .012, .02), (0, SL, H+.06), gl, 0); area((0, SL, H+.05), (0, 0, 0), (.9, .015), 2.2, (.62, 1, .80))
    red = glow((1, .03, .02), 26.)
    for s in (-1, 1): box((.0006, .0022, H-.02), (s*(W/2-.001), SL-.22, H/2), red, 0)
    box((W, .0022, .0006), (0, SL-.22, H-.001), red, 0); area((0, SL-.22, H-.004), (0, 0, 0), (.95, .003), .5, (1, .03, .02))
    for s in (-1, 1):   # small service lamps
        cyl(.022, .012, (s*.36, SL-.75, H-.004), glow((1, .95, .85), 20., .3, True), (0, 0, 0), 20, .002); cyl(.030, .010, (s*.36, SL-.75, H-.001), dk, (0, 0, 0), 20, .002)
    area((0, SL-.75, H-.02), (0, 0, 0), (.8, .05), 1.3, (1, .95, .86))
    box((.14, .0015, .05), (.0, 0, 0), dk, 0).hide_render = True
    lab = box((.002, .16, .05), (W/2-.002, SL-.45, .46), worn((.62, .44, .02), rough=.4, scr=1., dirt=.5), 0); text('KEEP CLEAR', .021, (W/2-.0035, SL-.45, .46), (math.pi/2, 0, -math.pi/2), plain((.02, .02, .02)))
    curtain(0, .99, H, .71, .3, yC, f0, f1+1, fm, seed=5, half=.30); curtain(2.72, .99, H, .71, .3, lambda t: yC(t)-2.72, f0, f1+1, fm, seed=9, half=.30)
    area((0, 3.9, .7), (math.pi/2, 0, math.pi), (3, 1.6), 300, (1, .97, .92), True)
    world((1, .97, .92), .02)
def lookC(t): return dict(ev=keys(t, [(7.3, 1.2), (7.6, 1.9), (8.2, 1.3), (9.5, 1.2), (10, .6)]), wb=(1, 1, 1), noise_white=keys(t, [(7.6, 0), (8.15, .4), (8.4, 6)], False) if t < 9 else keys(t, [(9.5, 5), (9.75, .2), (9.9, 0)], False))

# ================================================================ X: our own x-ray picture
@cached
def xm(c, k):
    s = N('xray'); a = s.n('VolumeAbsorption', Color=c, Density=float(k)); s.t.links.new(a.outputs[0], s.out.inputs['Volume']); return s.m
OR_ = (.97, .66, .26); GR = (.42, .82, .32); BL = (.16, .34, .86)
def shotX(f0, f1):
    world((1, 1, 1), 1.); sc = bpy.context.scene; sc.view_settings.view_transform = 'Standard'
    try: sc.view_settings.look = 'None'
    except Exception: pass
    sc.cycles.volume_step_rate = 10; sc.cycles.transparent_max_bounces = 200; sc.render.use_motion_blur = False
    org = lambda k: xm(OR_, k); grn = lambda k: xm(GR, k); blu = lambda k: xm(BL, k); r = random.Random(3)
    def hollow(f, th): return lambda p: (lambda d: np.maximum(d, -(d+th)))(f(p))
    def sd(f, lo, hi, h, m, loc=(0, 0, 0), rot=(0, 0, 0), name='x'): V, F = surfnet(f, lo, hi, h); return mesh(name, V, F, m, True, loc, rot)
    def rod(a, b, q, m): return tube([a, b], q, m)
    def ours():
        # shell with ribs, long axis along X, handle side at -X
        sz = (.72, .26, .47); P, Nn, F = rbox_pts(sz, .045, 90); rb = ss(.2, .55, np.sin((P[:, 2]/.47+.5)*math.pi*2*7-.5*math.pi)*.5+.5)*ss(0, .5, np.abs(Nn[:, 1]))*ss(.46, .38, np.abs(P[:, 0])/.72)
        P = P+Nn*(rb*.0065)[:, None]; mesh('o', P, F, org(95), True); mesh('i', P-Nn*.0032, F[:, ::-1], xm((1, 1, 1), 0), True)
        # shell wall: solidified mesh so only the wall absorbs
        bpy.data.objects.remove(bpy.context.scene.objects['i']); o = bpy.context.scene.objects['o']; m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0034; m.offset = -1
        # zipper teeth
        L = rounded_rect(.36, .235, .045, 400); beads([(a, 0, b) for a, b in L[::1]], [(0, -1, 0)]*len(L), .0021, blu(700), h=1.)
        tube([(a, 0, b) for a, b in L], .0035, org(60), cyclic=True)
        for z in (-.09, .09): rod((-.375, .10, z), (.31, .10, z), .0065, blu(75)); rod((-.36, .10, z), (.32, .10, z), .0045, grn(90))
        rod((-.385, .10, -.10), (-.385, .10, .10), .011, org(75))
        for x in (.33, .385):
            for z in (-.17, .17): cyl(.024, .022, (.385, .08*(1 if x < .36 else -1), z), org(75), (0, 0, .3)); cyl(.0035, .05, (.385, .08*(1 if x < .36 else -1), z), blu(380), (0, 0, 0), 12, 0); cyl(.003, .03, (.35, .05*(1 if x < .36 else -1), z), blu(300), (0, math.pi/2, 0), 12, 0)
        # top handle and the little camera in it
        tube([(-.36, 0, -.10), (-.382, 0, -.092), (-.392, 0, 0), (-.382, 0, .092), (-.36, 0, .10)], .010, org(85), smooth=True); box((.016, .02, .034), (-.389, 0, .02), blu(110), .003); cyl(.006, .010, (-.398, 0, .02), blu(380), (0, math.pi/2, 0), 20, .001); tube([(-.385, 0, .0), (-.35, .01, -.02), (-.345, .01, -.06), (-.33, 0, -.07)], .0016, blu(500), smooth=True); box((.045, .012, .03), (-.315, 0, -.08), grn(150), .003)
        # soft clothes: overlapping folded layers
        for i in range(9):
            cx, cz = r.uniform(-.24, .24), r.uniform(-.14, .14); a, b = r.uniform(.10, .17), r.uniform(.07, .12); an = r.uniform(-.5, .5)
            V, F = surfnet(lambda p, a=a, b=b, s=i: rboxd(p, (0, 0, 0), (a, .010, b), .010)+.006*fbm(p*18+s*5, 3, s), (-a-.03, -.03, -b-.03), (a+.03, .03, b+.03), .006); mesh('cloth', V, F, org(r.uniform(9, 17)), True, (cx, -.09+i*.021, cz), (0, an, 0))
        # flip-flops
        for k, (x, z, an) in enumerate(((.225, -.02, .22), (.285, .055, .42))):
            def sole(p): 
                w = .036+.010*np.sin((p[:, 2]+.02)*17)+.004; return np.maximum(np.maximum(np.abs(p[:, 0]-.006*np.sin(p[:, 2]*14))-w, np.hypot(np.maximum(np.abs(p[:, 2])-.09, 0), p[:, 0])-.040), np.abs(p[:, 1])-.008)
            sd(sole, (-.07, -.02, -.15), (.07, .02, .15), .0045, org(62), (x, .02+k*.03, z), (0, an, 0)); e = bpy.data.objects[-1] if False else None
            m = Matrix.Translation((x, .005+k*.03, z)) @ Matrix.Rotation(an, 4, 'Y')
            for s in (-1, 1): o = tube([(0, -.008, .062), (s*.018, -.03, .03), (s*.036, -.006, -.018)], .0052, org(120), smooth=True); o.matrix_basis = m
        # snorkel + diving mask
        mm = Matrix.Translation((-.215, -.03, -.125)) @ Matrix.Rotation(-.12, 4, 'Y')
        rr = rounded_rect(.078, .044, .036, 60); rr = [(a, 0, b+(.018 if abs(a) < .016 and b < 0 else 0)) for a, b in rr]
        for q, m_, y in ((.0055, org(150), 0), (.0032, blu(170), -.006)): o = tube([(a, y, b) for a, y0, b in rr], q, m_, cyclic=True); o.matrix_basis = mm
        for q, m_ in ((.0135, org(36)), (.0105, xm((1, 1, 1), 0))): o = tube([(-.105, .02, -.07), (-.07, .02, -.088), (-.0, .02, -.085), (.12, .02, -.055), (.24, .02, -.045), (.30, .02, -.03)], q, m_, smooth=True); o.matrix_basis = mm
        # hair dryer
        hd = Matrix.Translation((-.225, .03, .11)) @ Matrix.Rotation(.25, 4, 'Y')
        for q in (lathe([(.034, -.085), (.036, -.03), (.041, .03), (.036, .075), (.020, .09)], (0, 0, 0), org(110), rot=(0, math.pi/2, 0)), box((.034, .03, .10), (.02, 0, -.075), org(28), .008), cyl(.021, .034, (.045, 0, 0), blu(120), (0, math.pi/2, 0)), cyl(.004, .07, (.045, 0, 0), blu(500), (0, math.pi/2, 0), 12, 0), box((.02, .012, .03), (.02, 0, -.06), blu(120), .002)): 
            if q.type == 'MESH' and q.name.startswith('lathe'): sm = q.modifiers.new('s', 'SOLIDIFY'); sm.thickness = .003
            q.matrix_basis = hd @ q.matrix_basis
        o = tube([(-.03+.0022*0+.02*math.cos(a*2.2)-.0, .018*math.sin(a*2.2), .017*math.sin(a*2.2+.6)+0*a) if False else (-.055+a*.0016, .017*math.cos(a), .017*math.sin(a)) for a in np.linspace(0, 40, 260)], .0011, blu(900)); o.matrix_basis = hd
        o = tube([(.02, 0, -.12), (.03, .0, -.15), (.10, .0, -.13), (.13, 0, -.06), (.09, 0, -.02), (.13, 0, .03), (.20, .0, .03)], .0028, blu(260), smooth=True); o.matrix_basis = hd
        # bottles, razor, coins, belt, sunglasses case
        for x, z, h, q in ((.30, -.165, .13, .022), (.205, -.175, .11, .018)): cyl(q, h, (x, .05, z), org(30), (0, math.pi/2+.1, 0), 28, .005); cyl(q*.6, .018, (x-h/2-.008, .05, z), org(110), (0, math.pi/2+.1, 0), 24, .002)
        for i in range(6): cyl(.0115, .002, (.10+r.uniform(-.03, .05), .08, -.195+r.uniform(-.01, .016)), blu(900), (math.pi/2+r.uniform(-.5, .5), r.uniform(-.4, .4), 0), 24, 0)
        tube([(.12, .07, .19), (.20, .07, .205), (.29, .07, .17), (.31, .07, .13), (.25, .07, .12), (.17, .07, .15), (.10, .07, .16)], .004, org(120), smooth=True); tube([(.095, .07, .145), (.095, .07, .185), (.125, .07, .185), (.125, .07, .145)], .0024, blu(700), cyclic=True)
        tube([(-.05, .1, .205), (-.045, .1, .215), (-.03, .1, .217), (-.022, .1, .205), (-.034, .1, .192)], .0019, blu(900), smooth=True)
        gnome().location = (.02, -.01, -.005)
    def gnome():
        def mk():
            th = .0055
            def body(p):
                b = smin(ell(p, (0, 0, -.075), (.066, .056, .062)), ell(p, (0, 0, -.015), (.050, .044, .045)), .03)
                for s in (-1, 1): b = smin(b, cone(p, (s*.028, 0, -.125), (s*.030, 0, -.160), .024, .022), .012); b = smin(b, ell(p, (s*.037, -.016, -.176), (.027, .042, .014)), .008)
                for s in (-1, 1): b = smin(b, cone(p, (s*.050, 0, -.004), (s*.088, -.006, -.045), .017, .015), .010); b = smin(b, cone(p, (s*.088, -.006, -.045), (s*.056, -.045, -.068), .015, .0135), .008)
                return np.maximum(b, -(p[:, 2]+.186))
            def headf(p): return smin(ell(p, (0, 0, .045), (.040, .040, .038)), ell(p, (0, 0, .04), (.049, .012, .012)), .008)
            def hat(p):
                a = cone(p, (0, 0, .070), (.004, 0, .125), .047, .029); a = smin(a, cone(p, (.004, 0, .125), (.030, 0, .182), .029, .007), .012); return np.maximum(smin(a, ell(p, (0, 0, .066), (.054, .054, .010)), .006), 0*a+(.060-p[:, 2]))
            def beard(p): return smin(smin(ell(p, (0, -.036, .012), (.040, .018, .030)), cone(p, (0, -.043, .0), (.0, -.052, -.058), .026, .004), .015), ell(p, (0, -.045, .028), (.034, .010, .009)), .006)
            for f, k, lo, hi in ((body, 88, (-.12, -.08, -.20), (.12, .08, .06)), (headf, 80, (-.07, -.06, -.01), (.07, .06, .10)), (hat, 95, (-.075, -.075, .045), (.075, .075, .20)), (beard, 75, (-.06, -.09, -.08), (.06, .0, .055))): sd(hollow(f, th), lo, hi, .0024, grn(k*.8), name='gnome')
            sd(lambda p: ell(p, (0, -.052, .040), (.0115, .0115, .0125)), (-.03, -.08, .01), (.03, -.02, .07), .003, grn(120))
            a = [(.0655*math.cos(t), .056*math.sin(t), -.062) for t in np.linspace(0, 2*math.pi, 60)]; tube(a, .0055, grn(120), cyclic=True); tube([(-.014, -.062, -.073), (-.014, -.062, -.050), (.014, -.062, -.050), (.014, -.062, -.073)], .0026, blu(800), cyclic=True)
            # he wears sunglasses
            for s in (-1, 1): L = rounded_rect(.0165, .0125, .009, 32); tube([(s*.021+x, -.050, .054+z-.003*(x*s < 0)) for x, z in L], .0018, blu(1000), cyclic=True); cyl(.0145, .0022, (s*.021, -.050, .054), blu(210), (math.pi/2, 0, 0), 28, 0); tube([(s*.038, -.050, .058), (s*.047, -.02, .058), (s*.047, .02, .052)], .0015, blu(1000))
            tube([(-.006, -.052, .057), (0, -.053, .060), (.006, -.052, .057)], .0016, blu(1000)); cyl(.003, .10, (.0, 0, .02), blu(260), (0, 0, 0), 12, 0)
        return newobs(mk)
    E = newobs(ours)
    # neighbours on the belt
    nb = newobs(lambda: (sd(lambda p: np.abs(rboxd(p, (0, 0, 0), (.30, .13, .17), .1)+.012*fbm(p*7, 3, 2))-.0028, (-.36, -.18, -.22), (.36, .18, .22), .0032, org(80)), [sd(lambda p, s=i: rboxd(p, (0, 0, 0), (.09, .02, .07), .02)+.008*fbm(p*14+s*3, 3, s), (-.13, -.05, -.11), (.13, .05, .11), .006, org(20), (r.uniform(-.17, .17), 0, r.uniform(-.08, .08))) for i in range(7)], cyl(.034, .22, (.1, 0, -.02), grn(26), (0, 1.2, 0)), box((.17, .02, .12), (-.12, 0, .02), blu(28), .006), box((.13, .012, .06), (-.12, 0, .03), blu(60), .003)))
    P = keys
    def sx(t): return P(t, [(8.2, .95), (8.72, .02)], False) if t < 8.72 else P(t, [(8.72, .02), (8.80, -.13), (8.98, -.13), (9.10, -.02), (9.6, -.02)])
    bake(E, f0-1, f1+1, lambda t: Matrix.Translation((sx(t), 0, 0)) @ Matrix.Rotation(-.035, 4, 'Y')); bake(nb, f0-1, f1+1, lambda t: Matrix.Translation((sx(t)-.86, 0, -.05)) @ Matrix.Rotation(.1, 4, 'Y'))
    for z in (-.335, .335): box((4, .02, .012), (0, .2, z), grn(40), 0)
    cd = bpy.data.cameras.new('x'); cd.type = 'ORTHO'; cam = link(bpy.data.objects.new('x', cd)); cam.location = (0, -2, 0); cam.rotation_euler = (math.pi/2, 0, 0); sc.camera = cam
    for f in range(f0-1, f1+2):
        t = f/FPS; z = 0 if t < 9.2 else 1; cd.ortho_scale = 1.22-.60*ss(9.18, 9.27, t); cd.keyframe_insert('ortho_scale', frame=f); cam.location = (0, -2, .03*ss(9.18, 9.27, t)); cam.keyframe_insert('location', frame=f)
def lookX(t): return dict(ev=.10+keys(t, [(8.2, 2.5), (8.36, 0)]) if t < 9 else .10+keys(t, [(9.48, 0), (9.6, 2.5)]), dirtk=.35, bloom=.6, grain=1.6, noise_white=.8)


# ================================================================ D: apron, the throw, the hold
CY, RH, ZH, SILL, TOPZ, DW = 3.80, 1.98, 2.92, 1.34, 2.26, 1.34      # hull centre y/z, radius, door
def hy(z): return CY-math.sqrt(max(RH*RH-(z-ZH)**2, 0))
WY_ = -1.0
TF0, TF1 = 11.56, 12.17
P0, P1 = np.array((.05, .45, 1.26)), np.array((.10, 4.25, SILL+.26))
def poseD(t):
    """position, yaw, pitch, roll of our lens"""
    G = 9.81; T = TF1-TF0
    if t < TF0:
        x = keys(t, [(10.2, 0), (10.72, 0), (11.0, .10), (11.30, .22), (TF0, .05)]); y = keys(t, [(10.2, -.62), (10.5, -.02)], False) if t < 10.5 else keys(t, [(10.5, -.02), (10.7, .02), (10.95, -.02), (11.32, -.42), (TF0, .45)])
        z = keys(t, [(10.2, 1.33), (10.72, 1.33), (10.98, 1.52), (11.32, 1.12), (TF0, 1.26)])
        yaw = keys(t, [(10.2, 2), (10.75, 3), (11.0, -7), (11.32, -20), (TF0, -3)]); pit = keys(t, [(10.2, 1), (10.75, 2), (10.98, 4), (11.32, -16), (TF0, 15)]); rol = keys(t, [(10.2, 0), (10.74, 0), (11.0, -16), (11.32, -26), (TF0, -10)])
        return np.array((x, y, z)), yaw, pit, rol
    if t < TF1:
        u = t-TF0; p = P0+(P1-P0)*u/T; p[2] = P0[2]+((P1[2]-P0[2])/T+.5*G*T)*u-.5*G*u*u; k = u/T
        return p, -3+11*k, 15+keys(k, [(0, 0), (.36, 118), (.55, 146), (1, 152)], False), -10+24*k
    u = t-TF1; b1 = .115*abs(math.sin(min(u/.24, 1)*math.pi)) if u < .24 else .03*abs(math.sin(min((u-.24)/.13, 1)*math.pi)) if u < .37 else 0
    p = P1+np.array((.10*ss(0, .5, u), .42*(1-math.exp(-u*5)), b1-.07*ss(0, .36, u)))
    return p, 8+9*ss(0, .45, u), 167+keys(u, [(0, 0), (.24, 9), (.40, 15)]), 14+keys(u, [(0, 0), (.24, 96), (.37, 158), (.46, 150), (.58, 153)])
HITD = [TF1, TF1+.24, TF1+.37]

def hullmat():
    s = N('hull'); s.co(); o = s.obj; big = s.noise(1.1, 6, .6, 0, o); mid = s.noise(6, 6, .65, 0, o); st = s.noise(1, 5, .62, .25, s.mapv(scale=(16, 1.4, 1.2), vec=o)); sep = s.n('SeparateXYZ', Vector=o)
    low = s.rng(sep.outputs[2], 2.6, 1.0); g = s.m2('MULTIPLY', s.rng(s.m2('ADD', s.m2('MULTIPLY', st, .6), s.m2('MULTIPLY', mid, .4)), .44, .66), s.m2('ADD', .10, s.m2('MULTIPLY', low, .55)))
    band = s.m2('MULTIPLY', s.m2('GREATER_THAN', sep.outputs[2], 2.62), s.m2('LESS_THAN', sep.outputs[2], 2.98)); band2 = s.m2('MULTIPLY', s.m2('GREATER_THAN', sep.outputs[2], 3.02), s.m2('LESS_THAN', sep.outputs[2], 3.10))
    col = s.mix(s.rng(big, .3, .7), (.80, .80, .79), (.74, .745, .75)); col = s.mix(band, col, (.55, .10, .03)); col = s.mix(band2, col, (.03, .05, .12)); sc = s.scratches(.8)
    col = s.mix(s.m2('MULTIPLY', sc, .5), col, (.35, .35, .34)); col = s.mix(g, col, (.12, .10, .075))
    s.bsdf(col, s.m2('ADD', .22, s.m2('MULTIPLY', g, .5)), 0., s.bump(s.m2('ADD', s.m2('MULTIPLY', big, 4.), mid), .002, .35), coat=.3); return s.m

def shotD(f0, f1):
    sky(41, 205, .10, True, 1.4); r = random.Random(12)
    def cam(t):
        p, y, pi_, ro = poseD(t); a, b = shake(t, .7 if t < 10.7 else .35, 9); q = 0
        for h, k in zip(HITD, (1, .5, .25)): q += bumps(t, [h], k, 11, 13)
        return trs(np.array(p)+a+[q*.006, 0, q*.014], y+b[0]+q*1.2, pi_+b[1]+q*2.4, ro+b[2]+q*1.5)
    cm = camera(f0, f1, cam, fstop=16, focus=2.2); lip(cm, OWN); stub(cm, f0, f1, lambda t: .8 if t < 11 else 2.2 if t < 12.6 else .3, 2)
    asp = concrete((.27, .265, .25)); fr = worn((.36, .37, .38), rough=.42, metal=.9, scr=.9, dirt=.6, scol=(.7, .7, .7), dust=.4, ns=4.); dk = worn((.03, .032, .035), rough=.5, scr=.7, dirt=.6, scol=(.25, .25, .24), dust=.4); st = steel(.30, brush=1, dirt=.4); yel = worn((.62, .38, .015), rough=.42, scr=1., dirt=.6, scol=(.2, .19, .17), rust=.4)
    box((400, 400, .02), (0, 60, -.01), asp, 0)
    for i in range(-6, 9): box((.022, 60, .001), (i*3.6+.8, 10, .0008), plain((.03, .028, .025), .8), 0); box((60, .022, .001), (0, i*3.6-1.7, .0009), plain((.03, .028, .025), .8), 0)
    box((.16, 40, .0012), (-1.9, 5, .001), floorpaint((.62, .60, .55), .5), 0, (0, 0, .12)); box((.22, 40, .0012), (4.4, 5, .001), floorpaint((.5, .05, .03), .5), 0, (0, 0, -.3)); box((.12, 40, .0012), (-6, 5, .001), floorpaint((.62, .40, .03), .5), 0, (0, 0, .5))
    # terminal wall with the outlet
    cor = worn((.25, .32, .36), (.22, .29, .33), rough=.38, metal=.2, scr=.6, dirt=.28, scol=(.5, .52, .53), ns=1.4, streak=2, bump=.08); WY = -1.0
    def ribs(x0, x1, z0, z1): return grid(lambda u, v: (x0+(x1-x0)*u, WY-.03*ss(.35, .5, np.abs(((x0+(x1-x0)*u)*4 % 1)-.5)*2)+0*v, z0+(z1-z0)*v), int((x1-x0)*48), 2, cor, smooth=False)
    ribs(-2.6, -.60, 0, 2.5); ribs(.60, 13, 0, 2.5); ribs(-.60, .60, 1.75, 2.5); ribs(-.60, .60, 0, .9); box((15.8, .16, .16), (5.2, WY, 2.56), dk, .02); box((.2, .2, 2.6), (-2.6, WY, 1.3), dk, .02); box((15.6, 6, .1), (5.2, WY-3.05, 2.5), dk, 0)
    for s in (-1, 1): box((.10, .22, .92), (s*.55, WY+.02, 1.33), yel, .01)
    box((1.2, .22, .10), (0, WY+.02, 1.79), yel, .01); box((.98, .6, .02), (0, WY-.3, .935), dk, 0); box((1.3, .05, 1.3), (0, WY-.75, 1.35), plain((.004, .004, .004), 1), 0)
    curtain(WY+.0, 1.02, 1.72, .76, .34, lambda t: poseD(t)[0][1]-WY-.05, f0, 320, flapmat(), seed=7, half=.30, layers=1)
    for i in range(3): box((1.8, .06, .7), (6.2+i*3, WY+.03, 1.7), glass(.03, (.35, .42, .45), .25), .01)
    box((2.0, .1, 2.6), (3.6, WY+.03, 1.3), worn((.10, .16, .22), rough=.45, scr=.8, dirt=.6, ns=1.5), .01)
    # roller table (cart) we stand on
    for s in (-1, 1): box((.06, 1.75, .12), (s*.53, .02, .90), yel, .008)
    ro = cyl(.028, 1.0, (0, -.82, .925), steel(.26, (.5, .5, .49), .3, .5, 1), (0, math.pi/2, 0), 24, .002)
    for i in range(1, 17): inst(ro, (0, -.82+i*.105, .925), (0, math.pi/2, 0))
    for x in (-.5, .5):
        for y in (-.7, .8): box((.06, .06, .8), (x, y, .5), yel, .006); cyl(.12, .07, (x, y, .12), dk, (0, math.pi/2, 0), 28, .012)
    # hull with door opening
    hm = hullmat(); a_s = math.asin((ZH-SILL)/RH); a_t = math.asin((ZH-TOPZ)/RH)
    def hull(x0, x1, a0, a1, n, m, rr=RH, mat=hm, th=.012): return grid(lambda u, v: (x0+(x1-x0)*u, CY-rr*np.cos(a0+(a1-a0)*v), ZH-rr*np.sin(a0+(a1-a0)*v)), n, m, mat, thick=th)
    hull(-16, -DW/2, -2.6, 1.9, 60, 80); hull(DW/2, 16, -2.6, 1.9, 60, 80); hull(-DW/2, DW/2, -2.6, a_t, 30, 60); hull(-DW/2, DW/2, a_s, 1.9, 30, 24)
    P, Q = [], []
    def riv(x, a): P.append((x, CY-RH*math.cos(a)-.0055*math.cos(a), ZH-RH*math.sin(a)-.0055*math.sin(a))); Q.append((0, -math.cos(a), -math.sin(a)))
    seam = plain((.05, .05, .048), .7)
    for x in (-5.2, -3.9, -2.6, -1.35, -.80, .80, 1.35, 2.6, 3.9, 5.2):
        for a in np.arange(-1.0, 1.4, .0125):
            for d in (-.018, .018): riv(x+d, a)
        if abs(x) != .80: hull(x-.0012, x+.0012, -2.6, 1.8, 2, 60, RH+.0066, seam, 0)
    for a in (-.55, -.12, .30, a_t-.05, a_s+.05, 1.12):
        for x in np.arange(-6, 6, .026):
            if not (abs(x) > .85 and a in (a_t-.05, a_s+.05)): riv(x, a)
        if a not in (a_t-.05, a_s+.05): hull(-16, 16, a+.012, a+.0135, 40, 2, RH+.0066, seam, 0)
    beads(P, Q, .0042, worn((.62, .62, .61), rough=.35, dirt=.5, scr=0, ns=9.), h=.28)
    fm = steel(.33, (.47, .47, .46), brush=0, dirt=.6, scr=1.)
    for s in (-1, 1): hull(s*DW/2-.03, s*DW/2+.03, a_t-.02, a_s+.02, 3, 30, RH+.012, fm, .008); hull(s*DW/2-.004, s*DW/2+.004, a_t, a_s, 2, 30, RH-.03, dk, .05)
    for a in (a_t, a_s): hull(-DW/2-.03, DW/2+.03, a-.014, a+.014, 30, 3, RH+.012, fm, .008)
    box((DW, .16, .02), (0, hy(SILL)+.10, SILL-.012), fm, .004)
    red = plain((.45, .03, .02), .5); blk = plain((.02, .02, .02), .5)
    def dec(s_, size, x, a, m, r_=0): text(s_, size, (x, CY-(RH+.0085)*math.cos(a), ZH-(RH+.0085)*math.sin(a)), (math.pi/2-a, 0, r_), m)
    dec('DO NOT STEP', .035, -1.0, a_s-.10, red); dec('HOLD 2   MAX 890 KG', .040, .02, a_t-.10, blk); dec('OPEN', .03, 1.02, .55, red); hull(.92, 1.13, .61, .69, 8, 8, RH+.008, fm, .002)
    # door: same curved panel, hinged on top, swings outward and up
    D = newobs(lambda: (hull(-DW/2+.012, DW/2-.012, a_t+.006, a_s-.006, 30, 24, RH, hm, .012), hull(-DW/2+.03, DW/2-.03, a_t+.02, a_s-.02, 20, 16, RH-.07, worn((.36, .41, .31), (.34, .38, .29), rough=.4, scr=1., dirt=.3, ns=3., bump=.1), .01), [hull(x-.02, x+.02, a_t+.02, a_s-.02, 3, 16, RH-.10, fm, .03) for x in (-.5, -.17, .17, .5)], box((.30, .05, .06), (0, hy(1.55)+.13, 1.55), dk, .01)))
    hz = Matrix.Translation((0, hy(TOPZ), TOPZ)); hzi = hz.inverted()
    dop = lambda t: math.radians(keys(t, [(10, -49), (12.80, -49), (13.40, -10), (13.62, 0)], True) if t < 13.62 else 0)
    bake(D, f0-1, f1+1, lambda t: hz @ Matrix.Rotation(-dop(t), 4, 'X') @ hzi)
    # hold interior
    lin = worn((.60, .605, .57), (.56, .565, .53), rough=.42, scr=1.2, dirt=.30, scol=(.22, .21, .19), prints=.6, ns=2.6, bump=.10, streak=0, grain=90.); fl = worn((.42, .42, .41), rough=.38, metal=.9, scr=1.4, dirt=.6, scol=(.75, .75, .74), ns=3., bump=.4)
    y0 = hy(SILL)+.05; y1 = CY+1.15
    for i in range(-3, 4): box((1.20, y1-y0+.2, .02), (i*1.21, (y0+y1)/2+.1, SILL-.015), fl, .002); box((1.208, 5.45-1.96, .02), (i*1.21, (5.45+1.96)/2, TOPZ+.13), lin, .003); 
    for i in range(-3, 4): grid(lambda u, v, x=i*1.21: (x-.60+1.2*u, CY+1.20+.55*np.sin(v*1.75)-.06*np.cos(u*math.pi*2)*0, SILL+(TOPZ+.15-SILL)*v), 20, 14, lin, thick=.01)
    for i in (-3, -2, -1, 1, 2, 3): x = i*1.21; grid(lambda u, v, x=x: (x-.60+1.2*u, hy(SILL)+.10-(hy(SILL)-hy(TOPZ))*v, SILL+(TOPZ+.15-SILL)*v), 20, 10, lin, thick=.01)
    for i in range(-3, 4):
        x = i*1.21-.605
        if abs(x) > .65: box((.05, .03, 1.0), (x, hy(1.8)+.16, 1.80), fm, .004, (-.55, 0, 0))
        box((.05, 2.6, .02), (x, CY-.1, TOPZ+.112), fm, .003); box((.05, .02, 1.0), (x, CY+1.52, 1.85), fm, .004, (-.4, 0, 0))
    for q in (-.3, .35): box((8, .035, .012), (0, CY+q-.2, SILL), fm, .002)
    for s in (-1, 1): box((.05, 3.6, 2.2), (s*4.22, CY, 1.9), lin, 0)
    box((10, .03, .3), (0, 5.42, TOPZ), lin, 0)
    cyl(.07, .03, (-.5, CY-.2, TOPZ+.11), glow((1, .85, .6), 9., .3), bev=.004); point((-.5, CY-.2, TOPZ+.02), 26., (1, .82, .58), .05)
    P2, Q2 = [], []
    for i in range(-3, 4):
        for sx in (-.57, .57):
            for v in np.linspace(.04, .96, 9): P2.append((i*1.21+sx, CY+1.195+.55*math.sin(v*1.75), SILL+(TOPZ+.15-SILL)*v)); Q2.append((0, -1, 0))
            for y in np.arange(2.1, 5.4, .16): P2.append((i*1.21+sx, y, TOPZ+.119)); Q2.append((0, 0, -1)); P2.append((i*1.21+sx, y, SILL-.005)); Q2.append((0, 0, 1))
            if i:
                for v in np.linspace(.05, .95, 8): P2.append((i*1.21+sx, hy(SILL)+.107-(hy(SILL)-hy(TOPZ))*v, SILL+(TOPZ+.15-SILL)*v)); Q2.append((0, .8, .5))
    beads(P2, Q2, .008, steel(.3, prints=0, dirt=.2), h=.3)
    web = fabric((.45, .28, .03), weave=500, wear=.8)
    for k in range(9): tube([(1.85, y0+.1+k*.30, SILL), (1.88+.03*math.sin(k), y0+.12+k*.30, 1.8), (1.85, y0+.05+k*.30, TOPZ+.1)], .010, web, smooth=True); tube([(1.85, y0, SILL+.05+k*.115), (1.89, CY, SILL+.04+k*.115), (1.85, y1+.2, SILL+.05+k*.115)], .010, web, smooth=True)
    bl = [((-1.25, 4.6, 0), .3, suitcase((.46, .26, .68), (.05, .07, .17), 7, 51)), ((-1.05, 5.0, 0), 1.7, suitcase((.44, .25, .62), (.42, .40, .37), 9, 52)), ((-1.85, 4.2, 0), .9, softbag((.62, .34, .30), (.16, .05, .03), 53)), ((1.25, 4.9, 0), -.4, suitcase((.45, .27, .70), (.03, .03, .035), 11, 54, strap=(.5, .05, .04))), ((1.05, 4.45, 0), .5, softbag((.55, .32, .27), (.03, .045, .09), 55)), ((1.5, 4.1, 0), 1.2, carton((.44, .36, .32), 56)), ((-1.5, 4.95, .68), 1.2, softbag((.58, .32, .26), (.08, .10, .05), 57)), ((-1.75, 3.6, 0), 2.1, suitcase((.45, .27, .64), (.30, .03, .03), 7, 58))]
    for p, y, e in bl: e.location = (p[0], p[1], SILL+p[2]); e.rotation_euler = (0, 0, y)
    # people: hi-vis, seen from hands and backs
    hv = fabric((.78, .30, .02), (.70, .24, .02), weave=700, wear=.55); hvy = fabric((.62, .74, .03), (.55, .66, .03), weave=700, wear=.4); navy = fabric((.018, .024, .05), weave=700, wear=.5); band = worn((.62, .63, .62), rough=.3, metal=.3, scr=.5, dirt=.35, bump=.2); glm = worn((.58, .20, .03), (.50, .16, .025), rough=.75, scr=.3, dirt=.6, dcol=(.2, .17, .13), bump=.8, ns=9.)
    A = person(navy, hvy, fabric((.02, .025, .05), weave=700), .08, ((.10, .10), (.06, .05)), 3, band=band, gloves=glm, armmat=navy, hood=False)
    ear = worn((.55, .06, .03), rough=.3, dirt=.3)
    for s in (-1, 1): o = lathe([(0, .03), (.03, .028), (.036, .01), (.034, 0)], (s*.088, .01, 1.665), ear, rot=(0, s*math.pi/2, 0)); o.parent = A
    o = tube([(.09*math.cos(a), .01, 1.70+.115*math.sin(a)) for a in np.linspace(0, math.pi, 24)], .006, ear); o.parent = A
    def am(t):   # stands at our left; after the throw he is already turning to the next bag
        tw = keys(t, [(10.2, -.75), (11.32, -.55), (11.6, -.15), (11.95, 1.3), (12.5, 2.3), (13.6, 2.6)]); ln = keys(t, [(11.0, 0), (11.35, -.08), (11.6, .16), (12.0, .02), (12.8, .2), (14, .2)])
        return Matrix.Translation((-1.06-.55*ss(10.75, 10.5, t), .22+.10*ss(11.3, 11.6, t)-.25*ss(12, 13, t), 0)) @ Matrix.Rotation(tw, 4, 'Z') @ Matrix.Rotation(-ln, 4, 'X')
    bake(A, f0-1, f1+1, am)
    B = person(navy, hv, fabric((.3, .06, .02), weave=700), .22, ((.12, .0), (-.10, 0)), 6, band=band, gloves=glm, armmat=hv); bake(B, f0-1, f1+1, lambda t: Matrix.Translation((3.4+.35*(t-10), 1.5-.05*(t-10), .02*abs(math.sin(t*6)))) @ Matrix.Rotation(-1.45, 4, 'Z'))
    # his glove grabs us
    H = hand(dict(idx=(26, 46, 30), mid=(32, 48, 30), ring=(38, 52, 32), lit=(46, 54, 34)), (6, 18, 24), 1.35, glove=.0030, mat=glovemat(), res=.0014)
    sl = clothtube([(0, -.085, -.004), (0, -.17, 0), (.01, -.36, .02), (.03, -.62, .05)], [.050, .052, .058, .066], hvy, 7, .009); sl.parent = H; cf = clothtube([(0, -.05, -.004), (0, -.10, -.004)], [.046, .046], worn((.5, .06, .03), rough=.8, bump=.8, scr=0), 2, .004, nv=20); cf.parent = H
    def hd(t):
        p, y, pi_, ro = poseD(t); k = keys(t, [(10.50, 0), (10.74, 1), (TF0-.02, 1), (TF0+.16, 0)]); off = Vector((-.070, .112, -.034)).lerp(Vector((-.42, .22, .10)) if t < 11 else Vector((-.30, -.02, -.16)), 1-k)
        return trs(p, y, pi_, ro) @ Matrix.Translation(off) @ Euler((math.radians(-18), math.radians(12), math.radians(-52-(1-k)*20))).to_matrix().to_4x4() @ Matrix.Translation((0, -.085, .03))
    bake(H, f0-1, f1+1, hd)
    # apron clutter
    for (x, y) in ((-2.5, 1.6), (-3.4, 2.1), (2.6, 2.0), (5.5, 1.2)): 
        lathe([(.0, .52), (.022, .52), (.035, .46), (.11, .04), (.12, .035)], (x, y, 0), worn((.75, .16, .02), rough=.5, dirt=.5, scr=.5, dust=.2)); box((.34, .34, .035), (x, y, .018), dk, .01); lathe([(.062, .30), (.086, .19)], (x, y, .001), worn((.75, .75, .73), rough=.35, dirt=.4))
    def plane2():
        w = worn((.78, .78, .77), rough=.3, scr=0, dirt=.15, bump=.02, ns=.4)
        grid(lambda u, v: (-18+36*u, 1.95*np.cos(v*2*math.pi)*np.sqrt(np.clip(1-np.clip((u-.72)/.28, 0, 1)**2, 0, 1)*np.clip(u/.05, .0, 1)), 3.1+1.95*np.sin(v*2*math.pi)*np.sqrt(np.clip(1-np.clip((u-.72)/.28, 0, 1)**2, 0, 1)*np.clip(u/.05, 0, 1))), 80, 40, w)
        mesh('fin', [(-17.5, -.12, 4.6), (-13, -.12, 4.9), (-17, -.05, 10.4), (-19, -.05, 10.4), (-17.5, .12, 4.6), (-13, .12, 4.9), (-17, .05, 10.4), (-19, .05, 10.4)], BF, worn((.55, .10, .03), rough=.3, scr=0, dirt=.1)); box((5, 26, .3), (-1, 0, 2.3), w, .1, (0, 0, .12)); 
        for y in (-5, 5): cyl(1.0, 3.2, (1.4, y, 1.25), w, (0, math.pi/2, 0), 40, .1)
        for i in range(22): box((.26, .06, .36), (-11+i*.95, -1.93, 3.6), dk, .02)
    e = newobs(plane2); e.location = (-26, 6, 0); e.rotation_euler = (0, 0, 1.15); e2 = clone(e, (30, -14, 0), (0, 0, 2.7))
    def truck():
        w = worn((.62, .62, .60), rough=.4, dirt=.5, scr=.4, ns=1.5); box((2.2, 4.2, 1.9), (0, 0, 1.75), w, .05); box((2.1, 1.5, 1.7), (0, 3.0, 1.35), worn((.55, .10, .03), rough=.35, dirt=.4), .15); box((1.9, .05, .7), (0, 3.76, 1.75), glass(.02, (.2, .25, .28), .3), .02)
        for x in (-1, 1):
            for y in (-1.4, 2.8): cyl(.42, .28, (x*.95, y, .42), dk, (0, math.pi/2, 0), 32, .04)
    e = newobs(truck); e.location = (-8.5, 2.5, 0); e.rotation_euler = (0, 0, -.7)
    bd = worn((.45, .45, .43), rough=.6, scr=0, dirt=.2, ns=.3); box((90, 12, 9), (-60, -30, 4.5), bd, .05, (0, 0, .5)); box((86, .4, 2.6), (-58, -23.5, 6), glass(.02, (.2, .27, .32), .1), 0, (0, 0, .5)); box((60, 10, 7), (-10, 70, 3.5), bd, .05)
def lookD(t):
    if t < 11.75: e = keys(t, [(10.2, 3.2), (10.42, 2.2), (10.95, .55), (11.4, .15), (11.75, -.1)])
    else: e = keys(t, [(11.75, -.1), (12.1, .1), (12.75, 1.3), (13.4, 2.1), (13.60, 2.1), (13.68, -8)])
    return dict(ev=e, wb=(1.07, 1, .90))

# ================================================================ E: arrivals
RC, LS, ZB = 1.30, 1.45, .42
def yE(t): return keys(t, [(14.15, .10), (20.6, 5.05)], False)
def track(s):
    """centre line of the carousel: out of the wall, right-hand U-turn, back. returns x,y,heading(rad, 0=+Y, clockwise positive)"""
    if s < LS: return 0., s, 0.
    a = (s-LS)/RC
    if a < math.pi: return RC-RC*math.cos(a), LS+RC*math.sin(a), a
    return 2*RC, LS-(s-LS-math.pi*RC), math.pi
def shotE(f0, f1):
    world((.10, .16, .30), .5); r = random.Random(14); fm = flapmat()
    look = lambda t: keys(t, [(14, 0), (15.6, -4), (16.6, 10), (18.2, 34), (19.4, 38), (20.2, 30)])
    def cam(t):
        s = yE(t); x, y, h = track(s); p, a = shake(t, .5, 14); b = bumps(t, [14.95, 16.1, 17.35, 18.5, 19.5], .5, 5, 7)+bumps(t, [20.02], 1.6, 6, 8)
        return trs((x+p[0], y+p[1], ZB+.385+p[2]+b*.003), -math.degrees(h)+look(t)+a[0], keys(t, [(14, 2), (15.2, 6), (15.9, 2), (17.2, -5), (18.7, -8), (19.6, -8), (20.1, 2)])+a[1]+b*.5, a[2]*.8+1.5+b*.3)
    cm = camera(f0, f1, cam, fstop=16, focus=2.0); lip(cm, OWN); stub(cm, f0, f1, .45, 3)
    st = steel(.24, (.56, .56, .55), brush=2, dirt=.07, scr=.7); dk = worn((.03, .031, .033), rough=.45, scr=.9, dirt=.5, scol=(.3, .3, .29)); fr = worn((.36, .37, .38), rough=.42, metal=.9, scr=.9, dirt=.4)
    # moving plates
    pm = rubber_belt(.011, (.040, .040, .041), .95, 0); TL = 2*LS+math.pi*RC+1.6; n = int(TL/.21)
    def plate(u, v): x = (u-.5)*1.02; return x, (v-.5)*.36+.085*(1-(x/.51)**2)-.05, .010*(1-v)*0+.016*v-.006
    P0_ = grid(plate, 26, 6, pm, 'plate', thick=.007)
    for i in range(n):
        o = P0_ if i == 0 else inst(P0_)
        def fn(t, i=i):
            s = (yE(t)-.4+i*TL/n) % TL-.8; x, y, h = track(s); return Matrix.Translation((x, y, ZB-.020)) @ Matrix.Rotation(-h, 4, 'Z')
        o.rotation_mode = 'QUATERNION'
        bake(o, f0-1, f1+1, fn)
    # rims following the track
    pts = [track(s)[:2] for s in np.linspace(-.6, 2*LS+math.pi*RC+.6, 160)]
    for sg in (1, -1):
        e = .515; prof = [(e, ZB-.10), (e, ZB+.018), (e+.012, ZB+.030), (e+.055, ZB+.030), (e+.066, ZB+.020), (e+.066, ZB-.02)]; sweep(pts, [(sg*a, z) for a, z in prof][::sg], dk); sweep(pts, [(sg*a, z) for a, z in ((e+.060, ZB-.015), (e+.10, ZB-.02), (e+.17, .10), (e+.17, .0))][::sg], st)
        sweep(pts, [(sg*(e+.172), .0), (sg*(e+.172), .085), (sg*(e+.150), .09)][::sg], dk)
    box((1.4, 1.2, .3), (RC, .8, .2), st, .02)
    # wall behind, two openings
    lam = worn((.60, .61, .60), (.55, .56, .55), rough=.32, scr=.5, dirt=.18, scol=(.4, .4, .39), prints=.8, bump=.03, ns=1.3, dcol=(.2, .17, .13)); acc = worn((.03, .12, .16), rough=.35, scr=.6, dirt=.3, scol=(.3, .4, .42), prints=.8, ns=1.6)
    WZ = ZB+.86
    for x0, x1 in ((-9, -.56), (.56, 2*RC-.56), (2*RC+.56, 12)): panelwall(x0, x1, -.10, 0, WZ, lam, 1.1)
    panelwall(-9, 12, -.10, WZ+.01, WZ+.5, acc, 1.5); panelwall(-9, 12, -.10, WZ+.52, 4.6, lam, 1.5)
    for X in (0, 2*RC):
        for s in (-1, 1): box((.06, .16, .9), (X+s*.56, -.05, ZB+.42), st, .006)
        box((1.18, .16, .06), (X, -.05, WZ-.01), st, .006)
    curtain(.0, 1.06, WZ-.04, .81, .42, lambda t: yE(t)+.03, f0, f0+50, fm, seed=11, half=.30); curtain(.0, 1.06, WZ-.04, .81, .42, lambda t: 0, f0, f0+1, fm, seed=12, xc=2*RC, layers=1)
    # hall shell
    X0, X1, Y1, ZC = -9, 12, 13.5, 4.4
    fl = N('terrazzo'); fl.co(); v = fl.n('TexVoronoi', Vector=fl.obj, Scale=150.); v2 = fl.n('TexVoronoi', Vector=fl.obj, Scale=85.); sep = fl.n('SeparateXYZ', Vector=v.outputs['Color']); c = fl.mix(fl.rng(sep.outputs[0], .55, .6), (.40, .39, .375), (.50, .49, .47)); c = fl.mix(fl.rng(sep.outputs[1], .80, .84), c, (.12, .115, .11)); c = fl.mix(fl.rng(fl.n('SeparateXYZ', Vector=v2.outputs['Color']).outputs[2], .93, .95), c, (.34, .2, .13))
    br = fl.n('TexBrick', {'offset': 0.}, Vector=fl.obj, Scale=1., Mortar_Size=.0022, Brick_Width=1.2, Row_Height=1.2); jt = br.outputs['Fac']; wet = fl.rng(fl.noise(.9, 6, .65, .8), .5, .75); sm = fl.noise(3, 7, .7, .6); c = fl.mix(jt, c, (.06, .055, .05)); c = fl.mix(fl.m2('MULTIPLY', wet, .35), c, (.10, .095, .085)); sk = fl.scratches(.25); c = fl.mix(sk, c, (.12, .115, .11))
    fl.bsdf(c, fl.m2('SUBTRACT', fl.rng(sm, .3, .75, .13, .34), fl.m2('MULTIPLY', wet, .09)), 0., fl.bump(fl.m2('SUBTRACT', fl.m2('MULTIPLY', sm, .5), jt), .0005, .4)); box((X1-X0, Y1+.3, .02), ((X0+X1)/2, Y1/2-.1, -.01), fl.m, 0)
    cl = worn((.60, .60, .58), rough=.8, scr=0, dirt=.08, bump=.05, ns=.8); box((X1-X0, Y1+.3, .05), ((X0+X1)/2, Y1/2, ZC+.35), plain((.05, .05, .055), .9), 0)
    for i in range(int((X1-X0)/.30)): box((.06, Y1, .16), (X0+.15+i*.30, Y1/2, ZC), worn((.42, .28, .16), (.36, .23, .125), rough=.5, scr=.1, dirt=.1, streak=1, ns=1.3, bump=.1), .003)
    gl = glow((1, .90, .76), 26., 0., True)
    for i in range(5):
        for j in range(4): 
            if (i*3+j*5) % 7 != 5: cyl(.085, .03, (-6.6+i*4.2, 1.6+j*3.3, ZC-.10), gl, bev=0); cyl(.11, .10, (-6.6+i*4.2, 1.6+j*3.3, ZC-.05), dk, bev=0); spot((-6.6+i*4.2, 1.6+j*3.3, ZC-.13), (-6.6+i*4.2, 1.6+j*3.3, 0), 520, 1.9, (1, .88, .74), .08, .6)
    # windows, blue snowy dusk
    fw = worn((.10, .105, .11), rough=.4, dirt=.2, scr=.4); gls = glass(.0, (.92, .96, .97), .10)
    for i in range(15): box((.07, .14, ZC), (X0+i*1.5, Y1, ZC/2), fw, .006)
    for z in (.05, 1.1, 3.2): box((X1-X0, .14, .07), ((X0+X1)/2, Y1, z), fw, .006)
    box((X1-X0, .012, ZC), ((X0+X1)/2, Y1, ZC/2), gls, 0)
    sn = N('snow'); sn.bsdf((.80, .84, .90), .8, 0., sn.bump(sn.noise(3, 8, .7), .05, .7), sss=.0); grid(lambda u, v: (X0-14+48*u, Y1+.12+40*v,   .22+.55*np.exp(-v*18)*(1+.8*fbm(np.stack([u*40, v*0, u*0], -1), 3, 5))+.16*fbm(np.stack([u*30, v*30, u*0], -1), 4, 2)), 260, 120, sn.m)
    box((80, .2, 26), (0, Y1+42, 12), glow((.13, .22, .42), 1.0, 0.), 0); area((2, Y1+6, 7), (math.radians(-58), 0, 0), (20, 6), 420, (.45, .62, 1))
    for x, y in ((-6, 9), (3.4, 7), (11, 10), (16, 16), (-13, 15)): cyl(.05, 5, (x, Y1+y, 2.5), fw, bev=0); box((.5, .25, .08), (x-.2, Y1+y, 5), glow((1, .60, .25), 60., 0.), 0); point((x-.2, Y1+y, 4.85), 380, (1, .60, .25), .15)
    for k, (x, y) in enumerate(((-4, 5.5), (1.2, 5.8), (7, 5.2))):   # parked cars under snow
        V, F = surfnet(lambda p: smin(rboxd(p, (0, 0, .55), (2.05, .85, .38), .25), rboxd(p, (-.15, 0, 1.05), (1.15, .74, .38), .32), .15)+.05*fbm(p*2.5, 3, k), (-2.4, -1.2, 0), (2.4, 1.2, 1.8), .06); mesh('car', V, F, sn.m if k != 1 else worn((.12, .02, .02), rough=.3, dirt=.5, dcol=(.6, .62, .65)), True, (x, Y1+y, .1), (0, 0, .1*k)); 
        for s in (-1, 1):
            for q in (-1.25, 1.3): cyl(.33, .22, (x+q, Y1+y+s*.76, .36), plain((.015, .015, .016), .8), (math.pi/2, 0, .1*k), 28, .04)
            for q, l in ((-.62, .72), (.24, .78)): box((l, .03, .30), (x+q, Y1+y+s*.735+.1*k*q, 1.13), plain((.02, .03, .045), .15), .05, (s*.16, 0, .1*k))
        box((.03, 1.15, .32), (x-1.33, Y1+y-.13*k, 1.12), plain((.02, .03, .045), .15), .05, (0, .5, .1*k))
        for s in (-1, 1): box((.10, .05, .12), (x+2.0, Y1+y-.0+s*.6, .65), glow((1, .08, .04), 8. if k == 1 else .4), 0)
    fk = mesh('flake', [(0, 0, 1), (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, -1)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)], glow((.75, .84, 1), .9), True); fk.location = (0, -40, 0)
    NF = 2600; q = np.random.RandomState(5); pos = np.stack([q.uniform(-14, 18, NF), Y1+.4+q.rand(NF)**1.5*13, q.uniform(0, 14, NF)], -1); sz = q.uniform(.012, .032, NF); oct_ = np.array([(0, 0, 1), (1, 0, 0), (0, 1, 0), (-1, 0, 0), (0, -1, 0), (0, 0, -1)], float); fc = np.array([(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)])
    for g in range(4):
        m = np.arange(NF) % 4 == g; V = (pos[m][:, None]+oct_[None]*sz[m][:, None, None]).reshape(-1, 3); F = (fc[None]+np.arange(m.sum())[:, None, None]*6).reshape(-1, 3); o = mesh('snowfall', V, F, fk.data.materials[0]); bake(o, f0-1, f1+1, lambda t, g=g: Matrix.Translation(((t-14)*(.35+.12*g)-1.5+.15*math.sin(t*1.3+g), 0, -(t-14)*(.75+.1*g))))
    # the sign: wrong city
    def sign(x, y, z, yaw, num, city, sub):
        def mk():
            bk = worn((.014, .015, .017), rough=.28, scr=.4, dirt=.2, prints=.6, dust=.5); box((2.5, .14, .62), (0, 0, 0), bk, .012); box((2.52, .15, .03), (0, 0, .315), st, .004); box((2.52, .15, .03), (0, 0, -.315), st, .004)
            for s in (-1, 1): cyl(.012, 2.4, (s*.9, 0, 1.5), st)
            for s, a in ((-1, 0), (1, math.pi)):
                w = glow((1, .97, .90), 3.0); ye = glow((1, .60, .04), 3.2)
                box((.46, .006, .50), (-s*-0.98 if s < 0 else .98, s*.072, 0), ye, .004) if s < 0 else box((.46, .006, .50), (.98, .072, 0), ye, .004)
                text(num, .50, ((-.98 if s < 0 else .98), s*.0765, .0), (math.pi/2, 0, a), plain((.01, .01, .01)))
                text(city, .275, ((-.68 if s < 0 else .68), s*.072, .09), (math.pi/2, 0, a), w, 'LEFT', spacing=1.03); text(sub, .105, ((-.67 if s < 0 else .67), s*.072, -.17), (math.pi/2, 0, a), ye, 'LEFT', spacing=1.06)
        e = newobs(mk); e.location = (x, y, z); e.rotation_euler = (0, 0, yaw); return e
    for o in list(bpy.data.objects):
        if o.name.startswith('box') and False: pass
    sign(.25, 5.0, 2.42, .03, '3', 'REYKJAVIK', '14:20   LAST BAGS   -11 C'); sign(9.2, 7.2, 2.55, -1.2, '4', 'CLOSED', 'NO FLIGHTS')
    br_ = worn((.40, .40, .39), (.37, .37, .365), rough=.42, metal=.85, scr=.5, dirt=.10, scol=(.6, .6, .59), prints=.5, bump=.03, ns=2.)
    # columns, seats, trolleys, bin
    for x, y in ((-3.4, 6.4), (6.6, 6.2), (-3.4, 11.4), (6.6, 11.4)): cyl(.30, ZC, (x, y, ZC/2), lam, seg=48, bev=0); cyl(.315, .22, (x, y, .11), dk, seg=48, bev=.004); cyl(.303, .9, (x, y, 1.0), br_, seg=48, bev=0)
    def seats(k):
        for i in range(k):
            for rot, p, s in ((.12, (i*.58, .02, .43), (.50, .46, .03)), (1.36, (i*.58, .27, .68), (.50, .46, .03))): o = box(s, p, worn((.13, .13, .14), rough=.42, metal=.6, scr=.6, dirt=.15, prints=.5), .014, (rot, 0, 0))
            box((.03, .42, .03), (i*.58-.29, .05, .62), dk, .01)
        box((k*.58, .07, .06), ((k-1)*.29, .1, .36), dk, .01)
        for x in (0, (k-1)*.58): box((.05, .06, .36), (x, .1, .18), fr, .006); box((.06, .6, .03), (x, .1, .015), fr, .01)
    s1 = newobs(lambda: seats(5)); s1.location = (-2.6, 8.6, 0); s1.rotation_euler = (0, 0, math.pi); clone(s1, (3.6, 8.7, 0), (0, 0, math.pi)); clone(s1, (4.6, 12.3, 0)); clone(s1, (10.6, 3.2, 0), (0, 0, -math.pi/2))
    def trolley():
        for s in (-1, 1): tube([(s*.27, -.42, .98), (s*.27, -.38, .5), (s*.26, -.30, .14), (s*.20, .50, .12)], .014, st, smooth=False); cyl(.06, .03, (s*.24, -.34, .06), dk, (0, math.pi/2, 0)); 
        tube([(-.27, -.42, .98), (-.27, -.47, 1.03), (.27, -.47, 1.03), (.27, -.42, .98)], .017, worn((.55, .10, .03), rough=.4, scr=.6), smooth=False); cyl(.05, .03, (0, .46, .05), dk, (0, math.pi/2, 0)); 
        for i in range(6): tube([(-.21+i*.084, -.30, .15), (-.17+i*.068, .50, .13)], .006, st)
        for z in (.35, .6, .8): tube([(-.27, -.36, z), (.27, -.36, z)], .008, st)
        box((.40, .012, .20), (0, -.40, .70), worn((.03, .12, .16), rough=.3, scr=.6), .006)
    T = newobs(trolley); T.location = (5.2, 3.3, 0); T.rotation_euler = (0, 0, .9)
    for i in range(6): clone(T, (-5.6+i*.0, 5.2+i*.26, 0), (0, 0, math.pi+r.uniform(-.03, .03)))
    cyl(.22, .8, (4.75, 6.0, .4), br_, bev=.01); cyl(.225, .1, (4.75, 6.0, .84), dk, bev=.02)
    # poster boxes on our wall and an exit at the right
    for k, x in enumerate((4.6, 6.4)): box((1.3, .08, 1.7), (x, -.06, 1.65), fw, .01); box((1.2, .02, 1.6), (x, -.015, 1.65), glow(((.9, .55, .28), (.28, .55, .75))[k], 1.6), 0); text(('WARM\nWELCOME', 'STAY\nA WHILE')[k], .20, (x, -.002, 1.85), (math.pi/2, 0, math.pi), plain((.03, .025, .03)), spacing=1.02)
    box((.1, 3.4, 2.7), (X1, 8.5, 1.35), glow((.55, .7, 1), 1.6), 0); panelwall_y = box((.2, 6.5, 4.6), (X1, 3.3, 2.3), acc, .01); box((.2, 3.4, 4.6), (X1, 11.9, 2.3), lam, .01); text('EXIT', .3, (X1-.12, 8.5, 2.95), (math.pi/2, 0, -math.pi/2), glow((.2, 1, .45), 5.)); box((.1, 14, 4.6), (X0, 6.7, 2.3), lam, 0)
    # things on the far wall
    for y, (c1, a_) in zip((1.6, 4.2), (((.95, .60, .32), 'SEE YOU\nSOON'), ((.35, .62, .80), 'MIND THE\nCOLD'))):
        box((.06, 1.25, 1.85), (X1-.13, y, 1.75), fw, .01); box((.02, 1.15, 1.75), (X1-.165, y, 1.75), glow(c1, 1.7), 0); text(a_, .20, (X1-.18, y, 1.9), (math.pi/2, 0, -math.pi/2), plain((.02, .03, .05)))
    cyl(.085, .52, (X1-.22, 6.1, .85), worn((.5, .02, .015), rough=.25, dirt=.2), bev=.02); box((.03, .3, .3), (X1-.115, 6.1, 1.6), worn((.5, .02, .015), rough=.3), .003)
    for y in (.6, 2.9, 5.2): spot((X1-.8, y, ZC-.15), (X1-.1, y, 1.2), 160, 1.1, (1, .86, .70), .05, .7)
    # the last passenger leaves
    navy = fabric((.02, .026, .05), weave=500, wear=.3); L = person(fabric((.03, .035, .05), weave=600), fabric((.16, .14, .11), weave=300), fabric((.35, .04, .03), weave=350), .24, ((.22, .10), (-.12, .02)), 21); T2 = clone(T, (0, 0, 0))
    def lm(t): return Matrix.Translation((4.3+1.0*(t-14), 7.2+.22*(t-14), .025*abs(math.sin(t*5.4)))) @ Matrix.Rotation(-1.36+.03*math.sin(t*5.4), 4, 'Z')
    bake(L, f0-1, f1+1, lm); bake(T2, f0-1, f1+1, lambda t: Matrix.Translation((4.3+1.0*(t-14)+.78, 7.2+.22*(t-14)+.17, 0)) @ Matrix.Rotation(-1.36, 4, 'Z'))
    # other forgotten things on the carousel
    def ride(e, off, x, yaw):
        def fn(t):
            a, b, h = track(yE(t)+off); return Matrix.Translation((a, b, ZB+.003)) @ Matrix.Rotation(-h, 4, 'Z') @ Matrix.Translation((x, 0, 0)) @ Matrix.Rotation(yaw, 4, 'Z')
        bake(e, f0-1, f1+1, fn)
    ride(carton((.42, .34, .28), 61), 1.75, .10, .5); ride(suitcase((.44, .25, .62), (.42, .06, .16), 9, 62), 3.9, -.12, 1.9)
    # wet floor marks + slush near the belt
    # the stranger
    coat = fabric((.10, .085, .065), (.07, .06, .045), weave=700, fuzz=.25, wear=.2); jean = fabric((.028, .045, .085), (.045, .07, .12), weave=1200, wear=.5); bm = worn((.09, .045, .022), (.05, .026, .014), rough=.42, scr=.8, dirt=.5, dcol=(.45, .46, .48), ns=6., bump=.5)
    S = person(jean, coat, fabric((.25, .04, .035), weave=260), .06, ((.0, .0), None), 33, cf=.42, boots=bm, hood=False, head='hood')
    def sm_(t):
        k = keys(t, [(18.95, 0), (19.62, 1)]); a, b, h = track(5.05); c = Vector((a, b, 0)); out = Vector((-math.cos(h)*-1, 0, 0)); px, py = 3.30+(1-k)*.35, 1.95-(1-k)*1.05
        return Matrix.Translation((px, py, .02*abs(math.sin(t*6))*(k < 1))) @ Matrix.Rotation(math.radians(78-60*(1-k)), 4, 'Z') @ Matrix.Rotation(-.16*ss(19.4, 20.1, t), 4, 'X')
    bake(S, f0-1, f1+1, sm_)
    H = hand(dict(idx=(14, 22, 16), mid=(18, 26, 18), ring=(24, 30, 20), lit=(28, 34, 22)), (10, 10, 12), 1.15)
    sl = clothtube([(0, -.075, -.004), (0, -.18, 0), (.01, -.36, .01), (.03, -.66, .05)], [.052, .056, .064, .074], coat, 9, .007, fold_scale=.6); sl.parent = H; rb = clothtube([(0, -.062, -.004), (0, -.10, -.004)], [.040, .042], fabric((.30, .29, .27), weave=300), 4, .002, nv=24); rb.parent = H
    def hh(t):
        k = keys(t, [(19.25, 0), (20.18, 1), (20.6, 1.12)]); s = yE(t); x, y, h = track(s); L_ = Matrix.Translation((x, y, ZB+.385)) @ Matrix.Rotation(-h+math.radians(look(t)), 4, 'Z')
        g = keys(t, [(19.80, 0), (20.30, 1)])      # the hand tips over the top edge: the palm closes the lens
        off = Vector((1.3, -.3, 1.1)).lerp(Vector((.20, .55, .25)), keys(t, [(19.2, 0), (19.55, 1)])).lerp(Vector((.012, .100, .060)), k).lerp(Vector((-.014, .037, .004)), g)
        return L_ @ Matrix.Translation(off) @ Euler((math.radians(-28+10*k+92*g), math.radians(-14+10*g), math.radians(168-16*(1-k)+8*g))).to_matrix().to_4x4() @ Matrix.Translation((0, -.115+.055*g, .02-.008*g))
    bake(H, f0-1, f1+1, hh)
def lookE(t): return dict(ev=keys(t, [(14, 1.6), (14.7, 1.5), (15.4, .85), (20.1, .85), (20.35, -1.2), (20.55, -9)]), wb=(.98, 1, 1.03))

SHOTS = [('checkin', 0, 60, shotA, lookA), ('hall', 60, 219, shotB, lookB), ('tunnel', 219, 246, shotC, lookC), ('xray', 246, 288, shotX, lookX), ('tunnel2', 288, 306, shotC, lookC), ('throw', 306, 414, shotD, lookD), ('arrivals', 424, 618, shotE, lookE)]
TOTAL = 630      # frames outside the shots are black
