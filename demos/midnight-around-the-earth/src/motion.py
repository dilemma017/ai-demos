import numpy as np,timeline as T
F=np.fromfile('bin/frames.f64','<f8').reshape(T.NF,-1);C=F[:,2:5];Fw=F[:,11:14];R=F[:,5:8];rg=F[:,24]
a=np.degrees(np.arccos(np.clip((Fw[1:]*Fw[:-1]).sum(1),-1,1)));z=np.abs(np.diff(np.log(rg))); up=np.degrees(np.arccos(np.clip((R[1:]*R[:-1]).sum(1),-1,1)))
s=np.linalg.norm(np.diff(C,axis=0),axis=1)/rg[1:]
for n,v in(('turn',a),('roll',up),('zoom',z),('travel',s)): i=np.argmax(v); print(n,'max %.3f at %.2fs'%(v.max(),i/60),[round(float(v[k*30:(k+1)*30].max()),2) for k in range(64)])
