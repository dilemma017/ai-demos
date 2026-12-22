// four-bar leg search. crank at origin (forward +x, up +y), foot arc centre P, sole radius R
const N=144,R=12;
export function fb(p,phi){const[r,gx,gy,b,c,u,v,s]=p;const ax=r*Math.cos(phi),ay=r*Math.sin(phi);const dx=gx-ax,dy=gy-ay,d=Math.hypot(dx,dy);
 if(d>b+c||d<Math.abs(b-c))return null;const k=(b*b-c*c+d*d)/(2*d),h=Math.sqrt(Math.max(0,b*b-k*k));
 const bx=ax+(k*dx-s*h*dy)/d,by=ay+(k*dy+s*h*dx)/d;const ex=(bx-ax)/b,ey=(by-ay)/b;
 return{ax,ay,bx,by,th:Math.atan2(ey,ex),px:ax+u*ex-v*ey,py:ay+u*ey+v*ex}}
const segd=(px,py,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay;let t=((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy);t=Math.max(0,Math.min(1,t));return Math.hypot(px-ax-t*dx,py-ay-t*dy)};
export function cost(p,full){const[r,gx,gy,b,c,u,v]=p;let pen=0;const pos=x=>x>0?x*x:0;
 pen+=pos(17-Math.hypot(gx,gy))*2+pos(gy-20)*2+pos(9-r)*4+pos(r-11)*4+pos(11-b)*3+pos(12-c)*3+pos(b-34)+pos(c-34);
 const q=[];for(let i=0;i<N;i++){const f=fb(p,i/N*2*Math.PI);if(!f)return 1e6;q.push(f);
  pen+=(pos(f.by-22)+pos(Math.abs(f.bx)-28)+pos(8-segd(f.ax,f.ay,gx,gy,f.bx,f.by))+pos(Math.abs(f.px)-24)*.3)/N*8;
  if(Math.abs(f.th-q[0].th)>3)return 1e6}
 let best=1e9,bi;const w=Math.round(N*.53);
 for(const dir of[1,-1])for(let st=0;st<N;st+=2){let mn=1e9,mx=-1e9;const vs=[];
  for(let i=0;i<=w;i++){const f=q[(((st+dir*i)%N)+N)%N],g=q[(((st+dir*(i+1))%N)+N)%N];mn=Math.min(mn,f.py);mx=Math.max(mx,f.py);vs.push(g.px-f.px+(g.th-f.th)*R)}
  const S=-vs.reduce((a,b)=>a+b,0);if(S<=0)continue;const m=S/vs.length;let vv=0;for(const x of vs)vv+=(x/-m-1)**2;vv=Math.sqrt(vv/vs.length);
  let lift=-1e9;for(let i=w+4;i<N-4;i++){lift=Math.max(lift,q[(((st+dir*i)%N)+N)%N].py-mx)}
  let low=0;for(let i=w+3;i<N-3;i++)low+=pos(mx+.4-q[(((st+dir*i)%N)+N)%N].py);
  const C=(mx-mn)**2*12+vv*vv*60+pos(26-S)*.6+pos(S-36)*.6+pos(7-lift)*3+low*4+pos(28+mn)*2+pos(-mn-34)*2;
  if(C<best){best=C;bi={dir,st:st/N*360,flat:mx-mn,S,vv,lift,foot:mn}}}
 return full?{c:best+pen,pen,...bi}:best+pen}
if(process.argv[1].endsWith('legopt.mjs')){
const rnd=(a,b)=>a+Math.random()*(b-a);const pool=[];const t0=Date.now();
while(Date.now()-t0<25000){const p=[rnd(8,11),rnd(-30,30),rnd(-18,20),rnd(11,34),rnd(12,34),rnd(-45,45),rnd(-45,45),Math.random()<.5?1:-1];const c=cost(p);if(c<1e5){pool.push([c,p]);}}
pool.sort((a,b)=>a[0]-b[0]);console.log(pool.length,pool[0][0]);const out=[];
for(const[c0,p0]of pool.slice(0,60)){let p=p0.slice(),c=c0,sg=2.5;for(let i=0;i<1100;i++){const q=p.slice();for(let j=0;j<7;j++)if(Math.random()<.5)q[j]+=(Math.random()+Math.random()+Math.random()-1.5)*sg;const d=cost(q);if(d<c){c=d;p=q;sg*=1.15}else sg=Math.max(.01,sg*.985)}out.push([c,p])}
out.sort((a,b)=>a[0]-b[0]);for(const[c,p]of out.slice(0,6))console.log(p.map(x=>+x.toFixed(2)).join(', '),JSON.stringify(cost(p,true)))}
