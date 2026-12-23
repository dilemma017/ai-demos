// ---------- world + rules (pure logic, no drawing) ----------
const L=6000,TAU=Math.PI*2,PI=Math.PI;
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mod=(a,n)=>((a%n)+n)%n;
function rng(s){const f=()=>{f.s=(f.s+0x6D2B79F5)>>>0;let t=f.s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};f.s=s>>>0||1;return f}
const hash=(a,b=0,c=0)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);h=Math.imul(h^h>>>16,2246822519);return((h^h>>>13)>>>0)/4294967296};
// road centre line: periodic, so a lap is learnable
const CX=[[58,2,.3],[25,5,1.1],[10.5,11,2.2]],CY=[[3.6,3,.4],[2.3,7,1.9],[.7,17,.2]];
const ev=(A,z)=>{let s=0;for(const a of A)s+=a[0]*Math.sin(TAU*a[1]*z/L+a[2]);return s};
const dv=(A,z)=>{let s=0;for(const a of A){const k=TAU*a[1]/L;s+=a[0]*k*Math.cos(k*z+a[2])}return s};
const d2=(A,z)=>{let s=0;for(const a of A){const k=TAU*a[1]/L;s-=a[0]*k*k*Math.sin(k*z+a[2])}return s};
const cx=z=>ev(CX,z),cy=z=>ev(CY,z)+15,dcx=z=>dv(CX,z),dcy=z=>dv(CY,z),curv=z=>d2(CX,z);
// periodic value noise
function vn1(z,per,s){const n=Math.round(L/per),t=mod(z,L)/L*n,i=Math.floor(t),f=t-i,g=f*f*(3-2*f);return lerp(hash(i%n,s),hash((i+1)%n,s),g)}
function vn2(z,u,pz,pu,s){const n=Math.round(L/pz),t=mod(z,L)/L*n,i=Math.floor(t),f=t-i,g=f*f*(3-2*f),v=u/pu,j=Math.floor(v),h=v-j,k=h*h*(3-2*h);
  const a=i%n,b=(i+1)%n;return lerp(lerp(hash(a,j,s),hash(b,j,s),g),lerp(hash(a,j+1,s),hash(b,j+1,s),g),k)}
const fbm2=(z,u,p,s)=>.5*vn2(z,u,p,p,s)+.26*vn2(z,u,p/2,p/2,s+1)+.15*vn2(z,u,p/4,p/4,s+2)+.09*vn2(z,u,p/8,p/8,s+3);
const HALF=7,EDGE=8.55;
const cliff=z=>sst(.38,.66,vn1(z,150,5));            // 0 = open slope, 1 = rock cut
const shelf=z=>11.5+15*sst(.30,.85,vn1(z,200,9));     // where the ground starts to fall to the sea
function ground(z,u){ // height relative to sea level
  const y=cy(z);
  if(Math.abs(u)<=9.4)return y-(Math.abs(u)>EDGE?.05:0);
  if(u<0){const a=-u-9.4,c=cliff(z);const n=fbm2(z,u,64,20),r=fbm2(z,u,14,40);
    const cut=c*(5+9*vn1(z,75,12))*sst(1.4,5.2+2*r,a)*(.72+.56*r);
    const open=(1-c)*(.10*a+2.6*sst(0,16,a)*r);
    const hill=Math.pow(Math.max(0,a-5),1.08)*.185*(.40+1.15*n)+Math.max(0,a-60)*.13*n;
    return y+cut+open+hill-.12*sst(0,1.2,a)*sst(2.4,1.2,a)}
  const s=shelf(z),n=fbm2(z,u,30,60),r=fbm2(z,u,10,80);
  const f=Math.max(0,u-s);const drop=y+7;const k=sst(0,34,f);
  return y-.05-.35*sst(9.4,s,u)*r*1.6+.5*r*sst(9.6,12,u)*(1-k)-drop*k+(n-.5)*7*k*(1-k)*2.4+(r-.5)*5*sst(2,14,f)*sst(44,18,f)}
function shoreU(z){let a=shelf(z),b=a+40;for(let i=0;i<12;i++){const m=(a+b)/2;ground(z,m)>0?a=m:b=m}return a}
// scenery
const props=(()=>{const R=rng(4242),P={palm:[],lamp:[],bush:[],grass:[],rock:[],sign:[],house:[],post:[]};
  const put=(k,z,u,s,extra={})=>{z=mod(z,L);P[k].push(Object.assign({z,u,s,r:R()*TAU,v:R(),x:cx(z)+u,y:ground(z,u)},extra))};
  for(let z=0;z<L;z+=50)put('lamp',z+6,-9.75,1);
  for(let z=0;z<L;z+=10)put('post',z,-9.0,1),put('post',z,9.0,1);
  for(let z=0;z<L;){const g=vn1(z,300,31);z+=g>.40?R()*14+9:R()*30+22;const u=10.6+R()*Math.max(.5,shelf(z)-11.5);put('palm',z,u,.82+R()*.42)}
  for(let z=20;z<L;z+=22+R()*46){const c=cliff(z);if(c<.35)put('palm',z,-(11.5+R()*22),.8+R()*.5)}
  for(let z=0;z<L;z+=1.15){const a=R(),u=-(10.9+Math.pow(a,1.9)*85);const rel=(ground(z,u)-ground(z,u+1.2));if(rel<1.6||R()<.25)put('bush',z,u,.38+R()*R()*1.45)}
  for(let z=0;z<L;z+=4.2){const u=10.4+R()*(shelf(z)-7);put('bush',z,u,.35+R()*.75)}
  for(let z=0;z<L;z+=1.15){const l=R()<.45;const u=l?-(9.5+R()*R()*9):9.5+R()*R()*13;put('grass',z,u,.45+R()*.7)}
  for(let z=0;z<L;z+=13){const c=cliff(z);if(c>.4)put('rock',z,-(10.7+R()*2.2),.35+R()*.9);if(R()<.7)put('rock',z,shelf(z)+6+R()*24,.8+R()*2.6)}
  for(let z=0;z<L;z+=24){const k=curv(z);if(Math.abs(k)>.00115)put('sign',z,k>0?-9.55:9.55,1,{d:k>0?1:-1})}
  for(let i=0;i<34;i++){const z=R()*L;const u=-(48+R()*75);put('house',z,u,.9+R()*.8)}
  for(const k in P)P[k].sort((a,b)=>a.z-b.z);return P})();
// ---------- eras ----------
const ERAS=[2026,2016,2006,1996,1986,1976,1966],TEXT=6;
const CARS=[ // w,h,l
  {n:'you',w:1.94,h:1.24,l:4.5},{n:'sedan',w:1.84,h:1.44,l:4.7},{n:'suv',w:1.92,h:1.72,l:4.6},{n:'hatch',w:1.78,h:1.5,l:4.05},{n:'truck',w:2.45,h:3.45,l:8.2}];
const LANES=[{x:-5.25,v:-25},{x:-1.75,v:-30},{x:1.75,v:35},{x:5.25,v:28}];
const VMAX=72,T_DOWN=1.25,T_UP=1.05;
class Game{
  constructor(seed){this.reset(seed)}
  reset(seed=(Math.random()*1e9)|0){this.seed=seed;this.R=rng(seed);this.t=0;this.rt=0;this.era=0;this.year=2026;this.best=2026;
    this.p={z:560,x:1.75,v:67,vx:0,steer:0,roll:0,pitch:0,bump:0};this.cars=[];this.id=1;this.next=LANES.map(()=>0);
    this.freeze=0;this.slow=0;this.inv=0;this.clean=0;this.sinceEra=9;this.trans=null;this.over=0;this.textT=0;this.shake=0;this.boost=0;this.crashes=0;this.misses=0;this.dist=0;
    this.ev=[];this.bits=[];this.lastMiss=-9;this.fell=0;this.gid=(this.gid|0)+1;this.fr=0;
    LANES.forEach((l,i)=>{let z=this.p.z+[150,95,118,62][i];this.next[i]=z;});this.spawn(1)}
  emit(type,o={}){this.ev.push(Object.assign({type,t:this.rt},o))}
  spawn(){const p=this.p;LANES.forEach((l,i)=>{ // lane heads move with their lane
      while(this.next[i]<p.z+640){const R=this.R;let z=this.next[i];
        if(l.v>0){const o=i==2?3:2;const near=this.cars.find(c=>c.lane==o&&Math.abs(c.z-z)<20);if(near)z=near.z+22+R()*8} // never a closed wall
        const a=R();let type=a<.40?1:a<.62?2:a<.84?3:4;if(type==4&&(i==1||i==2))type=1;
        this.cars.push({id:this.id++,type,z,x:l.x+(R()-.5)*.5,v:l.v,lane:i,col:Math.floor(R()*6),on:l.v<0,hit:0,ox:0,oy:0,vy:0,hx:0,rot:0,rx:0,vr:0,done:0,gap:9,y0:0});
        this.next[i]=z+(l.v>0?40+R()*66:46+R()*92)}});}
  step(dt,inp){ // dt fixed 1/120 of real time
    this.rt+=dt;if(this.trans){this.trans.t+=dt;if(this.trans.t>this.trans.T+.45)this.trans=null}
    this.shake*=Math.exp(-dt*5);this.boost*=Math.exp(-dt*1.6);
    if(this.freeze>0){this.freeze-=dt;return}
    let k=1;if(this.slow>0){this.slow-=dt;k=lerp(1,.38,clamp(this.slow/.55,0,1))}
    if(this.over){this.over+=dt;k=Math.max(0,1-this.over*1.2)*.6}
    dt*=k;this.t+=dt;const p=this.p;this.inv=Math.max(0,this.inv-dt);this.sinceEra+=dt;
    // controls
    let s=this.over?0:clamp(inp.steer||0,-1,1);p.steer+=(s-p.steer)*Math.min(1,dt*10);
    const tv=inp.brake&&!this.over?30:VMAX+this.boost*8;p.v+=(tv-p.v)*dt*(tv<p.v?1.1:.62);
    const tx=p.steer*13.5*Math.sqrt(p.v/VMAX);p.vx+=(tx-p.vx)*Math.min(1,dt*7);
    const drift=curv(p.z)*p.v*p.v*.16;p.x+=(p.vx-drift)*dt;const oz=p.z;p.z+=p.v*dt;this.dist+=p.v*dt;
    p.roll+=(-p.vx*.0075-p.roll)*Math.min(1,dt*8);p.pitch+=((p.v<tv-4?.008:0)-p.pitch)*Math.min(1,dt*5);
    LANES.forEach((l,i)=>this.next[i]+=l.v*dt);
    // rail
    const lim=EDGE-.98+.42;if(Math.abs(p.x)>lim){const sd=Math.sign(p.x);p.x=sd*lim;if(this.inv<=0&&!this.over)this.crash(null,sd);else p.vx=-sd*Math.max(2,Math.abs(p.vx)*.3)}
    // traffic
    const me=CARS[0];for(const c of this.cars){
      if(c.hit){c.hit+=dt;c.z+=c.v*dt;c.x+=c.hx*dt;c.vy-=19*dt;c.oy+=c.vy*dt;if(c.oy<0){c.oy=0;c.vy*=-.34;c.vr*=.7;c.hx*=.8;c.v*=.86}c.rot+=c.vr*dt;c.rx+=c.vr*.45*dt*(c.oy>.05?1:0);continue}
      c.z+=c.v*dt;if(this.inv>0&&c.z-p.z>-3&&c.z-p.z<34){const d=c.x-p.x,w=(CARS[c.type].w+me.w)/2+.45;if(Math.abs(d)<w){const sd=c.sw||(c.sw=d>0?1:-1);c.x+=sd*dt*8.5}}const m=CARS[c.type],dz=c.z-p.z,hl=(m.l+me.l)/2,gap=Math.abs(c.x-p.x)-(m.w+me.w)/2;
      if(Math.abs(dz)<hl){c.gap=Math.min(c.gap,gap);c.was=1;
        if(gap<-.10&&Math.abs(dz)<hl*.97&&this.inv<=0&&!this.over){this.crash(c,Math.sign(c.x-p.x)||1);break}}
      else if(c.was&&!c.done&&dz<0){c.done=1;const d=c.x-p.x;this.emit('pass',{x:d,rel:p.v-c.v,car:c.type,gap:c.gap});
        if(c.gap<.95&&c.gap>-.1&&p.v-c.v>12&&this.inv<=.25&&!this.over)this.miss(c,Math.sign(d))}}
    this.cars=this.cars.filter(c=>c.z>p.z-60&&c.z<p.z+900);this.spawn();
    // debris
    for(const b of this.bits){b.t+=dt;b.vy-=16*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<.03){b.y=.03;b.vy*=-.4;b.vx*=.7;b.vz*=.8}}this.bits=this.bits.filter(b=>b.t<b.life);
    if(this.over)return;
    // clean driving wins time back: the year counter is the progress bar
    if(this.era==TEXT){this.textT-=dt;if(this.textT<=0)this.end('time')}
    else if(this.inv<=0){this.clean+=dt;const o=Math.floor(this.year);this.year+=dt*(this.era==0?.55:10/12.5);if(Math.floor(this.year)!=o)this.emit('tick',{year:Math.floor(this.year)});
      if(this.era>0&&this.year>=ERAS[this.era-1])this.shift(this.era-1,{x:p.x,z:p.z+6,y:1})}
    this.best=Math.max(this.best,Math.floor(this.year))}
  shift(to,at){const from=this.era,y0=HUD.year(this);this.era=to;this.year=ERAS[to];this.sinceEra=0;this.trans={y0,from,to,up:to<from,t:0,T:to<from?T_UP:T_DOWN,x:at.x,z:at.z,y:at.y,s:hash(this.id,to,7)*1000};
    this.fell=to>from;if(to<from)this.boost=1;if(to==TEXT)this.textT=9;this.emit('era',{from,to,up:to<from})}
  miss(c,side){this.misses++;this.lastMiss=this.rt;this.emit('miss',{x:side,gap:c.gap});if(this.sinceEra<(this.fell?this.era==TEXT?1.5:4:.95))return; // after a crash you first have to drive clean for a while
    if(this.era>0){this.shift(this.era-1,{x:this.p.x,z:this.p.z+8,y:1})}else{this.year=Math.floor(this.year)+1;this.boost=.6;this.emit('tick',{year:this.year})}}
  crash(c,side){const p=this.p,R=this.R;this.crashes++;this.clean=0;this.freeze=.13;this.slow=.75;this.inv=1.9;this.shake=1;const rel=c?p.v-c.v:p.v*.6;
    this.emit('crash',{x:side,rel,car:c?c.type:-1});
    const ix=c?(p.x+c.x)/2:side*EDGE,iz=c?Math.min(p.z+2.4,(p.z+c.z)/2+.6):p.z+1.5;
    if(c){c.hit=.0001;const on=c.v<0;c.v=on?-4+R()*8:Math.max(c.v,p.v*.80);c.hx=side*(5+R()*4)+(Math.abs(c.x-p.x)<.4?(R()<.5?-5:5):0);c.vy=c.type==4?3.4:5.4+R()*2;c.vr=(R()<.5?-1:1)*(c.type==4?1.2:2.6+R()*2.2)}
    for(let i=0;i<46;i++)this.bits.push({x:ix+(R()-.5)*1.2,y:.4+R()*.7,z:iz,vx:(R()-.5)*13-side*2,vy:2+R()*6.5,vz:p.v*(.35+R()*.6),t:0,life:.5+R()*1.1,k:R()<.55?0:1,s:.02+R()*.07,r:R()*6.28});
    p.v*=c&&c.v<5?.34:.45;p.vx=-side*5;p.steer=0;
    if(this.era==TEXT){this.end('crash');return}
    this.shift(this.era+1,{x:ix,z:iz,y:.7})}
  end(why){this.over=.0001;this.emit('over',{why})}
  // camera shared by every era
  cam(){const p=this.p,b=6.5+this.boost*.5,zc=p.z-b,sh=this.shake*this.shake*(this.freeze>0?.2:1),T=this.rt;
    const rz=p.x*.80,la=26,k=cy(p.z+la)-cy(zc);
    const x=cx(zc)+rz+Math.sin(T*61)*.07*sh,y=cy(zc)+1.92+Math.sin(T*47)*.09*sh+Math.sin(T*23)*.006,z=zc;
    const tx=cx(p.z+la)+p.x*.62,ty=cy(p.z)+.98+k*.72,tz=p.z+la;
    const yaw=Math.atan2(tx-x,tz-z),pit=Math.atan2(ty-y,Math.hypot(tx-x,tz-z));
    return{x,y,z,yaw,pitch:pit,roll:p.vx*.0016+Math.sin(T*53)*.012*sh,fov:.93+.05*(p.v/VMAX)+.05*this.boost}}
}
