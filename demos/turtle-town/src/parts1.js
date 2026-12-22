import * as T from 'three';
import * as G from './geo.js';
import * as K from './kin.js';
const {PI,TAU,ext,circ,hexa,box,cyl,tube,rod,ball,lathe,hull,tf,merge,gearPts,faceTeeth,slab,roundPoly}=G,{H,YC,YT,X0,XF,XR}=K;
export const AZ=35*PI/180,T2=YT+7,YR=T2+35.2,HX=3.1,BR=3.35;
export const parts=[];
export const add=(name,link,group,geos,o={})=>{const g=merge(geos.flat());parts.push({name,link,group,geo:g,...o});return g};
const mz=g=>G.orient(tf(g,{s:[1,1,-1]}));
// ---- shell surface -----------------------------------------------------
const RA=97,RB=77;
export const shellP=(a,t,off=0)=>{const f=(a,t)=>{const c=Math.cos(a),s=Math.sin(a),e=1/Math.hypot(c/RA,s/RB);const u=Math.max(0,t),r=60+(e-60)*u;
  const arch=9*Math.max(0,c)**10+4*Math.max(0,-c)**10;return new T.Vector3(r*c,YT-(22-arch)*Math.pow(u,1.7),r*s)};
 const p=f(a,t);if(!off)return p.toArray();const d=.01,tu=f(a+d,t).sub(f(a-d,t)),tv=f(a,t+d).sub(f(a,Math.max(0,t-d)));return p.add(tu.cross(tv).normalize().multiplyScalar(-off*1)).toArray()};
const up=shellP(.3,.3,1)[1]>shellP(.3,.3)[1]?1:-1;
const SP=(a,t,o)=>shellP(a,t,o*up);
add('Shell rim','body','shell',[slab((u,v)=>v<.12?(r=>[r*Math.cos(u*TAU),YT,r*Math.sin(u*TAU)])(53.8+6.2*v/.12):SP(u*TAU,(v-.12)/.88,0),(u,v)=>{if(v<.12){const r=53.8+6.2*v/.12;return[r*Math.cos(u*TAU),YT-3,r*Math.sin(u*TAU)]}const t=(v-.12)/.88,q=SP(u*TAU,t,-3);return q},180,26,true)],{lift:3});
const tile=(a,w,t0,t1,rise)=>{const f=(top)=>(u,v)=>{const x=u*2-1,y=v*2-1;const k=1-.2*Math.pow(Math.abs(y),2.4);const e=1-Math.pow(Math.abs(x),7),e2=1-Math.pow(Math.abs(y),7);return SP(a+x*w*k,t0+(t1-t0)*v,top?.35+rise*Math.sqrt(Math.max(0,e*e2)):.02)};return slab(f(1),f(0),12,10,false)};
const A=[],B=[],C=[];for(let i=0;i<14;i++)(i%2?A:B).push(tile((i+.5)/14*TAU,PI/14*.9,.1,.5,1.9));for(let i=0;i<20;i++)(i%2?C:A).push(tile((i)/20*TAU,PI/20*.9,.56,.94,1.7));
add('Scutes honey','body','scuteA',A,{lift:3});add('Scutes amber','body','scuteB',B,{lift:3});add('Scutes moss','body','scuteC',C,{lift:3});
// ---- chassis -------------------------------------------------------------
const O4=[K.LEG[1],K.LEG[2]];
const under=(x,z)=>{const a=Math.atan2(z,x);let lo=0,hi=1;for(let i=0;i<30;i++){const m=(lo+hi)/2,p=SP(a,m,-3);Math.hypot(p[0],p[2])<Math.hypot(x,z)?lo=m:hi=m}return SP(a,lo,-3)[1]};
const topF=Math.min(under(78,29),under(78,31))-.15,topR=Math.min(under(-78,29),under(-78,31))-.15,D0=YC+13.5,D1=YC+17.5;
const outline=roundPoly([[-63,H-5.4],[39,H-5.4],[58,H-3.4],[92,H+18],[92,H+32],[78,H+34],[78,topF],[70,topF],[70,H+32],[26,H+32],[21,H+40],[21,D1],[-21,D1],[-21,H+40],[-26,H+32],[-70,H+32],[-70,topR],[-78,topR],[-78,H+30],[-92,H+28],[-92,H+13],[-74,H-2]],4);
const win=[[[-75,H+5.4],[-5,H+5.4],[-5,H+20],[-8,H+27],[-75,H+27]],[[4,H+5.4],[58,H+5.4],[76,H+17],[76,H+27],[8,H+27],[4,H+20]]].map(w=>roundPoly(w,3));
const holes=[circ(BR,32,XR,H),circ(BR,32,X0,H),circ(BR,32,XF,H),circ(BR,32,0,YC),circ(3.05,32,...K.HEAD.P),circ(3.05,32,...K.TAIL.P),[[-10,D0],[10,D0],[10,D1-1.2],[-10,D1-1.2]].map(p=>[p[0],p[1]]),circ(5,32,0,D0-7.2+20,0).map(p=>p)].slice(0,7);
for(const s of[1,-1]){const f=g=>s>0?g:mz(g);const posts=[XR,XF].flatMap(x=>[ext(circ(3,32,x+O4[0],H+O4[1]),30.5,42.2),ext(hull([[x+O4[0],H+O4[1],5.6],[x+O4[0],H+29,5]]),27,31)]);
 add(s>0?'Frame right':'Frame left','body','frame',[ext(outline,27,31,[...holes,...win],.5),...posts].map(f),{side:s})}
const DK=ext(circ(3.4,40),D0,D1-1.2);
add('Deck and column','body','frame',[tf(ext([[-20,-26.9],[20,-26.9],[20,26.9],[-20,26.9]],D0,D1-1.2,[circ(3.45,40)],.4),{r:[-PI/2,0,0]}),box(19.6,2.6,4.2,[0,D0+1.4,28.8]),box(19.6,2.6,4.2,[0,D0+1.4,-28.8]),tube(8.6,3.45,D0+.5,YT-.02)]);
add('Dowels','body','shaft',[K.HEAD.P,K.TAIL.P].map(p=>tf(ext(circ(3,32),-31.6,31.6),{p:[p[0],p[1],0]})));
// ---- shafts & gears --------------------------------------------------------
const wheel=(m,z,z0,z1,a0,spk)=>{const r=m*z/2,rh=6.2,ro=r-1.25*m-2.6,h=[];if(spk)for(let i=0;i<spk;i++){const a=i/spk*TAU,b=(i+1)/spk*TAU,p=[],g=1.7;for(let k=0;k<=8;k++){const t=a+g/ro+(b-a-2*g/ro)*k/8;p.push([ro*Math.cos(t),ro*Math.sin(t)])}for(let k=0;k<=4;k++){const t=b-g/rh-(b-a-2*g/rh)*k/4;p.push([rh*Math.cos(t),rh*Math.sin(t)])}h.push(roundPoly(p,.8,2))}return ext(gearPts(m,z,a0),z0,z1,[hexa(HX+.1),...h],.3)};
const hub=(r,z0,z1)=>ext(circ(r,36),z0,z1,[hexa(HX+.1)]);
const mesh=(b,z1,a1,z2)=>{const f=(a1-b)*z1/TAU;return b+PI+(.5-f)*TAU/z2};
const aP=0,bI=Math.atan2(H-YC,X0),aI=mesh(bI,15,aP,30),aF=mesh(0,30,aI,30),aR=mesh(PI,30,aI,30);
const G0=18.5,G1=25;
add('Crank shaft','crank','shaft',[ext(hexa(HX),-33,85.6)]);
add('Drive pinion 15T','crank','gearA',[wheel(1.5,15,G0,G1,aP),hub(6,G1-.1,26.8)]);
add('Tram pinion 12T','crank','gearB',[ext(gearPts(1.25,12,PI/2),41.6,48.4,[hexa(HX+.1)],.3),hub(5.2,31.3,41.7)]);
add('Windmill pinion 12T','crank','gearB',[ext(gearPts(1,12,PI/2),7.6,9.7,[hexa(HX+.1)],.25),hub(4.4,-26.8,7.3)].slice(0,1).concat([hub(4.2,9.8,18.4),hub(4.4,-26.8,-24)]));
add('Hand crank','crank','handle',[ext(hull([[0,0,7],[27,0,5.4]]),80,85,[hexa(HX+.1)],.8),ext(circ(2.6,30,27,0),84.5,104),hub(7,78.6,80.2)]);
const knob=lathe([[0,0],[4.6,0],[5.6,1.4],[5,6],[5.8,12],[6.4,15],[5.4,18],[2.6,19.4],[0,19.6]]);
add('Crank knob','crank','knob',[tf(knob,{r:[PI/2,0,0],p:[27,0,85.6]})]);
add('Idler 30T','idler','gearA',[wheel(1.5,30,G0,G1,aI,5),hub(6,G1-.1,26.8)]);add('Idler shaft','idler','shaft',[ext(hexa(HX),-32.6,32.6),hub(5,31.2,32.6),hub(5,-32.6,-31.2),hub(5,-26.8,-24)]);
for(const[l,a,n]of[['axF',aF,'Front'],['axR',aR,'Rear']]){const h=n==='Front'?K.HEAD:K.TAIL;
 add(n+' leg gear 30T',l,'gearA',[wheel(1.5,30,G0,G1,a,5),hub(6,G1-.1,26.8)]);
 add(n+' axle',l,'shaft',[ext(hexa(HX),-37,37),hub(5,-26.8,-24)]);
 add(n+' eccentric',l,'gearB',[ext(circ(7,48,h.e,0),-2.6,2.4,[hexa(HX+.1)])]);
 for(const L of K.LEGS.filter(q=>(q.x===XF)===(n==='Front'))){const c=Math.cos(L.ph)*K.LEG[0],g=[ext(hull([[0,0,5.6],[c,0,5]]),33,37,[hexa(HX+.1)],.5),ext(circ(3,32,c,0),36.6,52.6),ext(circ(4.8,32,c,0),51.4,53.4)];add('Leg crank '+L.n,l,'gearB',L.s>0?g:g.map(mz),{leg:1})}}
// ---- legs ------------------------------------------------------------------
{const[,,,b,c,u,v]=K.LEG;const hs=[circ(3.25,32),circ(3.25,32,b,0)];
 const foot=[],a0=Math.atan2(v,u);const leg=[ext(hull([[0,0,6.6],[b,0,6.4],[u+(b*.35-u)*.25,v*.55,9.5],[u,v,11.6]]),43,51,hs,.8),ext(circ(K.R,72,u,v),42.8,68,[],1.4)];
 const spots=[[b*.5,-10,2.6],[b*.32,-19,2],[b*.72,-12.5,1.5]].map(([x,y,r])=>ext(circ(r,24,x,y),50.6,51.8,[],.4));
 const toes=[-.75,0,.75].map(k=>ball(2.6,[u+Math.cos(a0+PI*0+k)*7.6,v+Math.sin(a0+k)*7.6,67.4],[1,1,.7],16));
 for(const L of K.LEGS){const f=g=>L.s>0?g:mz(g);add('Leg '+L.n,'leg'+L.n,'skin',leg.map(f),{leg:1});add('Leg spots '+L.n,'leg'+L.n,'scuteC',[...spots,...toes].map(f),{leg:1});
  add('Rocker '+L.n,'rk'+L.n,'gearB',[ext(hull([[0,0,5],[c,0,5]]),38,42,[circ(3.25,32)],.5),ext(circ(3,32,c,0),41.6,52.6),ext(circ(4.8,32,c,0),51.4,53.4)].map(f),{leg:1})}}
// ---- head & tail -------------------------------------------------------------
{const lever=h=>[ext(circ(6.4,40),-8,8,[circ(3.3,32)]),ext(hull([[0,0,6.4],[...h.Q0,4]]),-7,-3,[circ(3.3,32)],.5),ext(circ(2,24,...h.Q0),-3.4,3)];
 const strap=h=>[ext(hull([[0,0,10],[h.L,0,4]]),-2.2,2,[circ(7.25,48),circ(2.2,24,h.L,0)],.4)];
 add('Head and neck','head','skin',[...lever(K.HEAD),rod([5.2,2.6,0],[31,18,0],6.2,8.2,28),ball(1,[39,22,0],[17,12.6,13.6],40),ball(1,[48,18.6,0],[10,7.4,10.4],32)]);
 for(const s of[1,-1])add(s>0?'Eye right':'Eye left','head','ink',[ball(3.1,[47,27,s*9.4],[1,1.12,.9],24)]);
 add('Eye glints','head','cream',[1,-1].flatMap(s=>[ball(.95,[49,28.6,s*11.5],[1,1,.8],12)]));
 add('Head spots','head','scuteC',[[33,33.2,0,3.4],[27.5,30,6,2.3],[27.5,30,-6,2.3],[39.5,34.1,5,1.8],[39.5,34.1,-5,1.8]].map(([x,y,z,r])=>ball(r,[x,y-.6,z],[1,.45,1],16)));
 const smile=[];const f=t=>{const a=(t-.5)*2.3;return[48+10.2*Math.cos(a),16.2+2.6*Math.abs(Math.sin(a))**1.6,10.5*Math.sin(a)]};for(let i=0;i<14;i++)smile.push(rod(f(i/14),f((i+1)/14),.55,.55,8));add('Smile','head','ink',smile);
 add('Tail','tail','skin',[...lever(K.TAIL),rod([-5.2,-1.2,0],[-20,-5,0],5.4,2.2,24),ball(2.3,[-20.4,-5.1,0],[1.6,1,1],16)]);
 add('Head rod','rodH','gearB',strap(K.HEAD));add('Tail rod','rodT','gearB',strap(K.TAIL))}
// ---- tram ring, vertical shaft --------------------------------------------------
const flat=g=>tf(g,{r:[-PI/2,0,0]});
{const hs=[circ(9,48)];for(let i=0;i<6;i++){const a=i/6*TAU+.09,b=(i+1)/6*TAU-.09,p=[];for(let k=0;k<=10;k++){const t=a+(b-a)*k/10;p.push([38.5*Math.cos(t),38.5*Math.sin(t)])}for(let k=0;k<=6;k++){const t=b-.1-(b-a-.2)*k/6;p.push([15*Math.cos(t),15*Math.sin(t)])}hs.push(roundPoly(p,2.5,3))}
 add('Tram ring gear 72T','ring','gearA',[flat(ext(circ(56,120),YC+18.6,YC+22,hs,.4)),tube(49,41.5,YC+9,YC+18.9,120,.3),tube(12.6,9,D1-1.1,YC+19,48,.2),tf(faceTeeth(1.25,12,72,42,48,PI/2),{p:[0,YC,0]})]);
 add('Windmill shaft','vs','shaft',[flat(ext(hexa(HX),YC+7.4,YR-6.9))]);
 add('Crown gear 16T','vs','gearB',[flat(ext(circ(10,48),YC+7.2,YC+11,[hexa(HX+.1)])),flat(ext(circ(5,32),YC+10.9,D0-.2,[hexa(HX+.1)])),tf(faceTeeth(1,12,16,7.7,9.7,PI/2,.5,.62),{p:[0,YC,0]})]);
 add('Cap pinion 10T','vs','gearB',[tf(flat(ext(gearPts(1,10,-PI/2),YR-9.4,YR-7.1,[hexa(HX+.1)],0)),{r:[0,AZ,0]})])}
export {ball,box,cyl,tube,rod,ext,circ,hexa,tf,lathe,hull,roundPoly,merge,faceTeeth,flat,PI,TAU,YT,YC,H,K,T,SP};
