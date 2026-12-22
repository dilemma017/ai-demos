/* ===== ENGINE: pure, deterministic. Only + - * / sqrt floor, never trig, Date or Math.random. ===== */
const W=96,H=45,N=W*H,TPS=10,TICKS=1500,THINK=5,CAP=2500,SLOTS=3200,TOTAL=SLOTS*2;
const START_SQUADS=6,START_UNITS=1500,MAX_SQUADS=24,MIN_SPLIT=10,MAX_ORDERS=64,MAX_SPAWN=60,BANK=600;
const RANGE=2.2,HP=10,SIGHT=6,POST_SIGHT=9,AMBUSH=3,FINAL=300,CRATES=[400,800,1200],CRATE_WARN=80;
const STANCES={assault:{speed:1.45,dmg:1,armor:1,brake:.3},march:{speed:2.1,dmg:.5,armor:1.15,brake:.75},hold:{speed:1,dmg:1,armor:.65,brake:.15}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
function mulberry(a){a>>>=0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mirrorPoint=i=>i?((i-1)^1)+1:0, mirrorMine=i=>i^1;

function makeMap(seed){
  const styles=['Twin Rivers','Stone Gates','Deep Woods','Broken Plains'];
  for(let attempt=0;;attempt++){
    const r=mulberry(Math.imul(seed|0,2654435761)^attempt*7919^0x51ED);r();r();
    const style=Math.floor(r()*4),T=new Uint8Array(N),rr=(a,b)=>a+(b-a)*r();
    const pts=[{x:48,y:22.5}],mines=[],pair=(list,x,y)=>{x=Math.floor(x)+.5;y=Math.floor(y)+.5;list.push({x,y},{x:W-x,y})};
    pair(pts,rr(27,35),rr(7,12));pair(pts,rr(27,35),rr(33,38));
    const up=r()<.5;
    pair(mines,rr(17,21),up?rr(6,10):rr(35,39));pair(mines,rr(38,42),up?rr(33,38):rr(7,12));pair(mines,rr(22,26),rr(19,26));
    const blob=(type,cx,cy,rad)=>{for(let y=0;y<H;y++)for(let x=0;x<48;x++){const dx=x+.5-cx,dy=y+.5-cy,k=rad*(.78+.44*r());if(dx*dx+dy*dy<k*k)T[y*W+x]=type}};
    if(style===0){
      let x=rr(37,42);const b=[rr(5,9),rr(20,25),rr(35,40)];
      for(let y=0;y<H;y++){x=clamp(x+rr(-.8,.8),36,43);if(b.some(q=>Math.abs(y-q)<2.6))continue;for(let k=0;k<3;k++)T[y*W+Math.floor(x)+k]=2}
      for(let k=0;k<5;k++)blob(1,rr(14,46),rr(2,43),rr(1.2,2.4));for(let k=0;k<5;k++)blob(3,rr(14,46),rr(2,43),rr(2,3.6));
    }else if(style===1){
      for(const wx of [rr(23,26),rr(39,43)]){const g=[rr(6,11),rr(19,26),rr(34,39)];for(let y=0;y<H;y++)if(!g.some(q=>Math.abs(y-q)<3.1))for(let k=0;k<2;k++)T[y*W+Math.floor(wx)+k]=1}
      for(let k=0;k<5;k++)blob(3,rr(14,46),rr(2,43),rr(1.8,3.2));for(let k=0;k<2;k++)blob(2,rr(28,38),rr(4,41),rr(1.8,3));
    }else if(style===2){
      for(let k=0;k<13;k++)blob(3,rr(12,48),rr(1,44),rr(2.4,4.6));for(let k=0;k<6;k++)blob(1,rr(16,47),rr(2,43),rr(1.1,2.2));for(let k=0;k<2;k++)blob(2,rr(18,44),rr(4,41),rr(2,3.2));
    }else{
      for(let k=0;k<14;k++)blob(1,rr(14,48),rr(1,44),rr(1.1,2.7));for(let k=0;k<4;k++)blob(2,rr(18,45),rr(3,42),rr(1.6,3));for(let k=0;k<5;k++)blob(3,rr(14,46),rr(2,43),rr(1.8,3.2));
    }
    const hq=[{x:8,y:22.5},{x:88,y:22.5}];
    const clear=(cx,cy,rad)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){const dx=x+.5-cx,dy=y+.5-cy;if(dx*dx+dy*dy<rad*rad)T[y*W+x]=0}};
    pts.forEach(p=>clear(p.x,p.y,4));mines.forEach(p=>clear(p.x,p.y,3));
    for(let y=0;y<H;y++)for(let x=0;x<48;x++){if(x<13&&y>2&&y<42)T[y*W+x]=0;T[y*W+W-1-x]=T[y*W+x]}
    const seen=new Uint8Array(N),q=[22*W+8];seen[q[0]]=1;
    for(let i=0;i<q.length;i++){const c=q[i],x=c%W;for(const d of [x?-1:0,x<W-1?1:0,-W,W]){const n=c+d;if(d&&n>=0&&n<N&&!seen[n]&&T[n]!==1&&T[n]!==2){seen[n]=1;q.push(n)}}}
    if(![...pts,...mines,hq[1]].every(p=>seen[Math.floor(p.y)*W+Math.floor(p.x)])||q.length<N*.72)continue;
    for(let c=0;c<N;c++)if(!seen[c]&&T[c]!==2)T[c]=1;
    const crates=CRATES.map(()=>{for(let k=0;k<200;k++){const y=Math.floor(rr(4,41));if(seen[y*W+47]&&seen[y*W+48]&&Math.abs(y-22)>5)return{x:48,y:y+.5}}return{x:48,y:22.5}});
    return{seed,style:styles[style],T,pts,mines,hq,crates,open:q.length};
  }
}

function validateOrders(o){
  if(!Array.isArray(o))return`strategy() must return an array of orders, got ${o===null?'null':typeof o}`;
  if(o.length>MAX_ORDERS)return`${o.length} orders returned, the limit is ${MAX_ORDERS} per decision`;
  for(let i=0;i<o.length;i++){
    const a=o[i],at=`order[${i}]`,num=k=>typeof a[k]==='number'&&Number.isFinite(a[k]);
    if(!a||typeof a!=='object')return`${at} is not an object`;
    const need={move:['squad','x','y'],split:['squad','count','x','y'],merge:['squad','into'],reinforce:['count']}[a.type];
    if(!need)return`${at} has unknown type ${JSON.stringify(a.type)??'undefined'}`;
    for(const k of need)if(!num(k))return`${at} (${a.type}) needs a finite number in "${k}"`;
    for(const k of ['squad','x','y','spread'])if(a[k]!==undefined&&!num(k))return`${at} (${a.type}) has a non-numeric "${k}"`;
    if(a.type==='reinforce'&&a.squad===undefined&&!(num('x')&&num('y')))return`${at} (reinforce) needs "squad", or "x" and "y" for a new squad`;
    if(a.stance!==undefined&&!Object.hasOwn(STANCES,a.stance))return`${at} has unknown stance ${JSON.stringify(a.stance)}`;
  }
  return null;
}

class Sim{
  constructor(seed){
    this.seed=seed;this.map=makeMap(seed);this.tick=0;this.fields=new Map();
    const F=()=>new Float32Array(TOTAL);
    this.X=F();this.Y=F();this.VX=F();this.VY=F();this.hp=F();this.ox=F();this.oy=F();this.dmg=F();
    this.alive=new Uint8Array(TOTAL);this.sq=new Uint16Array(TOTAL);this.eng=new Int16Array(TOTAL).fill(-99);this.freeAt=new Int32Array(TOTAL).fill(-99);
    this.start=new Int32Array(N*2+1);this.list=new Int32Array(TOTAL);this.key=new Int32Array(TOTAL);
    this.ctl=new Float32Array(N);this.linked=new Uint8Array(N);this.vis=new Uint8Array(N);this.seen=[new Int8Array(N),new Int8Array(N)];
    this.pts=this.map.pts.map(p=>({...p,owner:-1,prog:0}));this.mines=this.map.mines.map(p=>({...p,stock:500,by:-1}));
    this.crate=null;this.events=[];this.shots=[];this.deaths=[];
    this.t=[0,1].map(k=>({rng:mulberry(seed^0xA11CE),squads:new Map(),next:1,supply:0,units:0,kills:0,income:0,rally:1,upkeep:.6,cells:0,cursor:0,ignored:[]}));
    this.leader=-1;
    for(let c=0;c<N;c++){const x=c%W;if(this.open(c)){if(x<14)this.ctl[c]=1;if(x>=W-14)this.ctl[c]=-1}}
    for(let k=0;k<2;k++)for(let s=0;s<START_SQUADS;s++){
      const y=22.5+(s-2.5)*6.4,q=this.newSquad(k,k?W-9:9,y);q.cx=k?W-8:8;q.cy=y;
      for(let n=0;n<START_UNITS/START_SQUADS;n++)this.spawn(k,q.id,8,y,3.3);
    }
    this.hash=2166136261;this.count();this.link();this.look();
  }
  open(c){const t=this.map.T[c];return t===0||t===3}
  newSquad(k,x,y,stance='assault',spread=0){const t=this.t[k],q={id:t.next++,k,tx:x,ty:y,cx:x,cy:y,stance,spread,n:0,near:0,eng:0,hp:0,field:this.field(x,y)};t.squads.set(q.id,q);return q}
  spawn(k,id,x,y,rad){
    const t=this.t[k];let a,b,i=-1;
    do{a=t.rng()*2-1;b=t.rng()*2-1}while(a*a+b*b>1);
    for(let n=0;n<SLOTS;n++){const j=k*SLOTS+(t.cursor+n)%SLOTS;if(!this.alive[j]&&this.tick-this.freeAt[j]>8){i=j;t.cursor=(t.cursor+n+1)%SLOTS;break}}
    if(i<0)return false;
    this.alive[i]=1;this.sq[i]=id;this.hp[i]=HP;this.ox[i]=k?-a:a;this.oy[i]=b;this.VX[i]=this.VY[i]=0;this.eng[i]=-99;
    const px=x+a*rad;this.X[i]=k?W-px:px;this.Y[i]=y+b*rad;t.units++;t.squads.get(id).n++;return true;
  }
  /* nearest open cell to a requested position */
  snap(x,y){x=clamp(Math.floor(x),0,W-1);y=clamp(Math.floor(y),0,H-1);let best=y*W+x;if(this.open(best))return best;let bd=1e9;for(let c=0;c<N;c++)if(this.open(c)){const dx=c%W-x,dy=(c/W|0)-y,d=dx*dx+dy*dy;if(d<bd){bd=d;best=c}}return best}
  los(a,b){
    const x0=a%W+.5,y0=(a/W|0)+.5,dx=b%W+.5-x0,dy=(b/W|0)+.5-y0,len=Math.sqrt(dx*dx+dy*dy);if(!len)return true;
    const n=Math.ceil(len*2),px=-dy/len*.4,py=dx/len*.4;
    for(let i=1;i<n;i++){const x=x0+dx*i/n,y=y0+dy*i/n;if(!this.open(Math.floor(y+py)*W+Math.floor(x+px))||!this.open(Math.floor(y-py)*W+Math.floor(x-px)))return false}
    return true;
  }
  /* any-angle flow field: every cell stores the furthest straight-line waypoint toward the goal */
  field(x,y){
    const g=this.snap(x,y);let f=this.fields.get(g);if(f)return f;
    const way=new Uint16Array(N),dist=new Float32Array(N).fill(1e9),q=[g],inq=new Uint8Array(N);way[g]=g;dist[g]=0;
    for(let i=0;i<q.length;i++){
      const c=q[i],cx=c%W,cy=c/W|0;inq[c]=0;
      for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){
        if(!dx&&!dy)continue;const nx=cx+dx,ny=cy+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const n=ny*W+nx;
        if(!this.open(n)||(dx&&dy&&!(this.open(cy*W+nx)&&this.open(ny*W+cx))))continue;
        const d=dist[c]+(dx&&dy?1.4142:1);if(d<dist[n]-.001){dist[n]=d;way[n]=c;if(!inq[n]){inq[n]=1;q.push(n)}}
      }
    }
    const order=[];for(let c=0;c<N;c++)if(dist[c]<1e8&&c!==g)order.push(c);order.sort((a,b)=>dist[a]-dist[b]||a-b);
    for(const c of order){const w=way[way[c]];if(this.los(c,w))way[c]=w}
    f={g,way};this.fields.set(g,f);return f;
  }
  apply(k,orders){
    const t=this.t[k],fx=x=>k?W-x:x;t.ignored=[];t.spawned=0;
    orders.forEach((o,index)=>{
      const no=reason=>t.ignored.push({index,reason}),q=o.squad===undefined?null:t.squads.get(o.squad);
      if(o.squad!==undefined&&!q)return no('no such squad');
      const aim=(s,o)=>{if(o.x!==undefined&&o.y!==undefined){const x=clamp(fx(o.x),.5,W-.5),y=clamp(o.y,.5,H-.5),c=Math.floor(y)*W+Math.floor(x);
          if(this.open(c)){s.tx=x;s.ty=y}else{const g=this.snap(x,y);s.tx=g%W+.5;s.ty=(g/W|0)+.5}s.field=this.field(s.tx,s.ty)}
        if(o.stance)s.stance=o.stance;if(o.spread!==undefined)s.spread=clamp(o.spread,0,12)};
      if(o.type==='move')aim(q,o);
      else if(o.type==='split'){
        const n=Math.floor(o.count);if(n<MIN_SPLIT||q.n-n<MIN_SPLIT)return no(`both halves need ${MIN_SPLIT} units`);if(t.squads.size>=MAX_SQUADS)return no('squad limit');
        const s=this.newSquad(k,q.cx,q.cy,q.stance,q.spread);aim(s,o);const m=[];
        for(let i=k*SLOTS;i<(k+1)*SLOTS;i++)if(this.alive[i]&&this.sq[i]===q.id){const dx=this.X[i]-s.tx,dy=this.Y[i]-s.ty;m.push([dx*dx+dy*dy,i])}
        m.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let sx=0,sy=0;for(let j=0;j<n;j++){const i=m[j][1];this.sq[i]=s.id;sx+=this.X[i];sy+=this.Y[i]}
        s.cx=sx/n;s.cy=sy/n;s.n=s.near=n;q.n-=n;
      }else if(o.type==='merge'){
        const to=t.squads.get(o.into);if(!to||to===q)return no('bad "into" squad');
        for(let i=k*SLOTS;i<(k+1)*SLOTS;i++)if(this.alive[i]&&this.sq[i]===q.id)this.sq[i]=to.id;to.n+=q.n;t.squads.delete(q.id);
      }else{
        const n=Math.min(Math.floor(o.count),MAX_SPAWN-t.spawned,Math.floor(t.supply),CAP-t.units);
        if(n<1)return no('no supply, army cap or spawn limit');if(!q&&n<MIN_SPLIT)return no(`a new squad needs ${MIN_SPLIT} units`);if(!q&&t.squads.size>=MAX_SQUADS)return no('squad limit');
        let s=q;if(!s){s=this.newSquad(k,k?W-8:8,22.5);aim(s,o);s.cx=k?W-8:8;s.cy=22.5}
        for(let j=0;j<n;j++)if(this.spawn(k,s.id,8,22.5,2.6)){t.supply--;t.spawned++}
      }
    });
  }
  count(){
    const{X,Y,alive,key,start,list}=this;start.fill(0);
    for(let i=0;i<TOTAL;i++)if(alive[i]){const c=(Math.floor(Y[i])*W+Math.floor(X[i]))*2+(i>=SLOTS?1:0);key[i]=c;start[c+1]++}
    for(let c=0;c<N*2;c++)start[c+1]+=start[c];
    const at=this.at||(this.at=new Int32Array(N*2));at.set(start.subarray(0,N*2));
    for(let i=0;i<TOTAL;i++)if(alive[i])list[at[key[i]]++]=i;
  }
  around(p,rad){const n=[0,0],{start,list,X,Y}=this;for(let y=Math.max(0,Math.floor(p.y-rad));y<=Math.min(H-1,p.y+rad);y++)for(let x=Math.max(0,Math.floor(p.x-rad));x<=Math.min(W-1,p.x+rad);x++)for(let k=0;k<2;k++){const c=(y*W+x)*2+k;for(let j=start[c];j<start[c+1];j++){const i=list[j],dx=X[i]-p.x,dy=Y[i]-p.y;if(dx*dx+dy*dy<rad*rad)n[k]++}}return n}
  link(){
    const{ctl,linked}=this;linked.fill(0);
    for(let k=0;k<2;k++){const s=k?-1:1,h=22*W+(k?88:7),q=[h];linked[h]=k+1;
      for(let i=0;i<q.length;i++){const c=q[i],x=c%W;for(const d of [x?-1:0,x<W-1?1:0,-W,W]){const n=c+d;if(d&&n>=0&&n<N&&!linked[n]&&ctl[n]*s>.15){linked[n]=k+1;q.push(n)}}}}
  }
  look(){
    const{start,vis,map}=this;vis.fill(0);
    const disc=(cx,cy,rad,near,bit)=>{for(let y=Math.max(0,cy-rad);y<=Math.min(H-1,cy+rad);y++)for(let x=Math.max(0,cx-rad);x<=Math.min(W-1,cx+rad);x++){const d=(x-cx)*(x-cx)+(y-cy)*(y-cy),c=y*W+x;if(d<=rad*rad&&(map.T[c]!==3||d<=near*near))vis[c]|=bit}};
    for(let k=0;k<2;k++){const b=k+1;
      for(let c=0;c<N;c++)if(start[c*2+k+1]>start[c*2+k])disc(c%W,c/W|0,SIGHT,AMBUSH,b);
      disc(k?W-1-8:8,22,POST_SIGHT,POST_SIGHT,b);for(const p of this.pts)if(p.owner===k)disc(k?W-1-Math.floor(W-p.x):Math.floor(p.x),Math.floor(p.y),POST_SIGHT,AMBUSH,b);
      const s=k?-1:1;for(let c=0;c<N;c++)if(vis[c]&b){const v=this.ctl[c]*s;this.seen[k][c]=v>.15?1:v<-.15?-1:0}}
  }
  staticMap(k){
    const rows=[];for(let y=0;y<H;y++){let s='';for(let x=0;x<W;x++)s+='.#~f'[this.map.T[y*W+(k?W-1-x:x)]];rows.push(s)}
    const fp=(l,m)=>l.map((_,i)=>{const p=l[k?m(i):i];return{id:i,x:k?W-p.x:p.x,y:p.y}});
    return{width:W,height:H,style:this.map.style,terrain:rows,hq:{x:8,y:22.5},enemyHq:{x:88,y:22.5},points:fp(this.map.pts,mirrorPoint),mines:fp(this.map.mines,mirrorMine)};
  }
  observe(k){
    const t=this.t[k],e=this.t[1-k],b=k+1,fx=x=>k?W-x:x,s=k?-1:1,who=o=>o<0?null:o===k?'me':'enemy',terr=[],vis=[];
    for(let y=0;y<H;y++){let a='',v='';for(let x=0;x<W;x++){const c=y*W+(k?W-1-x:x);a+=this.open(c)?'e.m'[this.seen[k][c]+1]:'#';v+=this.vis[c]&b?'1':'0'}terr.push(a);vis.push(v)}
    const foes=new Map();for(let i=(1-k)*SLOTS;i<(2-k)*SLOTS;i++)if(this.alive[i]&&this.vis[Math.floor(this.Y[i])*W+Math.floor(this.X[i])]&b){let f=foes.get(this.sq[i]);if(!f)foes.set(this.sq[i],f={id:this.sq[i],x:0,y:0,count:0});f.x+=this.X[i];f.y+=this.Y[i];f.count++}
    const list=(l,m,g)=>l.map((_,i)=>{const p=l[k?m(i):i];return{id:i,x:fx(p.x),y:p.y,...g(p)}});
    return{tick:this.tick,maxTick:TICKS,time:this.tick/TPS,timeLeft:(TICKS-this.tick)/TPS,
      me:{supply:Math.floor(t.supply),income:t.income*TPS,units:t.units,territory:t.cells/this.map.open*100,rally:t.rally,upkeep:t.upkeep},enemy:{territory:e.cells/this.map.open*100},
      squads:[...t.squads.values()].map(q=>({id:q.id,x:fx(q.cx),y:q.cy,count:q.n,near:q.near,hp:q.hp/HP,engaged:q.n?q.eng/q.n:0,tx:fx(q.tx),ty:q.ty,stance:q.stance,spread:q.spread})),
      enemies:[...foes.values()].map(f=>({id:f.id,x:fx(f.x/f.count),y:f.y/f.count,count:f.count})).sort((a,b)=>a.id-b.id),
      points:list(this.pts,mirrorPoint,p=>({owner:who(p.owner),progress:p.prog*s})),
      mines:list(this.mines,mirrorMine,p=>{const seen=this.vis[Math.floor(p.y)*W+Math.floor(p.x)]&b;return{stock:Math.floor(p.stock),worker:seen?who(p.by):null}}),
      crate:this.crate&&{x:48,y:this.crate.y,opensIn:Math.max(0,this.crate.at-this.tick)/TPS,value:this.crate.value},
      territory:terr,visible:vis,ignored:t.ignored};
  }
  step(){
    const{X,Y,VX,VY,hp,ox,oy,dmg,alive,sq,eng,start,list,key,ctl,map}=this,tick=this.tick,ev=this.events=[],shots=this.shots=[],deaths=this.deaths=[];
    this.count();dmg.fill(0);
    const NX=this.NX||(this.NX=new Float32Array(TOTAL)),NY=this.NY||(this.NY=new Float32Array(TOTAL));
    for(let k=0;k<2;k++){
      const t=this.t[k],sg=k?-1:1,foe=1-k,hx=map.hq[foe].x;
      for(const q of t.squads.values()){q.R=Math.max(q.spread,.25*Math.sqrt(q.n)+.3);q.st=STANCES[q.stance];q.sx=q.sy=q.m=q.ax=q.ay=q.eng=q.hp=0}
      let q=null;
      for(let i=k*SLOTS,end=i+SLOTS;i<end;i++){
        if(!alive[i])continue;if(!q||q.id!==sq[i])q=t.squads.get(sq[i]);
        const x=X[i],y=Y[i],c=key[i]>>1,cx=c%W,cy=c/W|0,st=q.st;
        /* fire */
        if((tick+i)%5===0){
          let best=RANGE*RANGE,hit=-1;const x0=Math.max(0,cx-2),x1=Math.min(W-1,cx+2);
          for(let yy=Math.max(0,cy-2);yy<=Math.min(H-1,cy+2);yy++)for(let xx=x0;xx<=x1;xx++){const b=(yy*W+xx)*2+foe;for(let j=start[b];j<start[b+1];j++){const e=list[j],dx=X[e]-x,dy=Y[e]-y,d=dx*dx+dy*dy;if(d<best){best=d;hit=e}}}
          if(hit>=0){eng[i]=tick;const tc=key[hit]>>1,fq=this.t[foe].squads.get(sq[hit]);
            dmg[hit]+=1.7*st.dmg*(1+(t.rally-1)*.35)*(ctl[c]*sg>.15?1.3:1)*(map.T[tc]===3?.7:1)*STANCES[fq.stance].armor;shots.push(x,y,X[hit],Y[hit],k)}
        }
        const busy=tick-eng[i]<6;if(busy)q.eng++;
        /* walk */
        const g=q.field.g,w=q.field.way[c];let ax,ay;
        if(w===g){ax=q.tx+ox[i]*q.R;ay=q.ty+oy[i]*q.R}else{ax=w%W+.5+ox[i]*.7;ay=(w/W|0)+.5+oy[i]*.7}
        const dx=clamp(ax,.3,W-.3)-x,dy=clamp(ay,.3,H-.3)-y,d=Math.sqrt(dx*dx+dy*dy),sp=st.speed*(map.T[c]===3?.65:1)*(busy?st.brake:1);
        let vx=0,vy=0;if(d>.05){const v=Math.min(sp,d*2)/d;vx=dx*v;vy=dy*v}
        const S=.44;for(let yy=Math.max(0,Math.floor(y-S)),y1=Math.min(H-1,Math.floor(y+S));yy<=y1;yy++)for(let xx=Math.max(0,Math.floor(x-S)),x1=Math.min(W-1,Math.floor(x+S));xx<=x1;xx++){
          const b=(yy*W+xx)*2;for(let j=start[b],e=Math.min(start[b+2],start[b]+14);j<e;j++){const o=list[j];if(o===i)continue;const ex=x-X[o],ey=y-Y[o],r2=ex*ex+ey*ey;if(r2<S*S){if(r2>1e-6){const r=Math.sqrt(r2),p=(S-r)*3.4/r;vx+=ex*p;vy+=ey*p}else vy+=i>o?.5:-.5}}}
        const vl=Math.sqrt(vx*vx+vy*vy);if(vl>2.6){vx*=2.6/vl;vy*=2.6/vl}
        vx=VX[i]=VX[i]*.45+vx*.55;vy=VY[i]=VY[i]*.45+vy*.55;
        let nx=clamp(x+vx/TPS,.05,W-.05),ny=clamp(y+vy/TPS,.05,H-.05);
        if(!this.open(Math.floor(ny)*W+Math.floor(nx))){if(this.open(Math.floor(y)*W+Math.floor(nx)))ny=y;else if(this.open(Math.floor(ny)*W+Math.floor(x)))nx=x;else{nx=x;ny=y}}
        NX[i]=nx;NY[i]=ny;
        const hdx=x-hx,hdy=y-22.5;if(hdx*hdx+hdy*hdy<49)dmg[i]+=.22;
        if(!busy&&hp[i]<HP&&ctl[c]*sg>.15&&this.linked[c]===k+1)hp[i]=Math.min(HP,hp[i]+.06);
        q.hp+=hp[i];q.ax+=nx;q.ay+=ny;const mx=nx-q.cx,my=ny-q.cy;if(mx*mx+my*my<81){q.sx+=nx;q.sy+=ny;q.m++}
      }
    }
    for(const t of this.t)for(const q of t.squads.values())q.n0=Math.max(1,q.n);
    for(let i=0;i<TOTAL;i++)if(alive[i]){X[i]=NX[i];Y[i]=NY[i];hp[i]-=dmg[i];if(hp[i]<=0){const k=i>=SLOTS?1:0,t=this.t[k],q=t.squads.get(sq[i]);alive[i]=0;this.freeAt[i]=tick;t.units--;q.n--;this.t[1-k].kills++;deaths.push(X[i],Y[i],k)}}
    for(const t of this.t)for(const q of t.squads.values()){if(!q.n){t.squads.delete(q.id);continue}q.near=Math.min(q.m,q.n);if(q.m){q.cx=q.sx/q.m;q.cy=q.sy/q.m}else{q.cx=q.ax/q.n0;q.cy=q.ay/q.n0}q.hp/=q.n0}
    this.count();
    /* paint territory */
    for(let c=0;c<N;c++){const a=Math.min(6,start[c*2+1]-start[c*2]),b=Math.min(6,start[c*2+2]-start[c*2+1]);if(a!==b){const x=c%W,v=clamp(ctl[c]+(a-b)*(tick>=TICKS-FINAL?.09:.045),-1,1);ctl[c]=x<11?Math.max(.6,v):x>=W-11?Math.min(-.6,v):v}}
    if(tick%10===0){
      this.link();const old=this.old||(this.old=new Float32Array(N));old.set(ctl);
      for(let c=0;c<N;c++){if(!this.open(c))continue;const x=c%W,v=old[c];
        if(Math.abs(v)>.15){if(!this.linked[c])ctl[c]-=(v>0?1:-1)*Math.min(Math.abs(v),.09);else if(Math.abs(v)<1&&start[c*2+2]===start[c*2])ctl[c]=clamp(v*1.12,-1,1);continue}
        let a=0,b=0;for(const n of [x?c-1:-1,x<W-1?c+1:-1,c-W,c+W])if(n>=0&&n<N&&this.linked[n]){if(this.linked[n]===1)a++;else b++}
        if(a>=2&&!b)ctl[c]+=.05;else if(b>=2&&!a)ctl[c]-=.05}
    }
    /* objectives */
    this.pts.forEach((p,id)=>{const n=this.around(p,3),d=n[0]>n[1]*1.6&&n[0]>4?1:n[1]>n[0]*1.6&&n[1]>4?-1:0;if(!d)return;
      p.prog=clamp(p.prog+d*.025,-1,1);const k=d>0?0:1;
      if(p.owner===1-k&&p.prog*d>=0){p.owner=-1;ev.push({type:'lost',k:1-k,id,x:p.x,y:p.y})}
      if(p.owner!==k&&p.prog*d>=1){p.owner=k;ev.push({type:'capture',k,id,x:p.x,y:p.y});for(let y=-4;y<5;y++)for(let x=-4;x<5;x++){const c=Math.floor(p.y+y)*W+Math.floor(p.x+x),ex=c%W+.5-p.x,ey=(c/W|0)+.5-p.y;if(ex*ex+ey*ey<=17&&this.open(c))ctl[c]=d}}});
    const mined=[0,0];for(const m of this.mines){m.by=-1;if(m.stock<=0)continue;const n=this.around(m,2.6),k=n[0]>n[1]*2?0:n[1]>n[0]*2?1:-1;if(k<0)continue;m.by=k;const g=Math.min(m.stock,Math.min(40,n[k])*.0125);m.stock-=g;mined[k]+=g}
    const ci=CRATES.indexOf(tick+CRATE_WARN);if(ci>=0){this.crate={...map.crates[ci],at:tick+CRATE_WARN,value:250,prog:[0,0]};ev.push({type:'crate',k:-1,x:48,y:this.crate.y})}
    const cr=this.crate;if(cr&&tick>=cr.at){const n=this.around(cr,2.8);for(let k=0;k<2;k++){if(n[k]>4&&n[k]>n[1-k]*2)cr.prog[k]++;if(cr.prog[k]>=20&&this.crate){const v=Math.round(cr.value*(this.t[k].rally>1.05?2:1));this.t[k].supply=Math.min(BANK,this.t[k].supply+v);ev.push({type:'loot',k,x:48,y:cr.y,v});this.crate=null}}}
    let a=0,b=0;for(let c=0;c<N;c++){if(ctl[c]>.15)a++;else if(ctl[c]<-.15)b++}this.t[0].cells=a;this.t[1].cells=b;
    this.tick++;
    for(let k=0;k<2;k++){const t=this.t[k],mine=t.cells/(a+b);t.rally=1+clamp((.5-mine)*10,0,2);t.upkeep=clamp(1.3-t.units/1600,.1,1.3);
      t.income=((.8+.3*this.pts.filter(p=>p.owner===k).length)*t.rally*t.upkeep+mined[k])*(this.tick>=TICKS-FINAL?2:1);t.supply=Math.min(BANK,t.supply+t.income)}
    if(this.tick===TICKS-FINAL)ev.push({type:'final',k:-1});
    const lead=a>b*1.03?0:b>a*1.03?1:this.leader;if(lead!==this.leader){if(this.leader>=0)ev.push({type:'lead',k:lead});this.leader=lead}
    if(this.tick%THINK===0)this.look();
    let h=this.hash;for(let i=0;i<TOTAL;i+=7)if(alive[i])h=Math.imul(h^(X[i]*4096|0)^((Y[i]*4096|0)<<9),16777619);this.hash=Math.imul(h^a^(b<<12),16777619);
    return this.tick<TICKS;
  }
  result(){const[a,b]=this.t.map(t=>t.cells/this.map.open*100),winner=this.t[0].cells===this.t[1].cells?-1:this.t[0].cells>this.t[1].cells?0:1;return{pct:[a,b],winner,hash:(this.hash>>>0).toString(16).padStart(8,'0'),kills:this.t.map(t=>t.kills)}}
}
/* ===== END ENGINE ===== */
