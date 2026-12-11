// The fixed negative, the foreground occluders and the road share one camera.
const W=1920,H=1080, PI=Math.PI, clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const bell=(t,c,w)=>Math.exp(-((t-c)**2)/(w*w));
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function sheet(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function poly(g,pts,color){g.fillStyle=color;g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);g.closePath();g.fill()}
function line(g,pts,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
function ellipse(g,x,y,rx,ry,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill()}
function grad(g,top,bottom,stops){const a=g.createLinearGradient(0,top,0,bottom);stops.forEach(([n,c])=>a.addColorStop(n,c));return a}
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
const camera=new THREE.PerspectiveCamera(29,16/9,.06,450);
camera.position.set(0,1.72,8.35);camera.lookAt(0,1.05,0);camera.updateMatrixWorld();
function screen(p){const v=p.clone().project(camera);return [(v.x+1)*W/2,(1-v.y)*H/2]}
const pathPoints=[[-21,-260],[-12,-155],[-7,-87],[-5.7,-44],[-5.0,-20],[-4.0,-9],[-2.65,-3.35],[-.42,-.50],[3.1,.62],[6.8,.12],[10.9,-2.8],[14.5,-8.4],[15.4,-17.5],[13.2,-44],[12,-110]];
const path3=new THREE.CatmullRomCurve3(pathPoints.map(([x,z])=>v3(x,0,z)),false,'centripetal');
path3.arcLengthDivisions=4200;path3.updateArcLengths();
function roadPoint(u){return path3.getPoint(clamp(u))}
function roadside(u,d){const p=roadPoint(u),tan=path3.getTangent(clamp(u));return p.add(v3(tan.z*d,0,-tan.x*d))}
function ribbon(g,from,to,left,right,color,n=170){const A=[],B=[];for(let i=0;i<=n;i++){const u=from+(to-from)*i/n;A.push(screen(roadside(u,left)));B.push(screen(roadside(u,right)))}poly(g,A.concat(B.reverse()),color)}
function fir(g,x,base,h,dark,light,r){
 const w=h*(.12+r()*.08),lean=(r()-.5)*h*.07;
 line(g,[[x+lean,base-h],[x,base]],dark,Math.max(1,w*.12));
 for(let k=1;k<=17;k++){const a=k/18,cy=base-h+a*h*.91,cx=x+lean*(1-a),span=w*(.04+Math.pow(a,.8))*(.8+.28*r());
  for(const s of [-1,1]){const e=cx+s*span,dy=h*(.042+r()*.045);
   poly(g,[[cx,cy-h*.08],[cx+s*span*.48,cy+dy*.04],[e,cy+dy*.45],[e+s*span*.11,cy+dy*.21],[e-s*span*.03,cy+dy*.7],[cx+s*span*.58,cy+dy],[cx,cy+dy*.61]],dark);
   poly(g,[[cx,cy-h*.045],[cx+s*span*.52,cy+dy*.21],[e,cy+dy*.43],[cx+s*span*.51,cy+dy*.43],[cx+s*span*.22,cy+dy*.28]],light);
  }
 }
}
function landscape(){
 const c=sheet(),g=c.getContext('2d'),r=random(177);
 g.fillStyle=grad(g,0,610,[[0,'#334e72'],[.47,'#97a5bc'],[.85,'#f5bfa4'],[1,'#e0cbbb']]);g.fillRect(0,0,W,H);
 const glow=g.createRadialGradient(1320,245,0,1320,245,340);glow.addColorStop(0,'#f8d4a84d');glow.addColorStop(1,'#eecab000');g.fillStyle=glow;g.fillRect(900,0,850,590);
 ellipse(g,1320,213,28,28,'#f5dcbc');
 for(let i=0;i<90;i++){let x=r()*W,y=r()*250;ellipse(g,x,y,.6+r(),.7,'#eee8df64')}
 function mountain(nodes,base,shade,snow,rock){
  const pts=[];
  for(let j=0;j<nodes.length-1;j++){let [x,y]=nodes[j],[xx,yy]=nodes[j+1],n=Math.ceil((xx-x)/11);
   for(let i=0;i<n;i++)pts.push([x+(xx-x)*i/n,y+(yy-y)*i/n+(r()-.5)*8])}
  pts.push(nodes.at(-1));poly(g,pts.concat([[W,base],[0,base]]),shade);
  for(let i=0;i<pts.length-1;){const n=Math.min(pts.length-1,i+2+Math.floor(r()*6)),[x,y]=pts[i],[xx,yy]=pts[n],fall=26+r()*65;
   const ridge=pts.slice(i,n+1),mid=(xx+x)/2,drift=fall*(.04+r()*.4);
   poly(g,ridge.concat([[xx+drift,yy+fall*.81],[mid+8,Math.min(y,yy)+fall*.40],[x+drift*.7,y+fall]]),yy<y?snow:rock);
   poly(g,[[mid,y+(yy-y)*.5+3],[xx+drift,yy+fall*.81],[mid+12,y+fall*.47]],shade);
   i=n;
  }
 }
 mountain([[0,260],[190,216],[320,245],[470,197],[600,239],[820,160],[960,205],[1120,139],[1203,190],[1390,253],[1580,186],[1800,232],[1920,182]],520,'#98a7b7','#c4cbd0','#8c9cab');
 mountain([[0,319],[175,274],[292,310],[448,230],[505,267],[622,196],[691,227],[752,201],[870,302],[981,266],[1108,321],[1286,245],[1382,272],[1479,218],[1608,289],[1731,250],[1920,321]],550,'#5c768e','#e5d7cf','#6c8196');
 for(let row=0;row<3;row++){
  const p=[],col=['#879aa8','#688394','#496a7b'][row];for(let x=-30;x<1980;x+=16){let y=346+row*32+Math.sin(x*.004+row)*27+Math.sin(x*.011)*7;p.push([x,y]);fir(g,x,y+11,12+r()*(15+row*7),col,col,r)}poly(g,p.concat([[1950,550],[-30,550]]),col);
 }
 g.fillStyle=grad(g,398,H,[[0,'#b3c5cd'],[.25,'#dde2e3'],[.57,'#adbfce'],[1,'#8399ad']]);g.beginPath();g.moveTo(-2,442);g.bezierCurveTo(395,380,557,458,956,420);g.bezierCurveTo(1300,390,1540,428,1920,404);g.lineTo(W,H);g.lineTo(0,H);g.fill();
 for(let i=0;i<10200;i++){const y=424+r()*660,x=r()*W;ellipse(g,x,y,(1+r()*8)*(y/900),.35+r()*.9,i%3?'#dce4e323':'#4668831c')}
 ribbon(g,0,1,-1.91,1.91,'#dae5e7');ribbon(g,0,1,-1.78,1.78,'#a8bcca');ribbon(g,0,1,-1.58,1.64,'#b6c8d3');
 for(let i=0;i<470;i++){const u=r(),d=(r()-.5)*3.6;ribbon(g,u,Math.min(1,u+.006+r()*.064),d,d+.007+r()*.019,i%4?'#d9e3e54d':'#7893a554',9)}
 for(let i=0;i<1900;i++){const u=r(),d=(r()<.5?-1:1)*(1.7+r()*.31),p=screen(roadside(u,d));ellipse(g,...p,.6+r()*3,.45+r()*.9,'#f1f2eb9c')}
 for(const [x,y,h] of [[74,455,258],[160,438,175],[490,434,84],[533,440,108],[615,435,56],[670,438,73],[1095,423,65],[1165,427,89],[1452,424,136],[1520,438,173],[1618,438,211],[1780,444,270],[1863,448,227]])fir(g,x,y,h,'#365969','#9fb3bb',r);
 // Snow poles along the outside edge repeat the road's perspective.
 for(const u of [.15,.24,.31,.52,.62,.75,.86]){const p=roadside(u,2.14),q=p.clone();q.y=.62;const a=screen(p),b=screen(q),width=Math.max(2,(a[1]-b[1])*.048);line(g,[a,b],'#725c51',width);line(g,[b,[b[0],b[1]+(a[1]-b[1])*.19]],'#d58a70',width*1.28)}
 return c;
}
function foreground(){
 const c=sheet(),g=c.getContext('2d'),r=random(480);
 function trunk(x,w,lean){
  const left=y=>x+lean*(1-y/H)+Math.sin(y*.006)*8-(.4+y/H*.17)*w;
  const right=y=>left(y)+w*(.74+.32*y/H);
  let edge=[];for(let y=-20;y<=H+25;y+=14)edge.push([left(y)+r()*3,y]);for(let y=H+25;y>=-20;y-=14)edge.push([right(y)+r()*3,y]);g.save();poly(g,edge,'#263b45');g.clip();
  const bark= g.createLinearGradient(x-w,0,x+w,0);bark.addColorStop(0,'#172a35');bark.addColorStop(.52,'#34434a');bark.addColorStop(1,'#59616a');g.fillStyle=bark;g.fillRect(x-w*2,-20,w*4,H+40);
  for(let i=0;i<1500;i++){let y=r()*H,x1=left(y)+r()*(right(y)-left(y)),l=2+r()*22,q=1+r()*5;poly(g,[[x1,y],[x1+q,y-2],[x1+q*1.35,y+l*.43],[x1+q*.5,y+l],[x1-1,y+l*.58]],['#192d37a0','#6271798c','#9ba5a54f','#324752','#192f3b73'][i%5])}
  for(let j=0;j<75;j++){let y=r()*H-100,u=r(),p=[];for(let i=0;i<8;i++){const yy=y+i*10;p.push([left(yy)+(right(yy)-left(yy))*u+Math.sin(j+i*.45)*3,yy])}line(g,p,j%4?'#142e3a8a':'#7a838187',1+r()*3)}
  for(let i=0;i<18;i++){let y=r()*H,x1=left(y)+r()*(right(y)-left(y));ellipse(g,x1,y,4+r()*7,11+r()*8,'#24343d');line(g,[[x1-5,y+4],[x1-6,y-9],[x1,y-14],[x1+5,y-7]],'#788084',2)}
  g.restore();
 }
 trunk(165,183,45);trunk(1790,209,-70);
 for(const side of [0,1]){const sx=side?1760:180,sg=side?-1:1;
  for(let i=0;i<14;i++){const y=-110+i*21+Math.sin(i)*43,len=70+r()*186,ey=y-45-r()*90;
   line(g,[[sx,y],[sx+sg*len*.52,y-32],[sx+sg*len,ey]],'#283e48',5+r()*7);
   for(let j=0;j<20;j++){let k=r(),px=sx+sg*k*len,py=y+(ey-y)*k;poly(g,[[px,py-4],[px+sg*(12+r()*16),py-13],[px+sg*5,py+18],[px-sg*8,py+22]],'#344f5b')}
  }
 }
 // Crusted banks frame the lower corners.
 for(const [x,rx] of [[80,315],[1870,277]]){ellipse(g,x,1094,rx,110,'#7992a6');ellipse(g,x-18,1089,rx,88,'#b1c2cf')}
 return c;
}