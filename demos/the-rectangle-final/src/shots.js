// ---------- cameras ----------
const opn=(t,s)=>[Math.sin(t*1.7+s)*.6+Math.sin(t*3.1+s*2.3)*.3+Math.sin(t*7.3+s)*.08,Math.sin(t*1.3+s*1.7)*.6+Math.sin(t*2.7+s)*.3+Math.sin(t*6.1+s*3)*.08];
function sideCam(t,bx=0,o={}){const el=(o.el||38)*PI/180,D=100,h=opn(t,1);const tx=(o.x||0)+bx*.045+h[0]*.03,ty=(o.y??3.5)+h[1]*.02;const c=Math.cos(el),s=Math.sin(el);
  const tg=[tx,ty*c,-ty*s];return camera(vadd(tg,[bx*.02,D*s,D*c]),tg,o.fov||23)}
const hand=(t,s,k)=>{const h=opn(t,s);return[h[0]*k,h[1]*k,0]};
// ---------- stateless dust from events ----------
function dustAt(ev,t){const out=[];for(let e=0;e<ev.length;e++){const q=ev[e];let n=0,life=1.2,kind=0;if(q.type==='squeak'){n=26;kind=1}else if(q.type==='bounce'){n=9;life=.8}else if(q.type==='thud'){n=70;kind=2;life=2.2}else continue;
    if(t<q.t||t>q.t+life+.25)continue;const r=rng(e*131+7);for(let i=0;i<n;i++){const st=q.t+(kind==1?r()*.16:0),a=r(),b=r(),c=r(),d=r(),s=r();const u=t-st;if(u<0||u>life)continue;const k=1-Math.exp(-u*3.2);let x,y,z,sz,al;
      if(kind==1){x=q.x+(a-.5)*.7+(b-.5)*.9*k;z=q.z+q.dz*(.75+ (st-q.t)*q.v*.45)+q.dz*(.5+1.7*c)*k;y=.05+(.12+.5*d*d)*k;sz=(.10+.32*k)*(.6+.8*s);al=.34*Math.pow(1-u/life,1.6)}
      else if(kind==2){const side=r()<.5?-1:1;x=q.x+(a-.5)*2.7;z=q.z+side*(.72+(.4+1.5*c)*k);y=.05+(.1+.55*d*d)*k;sz=(.14+.55*k)*(.6+.8*s);al=.17*Math.pow(1-u/life,1.7);if(i%4==0){x=q.x+Math.sign(q.x)*(1.2+k*1.3*c);z=q.z+(a-.5)*1.6}}
      else{const an=a*TAU;x=q.x+Math.cos(an)*(.1+.45*b*k);z=q.z+Math.sin(an)*(.1+.45*b*k);y=.04+.28*d*k;sz=(.05+.18*k)*(.6+.8*s);al=.30*Math.pow(1-u/life,1.6)}
      out.push([x,y,z,sz,al,0,0,s])}}return out}
// ---------- running a rally with history ----------
class Run{constructor(m,drive){this.m=m;this.drive=drive;this.h=[];this.n=0;m.ev=[]}
  to(t){while(this.m.t<t-1e-6){this.drive&&this.drive(1/240);this.m.step(1/240);this.h.push([this.m.b.x,this.m.b.y,this.m.b.z]);if(this.h.length>3000)this.h.splice(0,1500)}return this}
  hist(){const o=new Float32Array(128),L=this.h.length;for(let i=0;i<32;i++){const p=this.h[Math.max(0,L-1-i*8)]||[0,1,0];o.set([p[0],p[1],p[2],1],i*4)}return o}}
const lookAt=(x,y,z,w=0)=>{const o=new Float32Array(128);for(let i=0;i<32;i++)o.set([x,y,z,w],i*4);return o};
const KIDS=()=>[{x:-.8,z:-6.95},{x:-17.3,z:-6.3},{x:17.3,z:6.3},{x:17.3,z:-6.3},{x:-17.3,z:6.3}];
const sideS=(t,m,o)=>({t,p:m.p,b:m.b,kids:KIDS(),marks:m.marks,cam:sideCam(t,m.b.x),hideNear:true,softZ:9,...o});
// ---------- shared directed moments (used by the film and by the game) ----------
const DROPS=(()=>{const r=rng(31);const a=[];for(let i=0;i<28;i++)a.push({z:(r()-.5)*1.34,y:.9+1.45*r(),r:.013+.017*r()*r()+(i<7?.009:0),v:i<17?.10+.22*r():.0,ph:r()*9,p:1.1+r()*1.7});return a})();
function sweatDrops(t){const o=new Float32Array(112);DROPS.forEach((d,i)=>{const u=(t+d.ph)/d.p,k=Math.floor(u),f=u-k;const run=(k+sst(.25,.8,f))*d.v*d.p;const span=1.9;const y0=2.36-((2.36-d.y)+run)%span;const len=d.v?Math.min(.42,((2.36-d.y)+run)%span*.6):0;o.set([d.z+.012*Math.sin(y0*9+i),y0,d.r,len],i*4)});return o}
const benchP=(side,o)=>({...mkPlayer(side),x:side*4.2,z:BENZ,y:.5,yaw:-PI/2,...o});
function towelScene(t,side=-1,other=true){ // changeover : towel + ball kid. 0..2.7
  const x=side*4.2,s=side;const p=benchP(side,{towel:1,sweat:1,drops:sweatDrops(t+3),ph:.012*Math.sin(t*2.1)-.006});
  // the ball kid : arrives, tips the bottle over, hurries away
  const xs=x+s*1.72,far=x+s*7.5;const a=.95,b=1.75;let kx,th=0,kv;if(t<a){const q=t/a;kx=lerp(far,xs,1-Math.pow(1-q,2.3));th=q>.72?.16*Math.sin((q-.72)/.28*PI):-.05*(1-q)}else if(t<b){kx=xs;const q=(t-a)/(b-a);th=q<.25?.05*Math.sin(q*4*PI):.34*Math.sin(clamp((q-.25)/.6)*PI)}else{const q=t-b;kx=xs+s*(5.5*q*q+.3*q);th=-.10*sst(0,.2,q)}
  const kid={x:kx,z:BENZ+.12,yaw:s*-PI/2,th};let bt;const hop=1.32;if(t<hop){const rel=th*.45;bt={x:kx-s*rel,y:2*KS+.0,z:BENZ+.12,rz:s*th*.8}}else{const q=clamp((t-hop)/.30);const bx=x+s*.98;bt={x:lerp(xs-s*.12,bx,q),y:lerp(2*KS+.02,.5,q*q)+.22*q*(1-q)*2,z:BENZ+.12,rz:q<1?s*.3*(1-q):s*.05*Math.exp(-(t-hop-.3)*7)*Math.sin((t-hop)*38)}}
  const ps=side<0?[p,other?benchP(1,{towel:1}):null]:[other?benchP(-1,{towel:1}):null,p];
  return{t:t+50,p:ps,b:{vis:0,x:0,y:0,z:0,R:mI()},kids:[kid],bottles:[bt],ballHist:lookAt(x,1.5,BENZ+2),marks:[]}}
function towelCam(t,side){const x=side*4.2,h=hand(t,4,.012);return camera([x-side*1.5+h[0],1.75+h[1],BENZ+9.2-t*.12],[x+side*.72+h[0]*.6,1.66+h[1],BENZ],35)}
function closeCam(t,side){const x=side*4.2,h=hand(t,6,.004);return camera([x-side*1.7+h[0]-side*t*.03,2.95+h[1],BENZ+5.2-t*.14],[x-side*.02+h[0]*.7,2.57-t*.03,BENZ+.2],21)}
function kidsOff(S){return S}
// winner tips over backwards
function toppleTh(u){ // returns angle 0..pi/2 with a small bounce
  if(u<=0)return 0;const w=2.05,a=.035*Math.cosh(w*u*1.25);if(a<PI/2)return a;const T=Math.acosh(PI/2/.035)/(w*1.25);let v=u-T;const b=.085*Math.abs(Math.sin(clamp(v/.26)*PI))*(v<.26?1:0)+.025*Math.sin(clamp((v-.26)/.16)*PI);return PI/2-b}
const TOPPLE_T=Math.acosh(PI/2/.035)/(2.05*1.25);
function handshake(t){ // both glide to the net, lean over it and touch corners
  const g=easeIO(t/1.35);const X=.60+.0;const xl=lerp(-3.7,-X,g),xr=lerp(3.9,X,easeIO((t-.08)/1.4));const vl=(t<1.35&&t>0)?Math.sin(t/1.35*PI):0;
  const th=Math.asin((X-PT)/(2*PH-.055));const l=sst(1.55,2.35,t),bk=Math.sin(clamp((t-1.05)/.5)*PI)*.05;
  const A=mkPlayer(-1),B=mkPlayer(1);A.x=xl;B.x=xr;A.z=B.z=.35;A.ph=.10*vl*(t<.7?1:-.5)+bk+th*l;B.ph=-(.10*vl*(t<.75?1:-.5)+bk+th*sst(1.62,2.40,t));if(t>1.5){A.ph=th*l+bk*(1-l);B.ph=-(th*sst(1.62,2.40,t)+bk*(1-l))}
  return[A,B]}
const TOUCH_T=2.38;
// official review
const REV={x:12.12,z:1.86};
function reviewState(t,out=true){ // 0..3.4
  const X=out?REV.x:12.0;const T0=.95;const q=t/T0;const path=u=>{const x=X-(1-u)*9.5;return[x,BS+ (1-u)*(1-u)*.9+ (1-u)*1.9,REV.z-(1-u)*1.6]};
  let p;if(t<T0)p=path(easeO(q*.8)/easeO(.8));else{const u=t-T0;p=[X+u*4.2,BS+u*3.1-u*u*3.2,REV.z+u*.7]}
  const gh=[];for(let i=1;i<16;i++){const u=Math.min(q,1)-i*.06;if(u>0)gh.push([...path(easeO(u*.8)/easeO(.8)),.62*(1-i/24),[1.0,.145,.025]])}
  const z1=easeIO((t-.75)/1.15),z2=easeIO((t-1.75)/.75);const tgt=vlerp([X-1.6,.3,REV.z-.2],[X-.10,0,REV.z],z1);
  const pos=vlerp(vlerp([X-7.5,4.2,REV.z+7.5],[X-.45,3.1,REV.z+1.5],z1),[X-.12,1.72,REV.z+.012],z2);const cam=camera(pos,vlerp(tgt,[X-.12,0,REV.z],z2),lerp(lerp(46,40,z1),52,z2));
  return{cam,b:{x:p[0],y:p[1],z:p[2],vis:t<T0+.75?1:0,R:mMul(mAxis([.3,.2,1],-t*(t<T0?7:4)),mI())},gh:t<T0+.9?gh:[],mark:t>=T0?1:0,zoom:sst(1.6,2.1,t),z2,X}}
function reviewS(t,out=true){const r=reviewState(t,out);const z=REV.z;
  const a=proj(r.cam,[out?11.88:11.82,0,z-.27]),b=proj(r.cam,[out?11.94:11.88,0,z-.27]);const vk=easeO((t-2.62)/.22);
  drawHud({review:{br:+sst(2.38,2.55,t).toFixed(3),x0:+(a[0]*1920).toFixed(1),x1:+(b[0]*1920).toFixed(1),y:+(a[1]*1080).toFixed(1),v:+vk.toFixed(3),out,text:out?'OUT BY 1 PIXEL':'IN BY 1 PIXEL'}});
  return{t,cg:1,p:[null,null],b:r.b,cam:r.cam,marks:r.mark?[[r.X,z,0,1]]:[],review:r.zoom,ghosts:r.gh,ballHist:lookAt(0,1,0)}}
const NOB={vis:0,x:0,y:0,z:0,R:mI()};
function toppleS(t,w){const p=mkPlayer(w),l=mkPlayer(-w);p.x=w*9.2;p.z=.4;const u=t-.28;p.ph=w*toppleTh(u);p.th=u<0?.03*Math.sin(t*20)*Math.exp(-t*3):0;l.z=.8;
  const h=hand(t,8,.02),dn=.28+TOPPLE_T,im=t>dn?Math.exp(-(t-dn)*9)*.03*Math.sin(t*70):0,f=sst(.3,1.5,t);
  const cam=camera([w*4.6+h[0],1.5+h[1]+im,8.7],[w*lerp(9.6,10.3,f)+h[0]*.5,lerp(1.42,1.0,f)+im,.2],lerp(37,36,f));
  return{t:t+80,p:w>0?[l,p]:[p,l],b:NOB,kids:KIDS(),marks:[],cam,ballHist:lookAt(w*9.5,1,0,1),cheer:.95,cheerT:t+2,foc:{d:9.8,s:130,m:15,r:2.4},exp:.8,dust:dustAt([{type:'thud',t:dn,x:p.x+w*1.45,z:p.z}],t)}}
function loserS(t,w){const l=mkPlayer(-w),p=mkPlayer(w);l.x=-w*11.6;l.z=-w*1.25;p.x=w*9.2;p.z=w*.55;p.yaw=.10;p.ph=w*PI/2;l.ph=w*.10*sst(1.95,2.45,t);
  const h=hand(t,9,.006);const cam=camera([w*18.0,1.42+h[1],w*1.5+h[0]],[-w*11.6,.98+h[1]*2,-w*.30+h[0]*2],27.5-t*.35);
  return{t:t+90,p:w>0?[l,p]:[p,l],b:NOB,kids:[KIDS()[1],KIDS()[4]],marks:[],cam,ballHist:lookAt(w*9.5,1,0,1),cheer:.96,cheerT:t+4,foc:{d:29.6,s:900,m:9.5,r:2.2},exp:1.0,noNet:1,dust:[]}}
function netS(t){const P=handshake(t);const h=hand(t,11,.008),q=easeIO((t-.7)/2.2);const cam=camera([h[0]+lerp(.6,.12,q),lerp(1.45,1.85,q)+h[1],lerp(8.9,8.5,q)],[h[0]*.6,lerp(1.3,1.50,q)+h[1],.35],lerp(50,32,q));
  return{t:t+100,p:P,b:NOB,kids:KIDS().slice(0,1),marks:[],cam,ballHist:lookAt(0,1.6,0,1),cheer:.62,app:.98,cheerT:t+6,foc:{d:cam.pos[2]-.35,s:150,m:15,r:1.6},exp:.82,dust:[]}}
