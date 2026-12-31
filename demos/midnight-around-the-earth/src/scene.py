"""Camera, sky, clock and every firework event -> bin/*.bin for the renderer. Times come from timeline.py only."""
import numpy as np,csv,json,ephem,struct,sys
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
import timeline as T
B=T.BEAT; NF=T.NF; t=np.arange(NF)/T.FPS; b=t/B; RE=6371.0
rng=np.random.default_rng(2027)
D={k:json.load(open(f'bin/{k}.json')) for k in('sydney','istanbul','newyork','hawaii')}
# ---- high path: beat, lat, lon (west is falling)
PATH=[(0,2.6,-158.2),(1.9,1.0,-159.5),(4,-25,-183),(6,-32,-203),(8,-33.8535,-208.784),(12,-33.8535,-208.784),(14.0,-28,-210),(15.8,-3,-227),(17.3,17,-247),(19,24,-265),(21,29,-288),(22.4,37,-315),(23.4,41.018,-331.01),(28.4,41.018,-331.01),
 (30.2,44,-339),(32,47,-349),(34,42,-362),(35.8,22,-381),(37.4,-13,-392),(38.9,-13,-403),(40.1,8,-417),(41.3,33,-430),(42.2,40.706,-434.01),(46.8,40.706,-434.01),(48.6,38,-444),(50,31,-464),(51.1,27,-489),(52.2,21.6,-513.5),(52.9,20.65,-516.5),(54.5,20.4,-517.3),(56.1,-3,-531),(57.2,9,-555),(60,12,-566)]
# ---- beat, range km, tilt, heading, local offset E,N (m)
KEY=[(0,620,63,252,0,0),(1.9,900,60,258,0,0),(3.4,3900,30,272,0,0),(4.6,4100,21,280,0,0),(5.8,1500,26,278,0,0),(6.7,220,40,274,0,0),(7.5,24,57,269,-400,0),(8.2,3.3,69,263,-300,-40),(9.4,1.75,75,257,-380,-40),(11,1.42,77,246,-470,-70),(11.8,1.9,74,243,-460,-60),(12.7,9.5,62,250,-200,0),(13.6,95,44,268,0,0),(14.6,1000,27,296,0,0),(15.9,5200,15,328,0,0),
 (18,8200,10,348,0,0),(20.3,7400,14,345,0,0),(21.8,3900,24,322,0,0),(22.8,700,36,300,0,0),(23.7,60,52,286,-300,-100),(24.5,5.2,68,284,-600,-330),(26,1.85,75.5,281,-680,-400),(27.5,1.5,77.5,276,-760,-430),(28.3,2.3,73,277,-650,-300),(29.1,13,58,283,-200,0),(29.9,150,42,298,0,0),(30.8,1300,30,320,0,0),(32.2,4700,22,348,0,0),(33.8,6200,20,356,0,0),
 (35.8,9600,16,350,0,0),(37.4,15200,2,346,0,0),(38.9,14000,2,342,0,0),(40.1,8300,16,337,0,0),(41.2,2100,30,333,0,0),(42.1,220,46,334,0,-300),(42.9,17,60,338,300,-200),(43.6,4.1,70.5,343,280,-100),(44.6,2.6,75.5,351,250,150),(46,2.2,78,366,330,420),(46.8,3.2,73,371,260,330),(47.6,17,58,368,0,0),(48.4,170,42,359,0,0),(49.3,1500,30,350,0,0),(50.4,5400,19,345,0,0),(51.3,4800,28,332,0,0),(52.2,1500,42,320,0,0),(52.9,500,52,314,0,0),(54.1,350,58,307,0,0),(54.8,1100,46,316,0,0),(55.7,5600,24,334,0,0),(57.2,14600,2,350,0,0),(60,17800,1,354,0,0)]
g=lambda x,y,s=.16: gaussian_filter1d(PchipInterpolator(x,y)(b),s*T.FPS,mode='nearest')
P=np.array(PATH,float);K=np.array(KEY,float)
la=g(P[:,0],P[:,1],.22);lo=g(P[:,0],P[:,2],.22); rg=np.exp(g(K[:,0],np.log(K[:,1])));tl=g(K[:,0],K[:,2]);hd=g(K[:,0],K[:,3]);oe=g(K[:,0],K[:,4]);on=g(K[:,0],K[:,5])
WIN=[('sydney',4.5,17.2,-360),('istanbul',21.3,33.6,-360),('newyork',40.3,51.0,-360),('hawaii',51.0,55.6,-360)]
act=np.full(NF,-1); 
for i,(k,b0,b1,_) in enumerate(WIN):
    c=D[k]; w=(b>=b0)&(b<=b1); L0=c['lon']-360; r_hi=2500. if k!='hawaii' else 900.
    q=np.clip(rg/r_hi,0,1); q=q*q*(3-2*q) if k!='hawaii' else np.clip(rg/900,0,1)**2
    m=np.clip(np.minimum((b-b0),(b1-b))/.8,0,1); m=m*m*(3-2*m); q=1-(1-q)*m
    la=c['lat']+(la-c['lat'])*np.where(w,q,1); lo=L0+(lo-L0)*np.where(w,q,1) if True else lo; act[w]=i
    lat_c,lon_c=c['lat'],c['lon']
la=la+on/1000/RE*180/np.pi; lo=lo+oe/1000/RE*180/np.pi/np.cos(np.radians(la))
def unit(la,lo): la,lo=np.radians(la),np.radians(lo); return np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
def frame(la,lo): la,lo=np.radians(la),np.radians(lo); return np.stack([-np.sin(lo),np.cos(lo),0*lo],-1),np.stack([-np.sin(la)*np.cos(lo),-np.sin(la)*np.sin(lo),np.cos(la)],-1)
n=unit(la,lo);e,no=frame(la,lo); H=np.radians(hd)[:,None];TL=np.radians(tl)[:,None]; h=np.cos(H)*no+np.sin(H)*e
C=n*RE+rg[:,None]*(np.cos(TL)*n-np.sin(TL)*h); F=n*RE-C; F/=np.linalg.norm(F,axis=1)[:,None]
R=np.cross(F,np.cos(TL)*h+np.sin(TL)*n); R/=np.linalg.norm(R,axis=1)[:,None]; U=np.cross(R,F)
fov=np.radians(38.)
utc=T.utc_of_t(t); sun=np.zeros((NF,3));moon=np.zeros((NF,3));gm=np.zeros(NF)
s,m,ob=ephem.Sun(),ephem.Moon(),ephem.Observer(); ob.lon=ob.lat='0'; ob.pressure=0
def sky(u):
    ob.date=ephem.Date('2026/12/31 00:00:00')+u/24; G=float(ob.sidereal_time()); s.compute(ob.date,epoch=ob.date);m.compute(ob.date,epoch=ob.date)
    v=lambda x:np.array([np.cos(x.g_dec)*np.cos(x.g_ra-G),np.cos(x.g_dec)*np.sin(x.g_ra-G),np.sin(x.g_dec)]); return v(s),v(m),G,m.phase
if __name__=='__main__':
    for i in range(NF): sun[i],moon[i],gm[i],ph=sky(utc[i])
    print('subsolar at 10 UTC',np.degrees(np.arcsin(sun[0][2])),np.degrees(np.arctan2(sun[0][1],sun[0][0])),'moon lit %',ph)
    alt=np.linalg.norm(C,axis=1)-RE; print('min altitude km',alt.min())
    fin=np.interp(b,[56.2,56.8,58.2,59.2],[0,1,1,.4]); dark=np.interp(b,[58.0,59.4],[1,0]);dark=dark*dark*(3-2*dark)
    np.concatenate([t[:,None],utc[:,None],C,R,U,F,sun,moon,gm[:,None],np.full((NF,1),fov),act[:,None],alt[:,None],rg[:,None],fin[:,None],dark[:,None]],1).astype('<f8').tofile('bin/frames.f64')
    # ---- city fireworks as seen from orbit
    Ct=list(csv.DictReader(open('bin/cities.csv'))); la_=np.array([float(c['lat']) for c in Ct]);lo_=np.array([float(c['lon']) for c in Ct]);pop=np.array([float(c['population']) for c in Ct]);t0=np.array([float(c['screen_t']) for c in Ct]);mu=np.array([float(c['midnight_utc_h']) for c in Ct])
    V=unit(la_,lo_); nn=np.full(len(Ct),3000.)
    for i in range(1,len(Ct)): nn[i]=min(3000.,RE*np.sqrt(max(0,2-2*(V[:i]@V[i]).max())))      # distance to nearest larger place
    E=[];ons=[]
    for i,c in enumerate(Ct):
        lp=np.log10(max(pop[i],30)); px=np.clip(1.5+2.7*(lp-4),1.3,12.5); iso=1+1.3*np.clip((nn[i]-350)/900,0,1)*np.clip((5.6-lp)/1.5,0,1); px*=iso
        if c['iana_zone']=='Pacific/Kiritimati': px={'Kiritimati':62,'Tabuaeran':34,'Teraina':28}[c['name']]
        if c['iana_zone']=='Pacific/Honolulu': px=np.clip(px*4.2,20,44)
        if c['iana_zone'] in('Pacific/Pago_Pago','Pacific/Niue'): px=max(px*1.6,13)
        nb=int(np.clip(1.4+1.9*(lp-4)**1.45 if lp>4 else 1,1,17)); br=np.clip(.26+.27*(lp-4),.16,1.4)
        if c['iana_zone'] in('Pacific/Honolulu','Pacific/Pago_Pago','Pacific/Niue'): nb=max(nb,6);br=max(br,1.0)
        end=max(t0[i]+.35+.10*nb,float(T.t_of_utc(mu[i]+(3+2.2*max(lp-3.5,0))/60))); end=min(end,t0[i]+4.2)
        sun0,_,_,_=sky(mu[i]) if False else (None,)*4
        tb=np.r_[t0[i]+(rng.uniform(0,.05) if lp>5.7 else rng.uniform(0,.16)),t0[i]+.06+(end-t0[i])*np.sort(rng.random(nb-1)**1.15)]
        ext=int(np.clip((end-t0[i])/.42*(.5+.18*max(lp-4,0)),0,18))-nb                                        # keep big shows alive while the clock is slow
        if ext>0: tb=np.r_[tb,t0[i]+.3+(end-t0[i])*rng.random(ext)]
        if c['iana_zone']=='Pacific/Kiritimati': tb=t0[i]+np.array({'Kiritimati':[0,.42,.62,.98,1.36,1.7,2.0,2.3,2.62],'Tabuaeran':[0.02,.55,1.25,1.95,2.5],'Teraina':[.05,.9,1.6,2.2]}[c['name']]);br=1.25
        cap=min(90.,nn[i]*.30)
        if c['iana_zone'] in('Pacific/Kiritimati','Pacific/Honolulu'): cap=max(cap,38.)
        ons.append(tb[0]-t0[i]); reg=-1
        for r_,k in enumerate(('sydney','istanbul','newyork')):
            if RE*np.arccos(np.clip(V[i]@unit(D[k]['lat'],D[k]['lon']),-1,1))<17: reg=r_
        for j,tt in enumerate(tb):
            q=rng.random()**.7; spread=min(.35*px,6)*(j>0)
            E.append((tt,la_[i],lo_[i],px*(.55+.6*q) if j else px,cap,br*(.75+.5*rng.random()),rng.integers(1,2**22),rng.choice(8,p=[.27,.13,.15,.13,.11,.09,.07,.05]),rng.normal(0,spread),rng.normal(0,spread),reg,rng.uniform(.85,1.25)))
    E=np.array(sorted(E),'<f8'); E.tofile('bin/orbit.f64'); ons=np.array(ons); print(len(E),'orbit bursts; onset after midnight: min %.3f max %.3f s'%(ons.min(),ons.max()))
    # ---- real-scale shows for the dives; e,n in metres from the city origin
    S=[]
    def show(k,b0,b1,sites,rate,first,seed):
        r=np.random.default_rng(seed); c=D[k]; tm=b0*B; te=b1*B
        def en(la,lo): return (lo-c['lon'])*np.pi/180*RE*1000*np.cos(np.radians(c['lat'])),(la-c['lat'])*np.pi/180*RE*1000
        X=[en(*s_[:2])+tuple(s_[2:]) for s_ in sites]; ev=[]
        for i,s_ in enumerate(X): 
            for q in range(first): ev.append((tm+(0 if q==0 else r.uniform(.02,.5)),i))
        tt=tm+.35
        while tt<te: ev.append((tt,r.choice(len(X),p=np.array([x[2] for x in X])/sum(x[2] for x in X)))); tt+=r.exponential(1/rate)
        for (tt,i) in ev:
            x,y,w,sz,pal=X[i]; ty=r.choice(7,p=[.27,.25,.16,.08,.08,.10,.06]); H=r.uniform(.72,1.3)*285*sz**.6; R_=r.uniform(.72,1.2)*172*sz*(1.18 if ty==2 else 1)
            S.append((tt,['sydney','istanbul','newyork'].index(k),x+r.normal(0,30),y+r.normal(0,30),H,R_,ty,r.integers(1,2**22),int(r.choice(pal)),r.integers(0,8),r.uniform(.85,1.2)))
        # low fans and comets from every barge on the first beat
        for i,(x,y,w,sz,pal) in enumerate(X):
            for q in range(2): S.append((tm+q*r.uniform(1.0,1.5)+r.uniform(0,.05),['sydney','istanbul','newyork'].index(k),x,y,8,150*sz,9,r.integers(1,2**22),int(r.choice(pal)),0,1.))
    W=[0,1,2,3,4,5,6,7]
    show('sydney',8,14.5,[(-33.8522,151.2106,2.2,1.1,[0,1,0,2]),(-33.8533,151.2168,1.5,1.0,W),(-33.8512,151.2215,1.1,1.,W),(-33.8500,151.2040,1.3,1.,W),(-33.8470,151.1960,.8,.95,W),(-33.8545,151.2275,.35,.8,W),(-33.858,151.250,.4,.9,W)],15,2,1)
    show('istanbul',24.5,30.6,[(41.0185,28.9850,2.0,1.05,W),(41.0205,28.9790,1.5,.95,W),(41.0218,28.9690,1.3,.9,W),(41.0290,28.9560,.8,.95,W),(41.0030,28.9800,1.4,1.0,W),(41.0010,28.9660,1.0,1.,W),(41.0290,28.9880,.7,1.,W),(41.0150,28.9890,.7,.9,[0,1,5])],15,2,2)
    show('newyork',43,48.8,[(40.6985,-74.0150,1.8,1.3,W),(40.6915,-74.0330,1.3,1.25,W),(40.7060,-74.0240,1.3,1.2,W),(40.7000,-74.0020,1.2,1.,W),(40.7280,-74.0190,.8,1.05,W),(40.7823,-73.9656,1.0,1.2,W),(40.7180,-73.9715,.6,.95,W)],14,2,3)
    S=np.array(sorted(S),'<f8'); S.tofile('bin/shells.f64'); print(len(S),'real-scale shells')
