import numpy as np, os
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'data/gsh/')
def polys(lon0,lon1,lat0,lat1,res='f',kind='gshhs'):
    """GSHHG polygons (lon,lat) intersecting box; yields (level,area,array)"""
    out=[]
    with open(D+f'{kind}_{res}.dat','rb') as fd:
        for l in open(D+f'{kind}meta_{res}.dat'):
            s=l.split(); lev=int(s[0]);area=float(s[1]);n=int(s[2]);south=float(s[3]);north=float(s[4]);off=int(s[5]);nb=int(s[6])
            if north<lat0 or south>lat1: continue
            fd.seek(off);b=np.frombuffer(fd.read(nb),'<f4').reshape(-1,2)
            lo,hi=b[:,0].min(),b[:,0].max()
            for k in(-360,0,360):
                if hi+k>=lon0 and lo+k<=lon1: out.append((lev,area,b.astype(float)+[k,0]))
    return out
def raster(P,lon0,lon1,lat0,lat1,W,H):
    import cv2
    m=np.zeros((H,W),np.uint8)
    for lev,area,b in sorted(P,key=lambda p:p[0]):
        q=np.stack([(b[:,0]-lon0)/(lon1-lon0)*W-.5,(lat1-b[:,1])/(lat1-lat0)*H-.5],1)
        q=np.clip(q,-3e5,3e5)
        cv2.fillPoly(m,[np.round(q*16).astype(np.int32)],255 if lev%2 else 0,cv2.LINE_AA,4)
    return m
