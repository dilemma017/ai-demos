import * as T from 'three';
import * as K from './kin.js';
import {AZ,YR} from './parts1.js';
const X=new T.Vector3(0,0,1),Yx=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
const M=(x,y,ax,a)=>new T.Matrix4().compose(new T.Vector3(x,y,0),new T.Quaternion().setFromAxisAngle(ax,a),one);
// link name -> matrix relative to the chassis, for input crank angle q
export const pose=q=>{const a=K.angles(q),o={body:new T.Matrix4(),crank:M(0,K.YC,X,a.crank),idler:M(K.X0,K.H,X,a.idler),axF:M(K.XF,K.H,X,a.axle),axR:M(K.XR,K.H,X,a.axle),ring:M(0,0,Yx,a.ring),vs:M(0,0,Yx,a.vs),rotor:M(0,YR,Yx,AZ).multiply(M(0,0,X,a.rotor))};
 for(const L of K.LEGS){const f=K.fb(a.axle+L.ph);o['leg'+L.n]=M(L.x+f.ax,K.H+f.ay,X,f.th);o['rk'+L.n]=M(L.x+K.LEG[1],K.H+K.LEG[2],X,f.rk)}
 for(const[h,l,r]of[[K.HEAD,'head','rodH'],[K.TAIL,'tail','rodT']]){const n=K.nod(h,a.axle);o[l]=M(h.P[0],h.P[1],X,n.lev);o[r]=M(n.E[0],n.E[1],X,n.rod)}
 return o};
