// all motion is a pure function of the input crank angle q (radians, >=0 walks forward)
const TAU=2*Math.PI;
export const LEG=[8.54,16.13,20,24.06,11.43,2.55,-30.6,-1],R=12,DIR=-1; // DIR: axle sense that walks +x
export function fb(phi,p=LEG){const[r,gx,gy,b,c,u,v,s]=p;const ax=r*Math.cos(phi),ay=r*Math.sin(phi),dx=gx-ax,dy=gy-ay,d=Math.hypot(dx,dy),k=(b*b-c*c+d*d)/(2*d),h=Math.sqrt(Math.max(0,b*b-k*k));
 const bx=ax+(k*dx-s*h*dy)/d,by=ay+(k*dy+s*h*dx)/d,th=Math.atan2(by-ay,bx-ax),C=Math.cos(th),S=Math.sin(th);return{ax,ay,bx,by,th,rk:Math.atan2(by-gy,bx-gx),px:ax+u*C-v*S,py:ay+u*S+v*C}}
let mn=1e9;for(let i=0;i<720;i++)mn=Math.min(mn,fb(i/720*TAU).py);
export const X0=-12,XF=X0+45,XR=X0-45,H=R-mn,YC=H+Math.sqrt(33.75**2-X0*X0),YT=YC+27;
export const RAT={axle:.5,ring:12/72,vs:12/16,rotor:10/16};
// walking: diagonal pairs A (FL,RR) and B (FR,RL) half a turn apart
const M=1440,Y=new Float64Array(M+1),X=new Float64Array(M+1),SUP=[];
{let x=0,prev=null;for(let i=0;i<=M;i++){const a=DIR*i/M*TAU,f=[fb(a),fb(a+Math.PI)];const s=f[0].py<f[1].py?0:1;Y[i]=-(f[s].py-mn);SUP.push(s);
 if(prev){let dth=f[s].th-prev[s].th;dth-=TAU*Math.round(dth/TAU);x-=f[s].px-prev[s].px+dth*R}X[i]=x;prev=f}}
export const STRIDE=X[M];
export const walk=q=>{const c=q*RAT.axle/TAU,n=Math.floor(c),t=(c-n)*M,i=Math.min(M-1,Math.floor(t)),f=t-i;return{x:n*STRIDE+X[i]+(X[i+1]-X[i])*f,y:Y[i]+(Y[i+1]-Y[i])*f,sup:SUP[i]}};
const meet=(E,L,P,q,s)=>{const dx=P[0]-E[0],dy=P[1]-E[1],d=Math.hypot(dx,dy),k=(L*L-q*q+d*d)/(2*d),h=Math.sqrt(Math.max(0,L*L-k*k));return[E[0]+(k*dx-s*h*dy)/d,E[1]+(k*dy+s*h*dx)/d]};
export const HEAD={P:[86,H+25],Q0:[-5,-16],e:2.2},TAIL={P:[-86,H+20],Q0:[5,-15],e:2.2};
for(const[h,x]of[[HEAD,XF],[TAIL,XR]]){
 h.x=x;h.q=Math.hypot(...h.Q0);h.a0=Math.atan2(h.Q0[1],h.Q0[0]);
 const Q=[h.P[0]+h.Q0[0],h.P[1]+h.Q0[1]];h.L=Math.hypot(Q[0]-x,Q[1]-H);
 const g=meet([x,H],h.L,h.P,h.q,1);h.s=Math.hypot(g[0]-Q[0],g[1]-Q[1])<1?1:-1;
}
export const nod=(h,a)=>{const E=[h.x+h.e*Math.cos(a),H+h.e*Math.sin(a)],Q=meet(E,h.L,h.P,h.q,h.s);let l=Math.atan2(Q[1]-h.P[1],Q[0]-h.P[0])-h.a0;l-=TAU*Math.round(l/TAU);return{E,rod:Math.atan2(Q[1]-E[1],Q[0]-E[0]),lev:l}};
export const angles=q=>{const c=DIR*q;return{crank:c,idler:-c*RAT.axle,axle:c*RAT.axle,ring:-c*RAT.ring,vs:-c*RAT.vs,rotor:-c*RAT.vs*RAT.rotor}};
export const LEGS=[{n:'FR',x:XF,s:1,ph:Math.PI},{n:'FL',x:XF,s:-1,ph:0},{n:'RR',x:XR,s:1,ph:0},{n:'RL',x:XR,s:-1,ph:Math.PI}];
// quasi-static rocking: the body rests on the lower-hull facet of the 8 sole corner points that lies under the centre of mass
export const COM=[6.7,2.2],ZF=[44,66.6];
const TN=720,TA=[],raw=[];
for(let i=0;i<TN;i++){const a=DIR*i/TN*TAU,P=[];for(const L of LEGS){const f=fb(a+L.ph);for(const z of ZF)P.push([L.x+f.px,H+f.py-R,L.s*z])}
 let best=null;for(let a=0;a<8;a++)for(let b=a+1;b<8;b++)for(let c=b+1;c<8;c++){const[A,B,C]=[P[a],P[b],P[c]],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=C[0]-A[0],vy=C[1]-A[1],vz=C[2]-A[2],D=ux*vz-uz*vx;if(Math.abs(D)<50)continue;
  const wx=COM[0]-A[0],wz=COM[1]-A[2],s=(wx*vz-wz*vx)/D,t=(ux*wz-uz*wx)/D;if(s<-1e-6||t<-1e-6||s+t>1+1e-6)continue;const gx=(uy*vz-uz*vy)/D,gz=(ux*vy-uy*vx)/D,h=A[1]-gx*A[0]-gz*A[2];
  if(P.every(p=>p[1]>=h+gx*p[0]+gz*p[2]-1e-4)){best=[gx,gz];break}}
 raw.push(best??raw.at(-1)??[0,0]);TA.push(P)}
const SM=26,tilt=raw.map((_,i)=>{let a=0,b=0,w=0;for(let k=-SM;k<=SM;k++){const g=1+Math.cos(k/SM*Math.PI),r=raw[(i+k+TN)%TN];a+=r[0]*g;b+=r[1]*g;w+=g}return[a/w,b/w]});
const lift=tilt.map(([a,b],i)=>-Math.min(...TA[i].map(p=>p[1]-a*p[0]-b*p[2])));
export const MAXTILT=[0,1].map(k=>Math.max(...raw.map(r=>Math.abs(Math.atan(r[k])*360/TAU))));
// chassis pose on the table: y offset, pitch about z, roll about x (radians)
export const rest=q=>{const c=q*RAT.axle/TAU*TN,n=Math.floor(c),f=c-n,i=((n%TN)+TN)%TN,j=(i+1)%TN,l=(a,b)=>a+(b-a)*f;return{y:l(lift[i],lift[j]),pitch:-Math.atan(l(tilt[i][0],tilt[j][0])),roll:Math.atan(l(tilt[i][1],tilt[j][1]))}};
