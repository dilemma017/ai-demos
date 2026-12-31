"""One More Look, second cut. Frame intervals have exclusive out-points."""
FPS=60
DIALOGUE=False
SHOTS=[
    ('spark',0,57,40),('drop',57,100,32),('startle',100,146,40),
    ('friends',146,269,32),('bottles',269,432,32),('wick',432,708,34),
    ('climb',708,972,30),('peek',972,1039,40),('lights',1039,1144,28),
    ('answer',1144,1250,40),('willow',1250,1386,40),('glow',1386,1482,40)]
RANGES={n:(a,b) for n,a,b,_ in SHOTS}
END=SHOTS[-1][2]
HUSH=RANGES['peek'][0]
BLOOM=RANGES['willow'][0]
def shot_of(f):
    return next(n for n,a,b,q in SHOTS if a<=f<b)
def virtual(f):
    # Drives the existing set visibility switches independently of new timing.
    n=shot_of(f)
    if n=='spark':return 20
    if n=='drop':return 62
    if n=='startle':return 120
    if n=='friends':return round(302.4+(f-163)*(399-302.4)/68) if f<231 else f+168
    if n=='bottles':return f+168
    if n=='wick':return round(wicksec(f)*60)
    if n=='climb':return round(flightsec(f)*60)
    if n=='peek':return 1200+int((f-HUSH)*59/(1039-HUSH))
    if n=='lights':return 1259+int((f-1039)*68/105)
    if n=='answer':return 1327+int((f-1144)*53/106)
    if n=='willow':return 1380+int((f-BLOOM)*70/136)
    if n=='glow':return 1450+int((f-1386)*50/96)
def ease(x):
    u=max(0.,min(1.,x))
    return u*u*(3-2*u)
def wicksec(f):
    # Keep the second puff and the beat of relief in real time.
    return (f+168)/60+.4*ease((f-585)/49)
def flightsec(f):
    s=(f-708)/60
    return 15+s+.6*ease((s-.46)/3.43)
