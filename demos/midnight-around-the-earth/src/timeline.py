"""One timeline for picture, clock, data check and sound. Everything that needs a time imports this."""
import numpy as np
from scipy.interpolate import PchipInterpolator
FPS=60; BEAT=8/15; DUR=32.0; NF=int(DUR*FPS)
# (beat, UTC hours after 2026-12-31 00:00)
K=[(-1.6,10.0),(0,10.10),(2,10.40),(4,11.0),(6,12.0),(8,13.0),(13.2,13+3/60),(14.4,14.0),(15.9,15.0),(17.2,16.0),(18.6,17.0),(20,18.0),
(20.8,18.5),(21.6,19.0),(22.9,20.0),(24.5,21.0),(29.2,21+3/60),(30.4,22.0),(32,23.0),(34,24.0),(36,25.0),(37.6,26.0),(39.2,27.0),
(40.8,28.0),(43,29.0),(47.4,29+3/60),(48.6,30.0),(50,31.0),(51.2,32.0),(52.3,33.0),(53.5,34.0),(55.5,35.0),(60,35.6)]
_b=np.array([k[0] for k in K])*BEAT; _u=np.array([k[1] for k in K])
utc_of_t=PchipInterpolator(_b,_u)
_T=np.linspace(_b[0],_b[-1],400001); _U=utc_of_t(_T); _U=np.maximum.accumulate(_U)
def t_of_utc(u): return np.interp(u,_U,_T,left=-99,right=99)
def label(t):
    m=int(np.floor(float(utc_of_t(t))*60+1e-4)); return '%02d:%02d'%((m//60)%24,m%60)
