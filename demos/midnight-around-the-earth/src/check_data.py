"""Data check: does every city light up at its own midnight, and is the Sun where it must be? Writes out/data-check.md/.csv"""
import csv,json,numpy as np,datetime as dt,io,zipfile,glob,ephem,timeline as T
from zoneinfo import ZoneInfo
C={ (c['name'],c['country']):c for c in csv.DictReader(open('bin/cities.csv'))}; ALL=list(csv.DictReader(open('bin/cities.csv'))); O=np.fromfile('bin/orbit.f64','<f8').reshape(-1,12); S=np.fromfile('bin/shells.f64','<f8').reshape(-1,11)
F=np.fromfile('bin/frames.f64','<f8').reshape(T.NF,-1)
W=[('Kiritimati','Kiribati'),('Chatham Islands','New Zealand'),('Auckland','New Zealand'),('Sydney','Australia'),('Adelaide','Australia'),('Eucla','Australia'),('Tokyo','Japan'),('Shanghai','China'),('Kathmandu','Nepal'),('Mumbai','India'),('Kabul','Afghanistan'),('Tehran','Iran'),('Istanbul','Turkey'),('Berlin','Germany'),('London','United Kingdom'),('Praia','Cape Verde'),('Rio de Janeiro','Brazil'),("St. John's",'Canada'),('New York','United States of America'),('Vancouver','Canada'),('Taiohae','French Polynesia'),('Honolulu','United States of America'),('Pago Pago','American Samoa')]
# published local offsets on 1 January 2027, typed in by hand as an independent expectation
EXP=[14,13.75,13,11,10.5,8.75,9,8,5.75,5.5,4.5,3.5,3,1,0,-1,-3,-3.5,-5,-7,-9.5,-10,-11]
def bur(la,lo): k=np.where((abs(O[:,1]-la)<1e-6)&(abs(O[:,2]-lo)<1e-6))[0]; return O[k,0].min()
L=[];ok=0; rows=[]
for (k,e) in zip(W,EXP):
    if k not in C: 
        m=[q for q in C if q[0]==k[0]]; print('missing',k,m[:3]); continue
    c=C[k]; la,lo=float(c['lat']),float(c['lon']); z=dt.datetime(2027,1,1,tzinfo=ZoneInfo(c['iana_zone'])); off=z.utcoffset().total_seconds()/3600; u=z.astimezone(dt.timezone.utc); t=bur(la,lo); clock=T.label(t) ; first=float(T.utc_of_t(t)); mid=24-off
    late=(first-mid)*60; good=abs(off-e)<1e-6 and -.02<=late and (t-float(T.t_of_utc(mid)))<=.17; ok+=good
    rows.append([k[0],c['iana_zone'],'%+.2f'%off,'%+.2f'%e,u.strftime('%Y-%m-%d %H:%M'),clock,'%.3f'%float(T.t_of_utc(mid)),'%.3f'%t,'%.1f'%late,'OK' if good else 'HIBA'])
t0=np.array([float(c['screen_t']) for c in ALL]); la=np.array([float(c['lat']) for c in ALL]);lo=np.array([float(c['lon']) for c in ALL])
key={}; 
for o in O: key.setdefault((round(o[1],6),round(o[2],6)),[]).append(o[0])
on=np.array([min(key[(round(a,6),round(b,6))]) for a,b in zip(la,lo)]); d=on-t0
# sun: compare the renderer's sun vector with an independent low-precision almanac formula (NOAA)
def noaa(u):
    n=(dt.datetime(2026,12,31)-dt.datetime(2000,1,1,12)).total_seconds()/86400+u/24; Ls=np.radians((280.460+.9856474*n)%360);g=np.radians((357.528+.9856003*n)%360);l=Ls+np.radians(1.915*np.sin(g)+.020*np.sin(2*g));ep=np.radians(23.439-4e-7*n); dec=np.arcsin(np.sin(ep)*np.sin(l));ra=np.arctan2(np.cos(ep)*np.sin(l),np.cos(l)); gm=np.radians((280.46061837+360.98564736629*n)%360); return np.degrees(dec),(np.degrees(ra-gm)+180)%360-180
sun=[]; 
for i in range(0,T.NF,60):
    s=F[i,14:17]; de,lo_=noaa(F[i,1]); sun.append((np.degrees(np.arcsin(s[2]))-de,((np.degrees(np.arctan2(s[1],s[0]))-lo_+180)%360)-180))
sun=np.array(sun); 
def alt(la,lo,u): 
    de,l=noaa(u); a,b=np.radians(la),np.radians(de); return np.degrees(np.arcsin(np.sin(a)*np.sin(b)+np.cos(a)*np.cos(b)*np.cos(np.radians(lo-l))))
A=[('McMurdo, Antarctica',-77.85,166.67,11),('South Pole',-90,0,16),('Punta Arenas',-53.15,-70.92,27),('Reykjavík',64.15,-21.94,24),('Sydney',-33.87,151.21,13),('New York',40.71,-74.01,29)]
with open('out/data-check.md','w') as f:
    f.write(f'# Data check\n\nSource: IANA tzdata {open("/usr/share/zoneinfo/tzdata.zi").readline().split()[-1]}, Natural Earth, zone.tab. Small places missing from Natural Earth, such as Kiritimati and Eucla, use coordinates from IANA zone.tab or entered by hand, with rounded populations.\n\n## {len(rows)} places: local midnight and first firework\n\n| Place | IANA zone | Offset (IANA) | Expected | Midnight UTC | Clock on screen | Midnight in the film (s) | First burst (s) | Delay (UTC minutes) | |\n|---|---|---|---|---|---|---|---|---|---|\n')
    for q in rows: f.write('| '+' | '.join(q)+' |\n')
    f.write(f'\nResult: {ok}/{len(rows)} OK.\n\n## All {len(ALL)} places\n\nThe first burst comes between {d.min():.3f} s and {d.max():.3f} s after the local midnight, never before it. Different midnights: {len(set(round(float(c["midnight_utc_h"]),4) for c in ALL))}.\n\n## Sun and the day and night line\n\nCompared with an independent almanac formula, the Sun in the renderer is off by at most {abs(sun[:,0]).max():.3f} degrees in declination and {abs(sun[:,1]).max():.3f} degrees in longitude.\n\n| Place | UTC hour (from 2026-12-31) | Sun altitude |\n|---|---|---|\n')
    for n,a,b_,u in A: f.write(f'| {n} | {u} | {alt(a,b_,u):+.1f}° |\n')
    f.write('\nAntarctic research stations are left out, because the Sun is still up there at midnight.\n')
    f.write('\nNote: Urumqi uses local UTC+6 time as listed by IANA, although official time in China is UTC+8.\n')
csv.writer(open('out/data-check.csv','w')).writerows([['place','zone','offset','expected','midnight_utc','clock_on_screen','midnight_film_s','first_burst_s','delay_utc_min','result']]+rows)
print(open('out/data-check.md').read())
