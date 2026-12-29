"""Sample the un-bevelled surface meshes at every animated exposure. Tests report possible contacts."""
import sys
from pathlib import Path
src=Path(__file__).absolute().parent
sys.path.insert(0,str(src))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from core import *
from kings import King
from stage import board,build_army,set_army,spare
from mathutils.bvhtree import BVHTree
from collections import defaultdict
from functools import lru_cache
K=[King(i,True) for i in [0,1]]
floor=board(True)
A=build_army(True)
@lru_cache(None)
def meshdata(o):
    return [v.co.copy() for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons]
def world(o):
    tr=o.matrix_basis.copy()
    if o.parent:return world(o.parent)@tr
    return tr
def bvh(o,T=None):
    v,p=meshdata(o)
    return BVHTree.FromPolygons([T@x for x in v] if T is not None else v,p)
@lru_cache(None)
def static(o):return bvh(o)
def groups(L):
    L=sorted(set(L))
    p=[]
    for f in L:
        if p and p[-1][1]+1==f:p[-1][1]=f
        else:p.append([f,f])
    return p
import numpy as np
@lru_cache(None)
def box(o):
    v=np.asarray(meshdata(o)[0])
    c=(v.min(axis=0)+v.max(axis=0))*.5
    return c,v.max(axis=0)-c
def active(o):
    return min(o.scale)>.0011 and o.location.z>-7 and (not o.parent or active(o.parent))
def worldbox(o):
    if o in bounds:return bounds[o]
    if not active(o):return None
    M=world(o);A=np.asarray(M)[:3];c,e=box(o)
    ctr=A[:,:3]@c+A[:,3];ext=np.abs(A[:,:3])@e
    bounds[o]=(ctr-ext,ctr+ext,M)
    return bounds[o]
def hit(a,b):
    if a==b:return False
    s=worldbox(a);t=worldbox(b)
    if s is None or t is None or np.any(s[0]>t[1]) or np.any(t[0]>s[1]):return False
    if len(meshdata(a)[0])>len(meshdata(b)[0]):a,b=b,a;s,t=t,s
    return bool(static(b).overlap(bvh(a,t[2].inverted_safe()@s[2])))
def pairs(key,a,b,verbose=False):
    for o in a:
        if worldbox(o) is None:continue
        for u in b:
            if hit(o,u):
                tag=key+' / '+u.name.split('.')[0] if verbose else key
                filt[tag].append(f)
                if not verbose:return
def xsections(k):return [*k.bodies,*k.teeth,*k.panels,*[o for o in k.obj.children if o.name.startswith('Cross')]]
filt=defaultdict(list)
start=time.perf_counter()
shells=[xsections(k) for k in K]
root,piv=A;horse=piv[3][1];buckler=root[21][0];bank=root[6][0]
bounds={}
for f in range(0,1291):
    bounds.clear()
    for k in K:k.pose(f)
    set_army(f,*A)
    for j,k in enumerate(K):
        code='WB'[j]
        pairs(code+' edge vs opponent',[k.edge],shells[1-j],True)
        pairs(code+' guard vs opponent',[k.guard],shells[1-j],True)
        pairs(code+' edge vs self',[k.edge],shells[j],True)
        if 110<=f<631:
            for i,(par,sub) in enumerate(piv):
                if f<[215,235,365,466][i]:
                    pairs(code+' blade vs '+['rook B','rook W','bishop','knight'][i],[k.edge],sub)
        if 490<=f<=632:
            pairs(code+' blade vs shield',[k.edge],[buckler,*spare])
        if 365<=f<467:pairs('knight vs '+code,horse,shells[j],True)
        if f<=810:pairs(code+' edge vs ground army',[k.edge],[o for o,*_ in root])
    pairs('sword bind',[K[0].edge],[K[1].edge])
    if 68<=f<=87:pairs('crown impact',shells[0],shells[1],True)
    if 255<=f<=334:
        for i,k in enumerate(K):pairs('bishop vs '+'WB'[i],piv[2][1],shells[i])
    if 345<=f<459:pairs('knight vs stationary rook',horse,[bank])
    if 460<=f<640:
        for i,k in enumerate(K):pairs('shield vs '+'WB'[i],[buckler,*spare],shells[i])
    if f in [197,456,670,800,1020,1240]:print('passed',f,round(time.perf_counter()-start,1),flush=True)
from case import Close
C=Close(True)
cover=list(C.lid.children)
case_parts=[o for o in C.case.children if o.type=='MESH' and not o.name.startswith(('One last','Hinged quillon'))]
final_edges=[edge for edge,hilt in C.last]
final_hilts=[hilt for edge,hilt in C.last]
# At the catch and at the release only soft contact with the pads is expected.
for f in [*range(11),*range(1240,1560)]:
    bounds.clear();C.pose(f)
    for k in K:k.pose(f)
    if f<=10:
        for i,k in enumerate(K):pairs('opening finger '+'WB'[i],[C.starts[i]],shells[i])
    if 1240<=f<=1317:
        for i,k in enumerate(K):
            pairs('thumb touches '+'WB'[i],[C.thumb],shells[i])
            pairs('pad touches '+'WB'[i],C.back,shells[i])
    if 1318<=f<1370:
        for i,k in enumerate(K):
            pairs('felt hand '+'WB'[i],[C.hold[i]],shells[i])
        if f<=1365:pairs('side by side',shells[0],shells[1])
    if 1410<=f<1468:pairs('lid touches stone',cover,shells[0]+shells[1])
    if 1497<=f<=1527:
        for k in K:
            k.obj.location=C.case.matrix_basis@k.obj.location
            k.obj.rotation_euler=(C.case.rotation_euler.to_matrix()@k.obj.rotation_euler.to_matrix()).to_euler()
        pairs('last edge vs lid',final_edges,cover,True)
        pairs('last edge vs box',final_edges,case_parts,True)
        pairs('last edge vs stone',final_edges,shells[0]+shells[1])
        pairs('last quillons vs lid',final_hilts,cover,True)
        pairs('last edges meet',[final_edges[0]],[final_edges[1]])
    if f>=1520:
        pairs('finger locks lid',[C.index],cover)
        pairs('edge vs finger',final_edges,[C.index])
d={k:groups(s) for k,s in filt.items()}
print(json.dumps(d,indent=None),flush=True)
(D/'checks'/'mesh-contacts.json').write_text(json.dumps(d,indent=2))
