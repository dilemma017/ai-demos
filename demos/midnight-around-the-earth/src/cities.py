import json,re,datetime as dt,numpy as np,csv
from zoneinfo import ZoneInfo
from timezonefinder import TimezoneFinder
import timeline as T
UTC=dt.timezone.utc; NY=dt.datetime(2027,1,1); ref=dt.datetime(2026,12,31,tzinfo=UTC)
def midnight(tz):
    return (NY.replace(tzinfo=ZoneInfo(tz)).astimezone(UTC)-ref).total_seconds()/3600
tf=TimezoneFinder(); C=[]; skipped=0
for f in json.load(open('data/ne_10m_populated_places_simple.geojson'))['features']:
    p=f['properties']
    if p['adm0name']=='Antarctica': skipped+=1; continue      # research stations, in full daylight
    pop=max(p['pop_max'],p['pop_min'],0)
    if pop<=0: skipped+=1; continue
    lo,la=f['geometry']['coordinates'][:2]
    C.append([p['name'],p['adm0name'],lo,la,pop,tf.timezone_at(lng=lo,lat=la)])
# Places missing from Natural Earth: coordinates come from the IANA zone.tab, populations are census-size figures
zt={}
for l in open('/usr/share/zoneinfo/zone.tab'):
    if l[0]=='#': continue
    cc,co,z=l.split('\t')[:3]; z=z.strip(); m=re.match(r'([+-]\d+)([+-]\d+)',co)
    def dm(s,n): 
        d=float(s[1:1+n])+float(s[1+n:3+n])/60+(float(s[3+n:5+n])/3600 if len(s)>3+n else 0); return -d if s[0]=='-' else d
    zt[z]=(dm(m[2],3),dm(m[1],2))
for n,c,z,pop,off in [('Kiritimati','Kiribati','Pacific/Kiritimati',7369,None),('Tabuaeran','Kiribati','Pacific/Kiritimati',2315,(-159.36,3.87)),
    ('Teraina','Kiribati','Pacific/Kiritimati',1712,(-160.40,4.69)),('Chatham Islands','New Zealand','Pacific/Chatham',612,None),('Eucla','Australia','Australia/Eucla',37,None),
    ('Lord Howe Island','Australia','Australia/Lord_Howe',445,None),('Taiohae','French Polynesia','Pacific/Marquesas',2200,None),('Rikitea','French Polynesia','Pacific/Gambier',600,None),
    ('Norfolk Island','Norfolk Island','Pacific/Norfolk',2188,None),('Fakaofo','Tokelau','Pacific/Fakaofo',500,None),('Mata Utu','Wallis and Futuna','Pacific/Wallis',1000,None),('Lihue','United States of America','Pacific/Honolulu',8000,(-159.371,21.981)),('Kahului','United States of America','Pacific/Honolulu',28000,(-156.473,20.889)),('Kihei','United States of America','Pacific/Honolulu',21000,(-156.445,20.764)),
    ('Kailua-Kona','United States of America','Pacific/Honolulu',19700,(-155.997,19.640)),('Kaneohe','United States of America','Pacific/Honolulu',37000,(-157.799,21.402)),('Kaunakakai','United States of America','Pacific/Honolulu',3400,(-157.022,21.091)),('Lanai City','United States of America','Pacific/Honolulu',3300,(-156.921,20.828))]:
    lo,la=off or zt[z]
    if any(x[0]==n and x[1]==c for x in C): continue
    assert tf.timezone_at(lng=lo,lat=la)==z,(n,z,tf.timezone_at(lng=lo,lat=la))
    C.append([n,c,lo,la,pop,z])
miss=[c for c in C if not c[5]]; print('no tz',len(miss)); C=[c for c in C if c[5]]
for c in C:
    c.append(midnight(c[5])); c.append(float(T.t_of_utc(c[6])))
C.sort(key=lambda c:-c[4])
# independent second source: Natural Earth time zone polygons (standard offset)
from shapely.geometry import shape,Point; from shapely.strtree import STRtree
Z=json.load(open('data/ne_10m_time_zones.geojson'))['features']; G=[shape(z['geometry']).buffer(0) for z in Z]; tr=STRtree(G)
w=csv.writer(open('bin/cities.csv','w')); w.writerow('name country lon lat population iana_zone midnight_utc_h screen_t ne_zone_offset'.split())
agree=dis=0; D=[]
for c in C:
    i=[k for k in tr.query(Point(c[2],c[3])) if G[k].contains(Point(c[2],c[3]))]; ne=Z[i[0]]['properties']['zone'] if i else ''
    if i:
        if abs((24-c[6])-ne)<.01: agree+=1
        else: dis+=1; D.append((c[0],c[5],24-c[6],ne))
    w.writerow(c[:6]+[round(c[6],4),round(c[7],4),ne])
print(len(C),'cities; skipped',skipped,'; NE zone polygons agree',agree,'differ',dis)
from collections import Counter
print(Counter((d[1],d[2],d[3]) for d in D).most_common(25))
print(sorted(Counter(c[6] for c in C).items()))
