"""The trained guesser, applied to one recorded shake."""
import os,pickle,numpy as np
_m=None
def judge(row):
    global _m
    if _m is None: _m=pickle.load(open(os.path.dirname(os.path.abspath(__file__))+'/guesser.pkl','rb'))
    p=_m.predict_proba(np.array([row[:16]]))[0]; i=int(p.argmax()); return str(_m.classes_[i]),float(p[i])
