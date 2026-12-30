"""CPU-only check of the vertex, transform, lens and seam math. No GL context,
image creation or video encoding."""
import ast,types,sys,json
from pathlib import Path
src=Path(__file__).parent
import numpy as np
from botany import *
for f in src.glob('*.py'):ast.parse(f.read_text(encoding='utf-8'),str(f))
# Evaluate only the pure matrix packers so this test never opens the graphics driver.
model=types.ModuleType('studio')
model.__dict__.update({'np':np,'ZERO':ZERO,'ID':ID})
a=ast.parse((src/'studio.py').read_text(encoding='utf-8'))
a.body=[n for n in a.body if isinstance(n,ast.FunctionDef) and n.name in ('one','many')]
exec(compile(a,'studio.py','exec'),model.__dict__)
sys.modules['studio']=model
from acts import scene,peel
from cosmos import prism
for k in range(5):
    verts,indices=prism(k)
    assert verts.shape[1]==8 and np.isfinite(verts).all() and len(verts)>63
    assert min(indices)>=0 and max(indices)<len(verts)
    print('ice',k,len(indices)//3,'facets')
class Stage:
    def __init__(self):
        self.seen={}
        self.objs={}
        self.edges=[]
        self.gaps=[]
    def begin(self,time,**kw):
        self.eye=A(kw['eye'])
        self.look=A(kw['look'])
        self.time=time
        self.slope=kw.get('slope',.336)
        assert kw['focus']>0
        self.objs.clear()
    def add(self,name,make,kind,mat,dynamic=False,water=False):
        a=A(mat).reshape(-1,16)
        assert np.isfinite(a).all(),name
        self.objs[name]=a
        if name not in self.seen or name in ('albedo','coil','threads','tether'):
            v,i=make()
            assert np.isfinite(v).all() and i.max()<len(v) and i.min()>=0 and v.shape[1]==8,name
            if name in ('coil','albedo') and 4.27<self.time<4.904:
                r=a[0,4:].reshape(3,4)[:,:3]
                p=v[:,:3]@r+a[0,:3]-self.eye
                self.gaps.append((name,float(self.time),float(norm(p).min())))
            if name=='coil' and self.time>4.59:
                # The last visible contour must pass beyond the aperture before we cull it.
                r=a[0,4:].reshape(3,4)[:,:3]
                p=v[:,:3]@r+a[0,:3]-self.eye
                z=-p[:,2]
                gap=np.maximum(abs(p[:,0])*(9./16.),abs(p[:,1]))/(np.maximum(.001,z)*self.slope)
                self.edges.append((float(self.time),float(np.min(gap)),int(np.sum(gap<1))))
            if name in self.seen:assert self.seen[name]==(len(v),len(i)),name
            self.seen[name]=(len(v),len(i))
def test():
    g=Stage()
    for t in (0.,.317,1.699,1.8,2.019,2.74,3.54,4.14,5.267,7.585,7.901,8.6,9.37,9.65,9.85,9.959,9.967,10.06,10.28,11.86,12.35,13.47,15.77,16.135,17.832,18.336,19.991,20.05,20.502,21.616,23.755):scene(g,t)
    # The attached condensate is a rigid transform of the skin surface.
    from acts import surface_beads
    q,x,y,z,_=surface_beads()
    for vec in (x,y,z):
        assert np.isfinite(vec).all() and np.linalg.norm(vec,axis=1).min()>1.e-6
    print(len(q),'dew caps, free of degenerate axes')
    assert abs((unit(x)*unit(z)).sum(axis=1)).max()<1.e-4
    for t in np.arange(4.31,4.871,.006):peel(g,float(t))
    print('minimum clearance to the entrance lens',min(g.gaps,key=lambda k:k[2]))
    assert min(k[2] for k in g.gaps)>.28
    for t in (4.62,4.76,4.95,5.095,5.147,5.162,5.20,5.233,5.249,5.271,5.31,5.348,5.379999):
        peel(g,t)
    print('ribbon visibility', [(round(a,3),round(b,3),c) for a,b,c in g.edges[-13:]])
    assert all(v[1]>1.1 and v[2]==0 for v in g.edges[-3:])
    # Surface clearance during the ricochet. Express the probe in peel
    # coordinates, then invert the local latitude of the squash spheroid.
    probes=crescent()[0][:,:3].astype(float)
    clearance=[]
    for t in np.linspace(1.392,2.206,61):
        scene(g,float(t))
        org=g.objs['peel' if t<1.78 else 'coil'][0]
        seg=g.objs['crescent' if t<1.78 else 'after'][0]
        world=probes@seg[4:].reshape(3,4)[:,:3]+seg[:3]
        p=(world-org[:3])@org[4:].reshape(3,4)[:,:3].T
        az=np.arctan2(p[:,2],p[:,0])
        b=np.arctan2(np.linalg.norm(p[:,[0,2]],axis=1),p[:,1]/.88)
        skin=body(b,az)
        # Re-evaluate the latitude once using the residual angle of the real rind.
        b+=(np.arctan2(np.linalg.norm(p[:,[0,2]],axis=1),p[:,1])-
            np.arctan2(np.linalg.norm(skin[:,[0,2]],axis=1),skin[:,1]))
        skin=body(b,az)
        diff=(norm(p)-norm(skin))[:,0]
        clearance.append((float(t),float(np.min(diff)),int((diff<0).sum())))
    print('closest clearance at hit, in radii',min(clearance,key=lambda v:v[1]))
    print('sampled vertex penetrations',sum(k for _,_,k in clearance))
    assert .001<min(v[1] for v in clearance)<.036
    assert sum(k for _,_,k in clearance)==0
    turn=[]
    for i in range(380,479):
        peel(g,i/60.)
        mat=g.objs['crescent'][[0,9],4:].reshape(2,3,4)[:,:,:3]
        assert abs(np.linalg.det(mat)-1.).max()<.00002
        turn.append(mat)
    mov=np.asarray(turn)
    jump=np.max(np.arccos(np.clip(((mov[:-1]*mov[1:]).sum((2,3))-1.)/2,-1.,1.)))*180/pi
    print('peak displacement around the gate in degrees per 60 Hz step',round(float(jump),3))
    assert jump<8.
    def pose(t):
        scene(g,t)
        return {key:v.copy() for key,v in g.objs.items()}
    seam=(pose(23.999999),pose(0.))
    assert seam[0].keys()==seam[1].keys()
    diffs={k:float(np.max(abs(v-seam[1][k]))) for k,v in seam[0].items()}
    assert max(diffs.values())<.001,diffs
    print('24 second join, maximum absolute deviation per matrix field',diffs)
    print('Checked',len(g.seen),'objects across the six chapters, all finite')
    report=src.parent/'qa'/'geometryFinal.json'
    report.parent.mkdir(exist_ok=True)
    report.write_text(json.dumps(dict(gate_degrees_max=float(jump),seam=diffs,shapes=g.seen,ribbonVisibility=g.edges,clearance=clearance,coilToEye=g.gaps),indent=1),encoding='utf-8')
if __name__=='__main__':test()
