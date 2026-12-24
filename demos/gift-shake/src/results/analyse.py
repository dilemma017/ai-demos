"""Trains the guesser on the first 300 seeds of every gift, tests it on the last 200 it has never seen,
then lets the SAME trained guesser judge disguised presents. Everything shown in the video is read from results.json."""
import csv,glob,json,sys,os
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
H=os.path.dirname(os.path.abspath(__file__))
G=["socks","book","mug","puzzle","bricks","headphones","candle","chocolates"]
F=["shake_freq","shake_strength","sound_energy","knock_count","loudness_mean","loudness_spread","brightness_mean","brightness_spread","gap_median","gap_variation","rhythm_1","rhythm_2","rattle_tail","shift_cm","shift_speed","thump_peak","total_weight"]
rows=[]
for f in sorted(glob.glob(H+"/parts/[a-z]*.csv")):
    if os.path.basename(f).startswith("tmp"): continue
    for r in csv.reader(open(f)): rows.append((r[0],r[1],int(r[2]),int(r[3]),[float(x) for x in r[4:]]))
def sel(g,t,a,b): return sorted([r for r in rows if r[0]==g and r[1]==t and a<=r[2]<=b],key=lambda r:r[2])
def xy(a,b,k):
    X=[];y=[];s=[]
    for g in G:
        for r in sel(g,"none",a,b): X.append(r[4][:k]);y.append(g);s.append(r[2])
    return np.array(X),np.array(y),s
def fit(k):
    X,y,_=xy(1,300,k); m=make_pipeline(StandardScaler(),LogisticRegression(C=1.0,max_iter=5000)); m.fit(X,y); return m
out={"protocol":"500 shakes per gift; seeds 1-300 train, 301-500 test; logistic regression on 16 noisy cues (sound, timing, weight shift). Total weight is deliberately NOT given to the guesser."}
out["shakes"]={g:len(sel(g,"none",1,500)) for g in G}; out["escaped_or_bad"]=sum(r[3] for r in rows); out["total_shakes"]=len(rows)
m=fit(16); X,y,s=xy(301,500,16); p=m.predict(X); pr=m.predict_proba(X); C=list(m.classes_)
out["overall"]={"right":int((p==y).sum()),"of":len(y)}
out["gifts"]={}
for g in G:
    i=y==g; cnt={h:int((p[i]==h).sum()) for h in G}
    out["gifts"][g]={"right":cnt[g],"of":int(i.sum()),"guessed_as":cnt}
mw=fit(17); Xw,yw,_=xy(301,500,17); pw=mw.predict(Xw); out["overall_if_total_weight_were_known"]={"right":int((pw==yw).sum()),"of":len(yw)}
out["test_guesses"]={g:{str(s[k]):[p[k],round(float(pr[k].max()),3)] for k in range(len(y)) if y[k]==g} for g in G}
tr=sorted({(r[0],r[1]) for r in rows if r[1]!="none"}); out["disguises"]={}; out["disguise_guesses"]={}
for g,t in tr:
    R=sel(g,t,1,10**9); q=m.predict([r[4][:16] for r in R]); qp=m.predict_proba([r[4][:16] for r in R])
    out["disguises"][f"{g}+{t}"]={"still_right":int((q==g).sum()),"of":len(R),"guessed_as":{h:int((q==h).sum()) for h in G}}
    out["disguise_guesses"][f"{g}+{t}"]={str(r[2]):[a,round(float(b.max()),3)] for r,a,b in zip(R,q,qp)}
json.dump(out,open(H+"/results.json","w"),indent=1)
import pickle; pickle.dump(m,open(H+'/guesser.pkl','wb'))
print("overall",out["overall"],"with weight",out["overall_if_total_weight_were_known"],"bad",out["escaped_or_bad"],"total",len(rows))
for g in G: d=out["gifts"][g]; print(f"{g:11s} {d['right']:3d}/{d['of']}  ",{k:v for k,v in sorted(d['guessed_as'].items(),key=lambda a:-a[1]) if v})
for k,d in out["disguises"].items(): print(f"{k:22s} {d['still_right']:3d}/{d['of']}  ",{a:v for a,v in sorted(d['guessed_as'].items(),key=lambda a:-a[1]) if v})
