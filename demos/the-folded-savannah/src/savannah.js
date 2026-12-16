'use strict';
const canvas=window.canvas=document.createElement('canvas'), c=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),S=W/1920;
canvas.width=W;canvas.height=W*9/16;
const {sin,cos,PI,exp,sqrt,pow,min,max,abs,floor,atan2,hypot}=Math,T=2*PI;
let seed=78;
function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const R=(l,h)=>l+(h-l)*rand(),pick=a=>a[floor(rand()*a.length)],sat=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u,smooth=(a,b,t)=>{let x=sat((t-a)/(b-a));return x*x*(3-2*x)},pt=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)],mod=(x,m)=>x-m*floor(x/m);
function push(x=0,y=0,r=0,s=1,v=s){c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(s,v)}
function pop(){c.restore()}
function path(p,close=true){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);if(close)c.closePath()}
function poly(cl,p,st,w=1){path(p);if(cl){c.fillStyle=cl;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=w;c.stroke()}}
function line(cl,w,...p){path(p,false);c.strokeStyle=cl;c.lineWidth=w;c.stroke()}
function ellipse(cl,x,y,a,b,r=0){c.beginPath();c.ellipse(x,y,a,b,r,0,T);c.fillStyle=cl;c.fill()}
function box(cl,x,y,w,h){c.fillStyle=cl;c.fillRect(x,y,w,h)}
function stops(g,cls){cls.forEach((v,i)=>g.addColorStop(i/(cls.length-1),v));return g}
function grad(x,y,u,v,...cls){return stops(c.createLinearGradient(x,y,u,v),cls)}
function glow(x,y,r,...cls){return stops(c.createRadialGradient(x,y,0,x,y,r),cls)}
const ink='#321724',wine='#68172a',dark='#971d27',red='#cf2520',hot='#ed4520',fire='#ff7324',gold='#ffb82c',light='#ffe289',cream='#fff4c8',blue='#102937';
function sheet(cl,p,depth=4,edge='#ffe7a4',shadow='#42142077'){
 push(depth*.35,depth);poly(shadow,p);pop();poly(cl,p);
 if(edge)for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length];if(b[0]-a[0]>2)line(edge,1.3,a,b)}
}
function sigil(x,y,rx,ry,r,cl=ink){
 push(x,y,r,rx,ry);poly(cl,[[-1,-.28],[-.44,-.92],[.38,-1],[1,-.32],[.82,.64],[.03,1],[-.76,.72]]);pop()
}
function cycle(keys,t){
 let i=0;while(i+1<keys.length&&keys[i+1][0]<=t)i++;
 let b=keys[i],d=keys[(i+1)%keys.length],a=keys[mod(i-1,keys.length)],e=keys[(i+2)%keys.length];
 let h=(d[0]-b[0]+1)%1,u=(t-b[0])/h;
 return b.slice(1).map((v,j)=>{let k=j+1;return mix(v,d[k],u*u*(3-2*u))+h*u*(1-u)*((1-u)*(d[k]-a[k])/mod(d[0]-a[0],1)-u*(e[k]-v)/mod(e[0]-b[0],1))})
}
// feet, wrists / hocks, elbows / stifles. Front contacts flank 0.26, rear contacts flank 0.735.
const fore=[[0,467,-204,392,-204,250,-222,-.21],[.103,410,-121,355,-143,230,-208,.18],[.19,253,-13,232,-71,143,-173,.02],[.26,160,-12,158,-72,92,-168,0],[.34,54,-13,60,-66,40,-166,.02],[.408,-26,-55,16,-103,15,-188,-.48],[.54,-89,-176,-15,-168,40,-224,-.15],[.65,7,-206,81,-164,57,-236,.24],[.75,141,-152,180,-175,106,-231,.75],[.845,287,-121,282,-187,168,-226,1.0],[.94,430,-177,364,-207,226,-233,.19]];
const rear=[[0,-466,-192,-389,-215,-257,-227,-.46],[.13,-427,-139,-374,-173,-229,-210,-.85],[.265,-264,-115,-266,-183,-143,-210,-1.05],[.394,-74,-115,-154,-178,-54,-211,-.4],[.515,79,-98,-54,-138,1,-228,-.21],[.62,38,-28,-82,-96,-24,-208,-.06],[.66,-15,-12,-117,-81,-55,-193,0],[.732,-110,-12,-192,-83,-92,-165,0],[.81,-214,-12,-267,-95,-155,-175,0],[.89,-352,-84,-331,-155,-207,-193,-.8]];
function segment(a,b,w,v,pal,n){
 let dx=b[0]-a[0],dy=b[1]-a[1],l=hypot(dx,dy),[s,m,h,k]=pal;
 push(...a,atan2(dy,dx));let top=[l*.39,-w*.94],tip=[l+v*.54,-v*.14],bot=[l*.75,v*1.1];
 sheet(m,[[-w*.35,-w*.72],top,[l,-v],tip,[l,v],bot,[0,w],[-w*.58,w*.45]],3,h);
 poly(s,[[0,w],top,[l,v],bot]);poly(h,[[0,-w*.7],top,[l,-v],tip]);poly(k,[[0,w],[l,-v],[l*.4,w*.49]]);
 for(let j=0;j<n;j++){let t=(j+.6)/(n+.8);sigil(l*t,(j%2?-.34:.31)*mix(w,v,t),min(8,w*.24),min(7,w*.22),.27)}
 pop()
}
function limb(a,u,front,far,leap){
 let [x,y,b,d,e,f,ang]=cycle(front?fore:rear,mod(u+(far?.054:-.054),1));
 let t=leap; x=mix(x,front?(far?390:478):(far?-452:-492),t);y=mix(y,front?(far?-134:-220):(far?-178:-209),t);
 b=mix(b,front?(far?335:383):-394,t);d=mix(d,far?-174:-235,t);e=mix(e,front?257:-255,t);f=mix(f,-247,t);ang=mix(ang,front?.04:-.32,t);
 let pal=far?[ink,wine,'#c33a2a','#841627']:[dark,hot,gold,red],B=[b,d],E=[e,f],P=[x,y];
 segment(B,P,front?17:19,12,far?[ink,wine,dark,'#521826']:[red,fire,light,gold],2);
 segment(E,B,front?30:36,16,pal,4);
 segment(a,E,front?52:62,front?28:37,pal,5);
 push(x,y,ang);sheet(far?wine:gold,[[-15,-14],[4,-17],[29,-10],[36,4],[32,11],[-12,11],[-21,1]],2,far?red:cream);
 poly(far?ink:dark,[[-21,1],[9,6],[35,4],[32,11],[-12,11]]);for(let i=9;i<30;i+=10)line(far?ink:red,2,[i,-4],[i+6,5]);pop()
}
function felineHead(blink,wind){
 let outline=[[-82,18],[-66,-37],[-38,-63],[11,-70],[52,-54],[73,-23],[74,-9],[103,10],[98,34],[81,49],[69,64],[18,66],[-39,49]];
 sheet(grad(-40,-63,-28,64,fire,red,wine),outline,7,light);
 sheet(wine,[[-20,-46],[-48,-83],[-31,-93],[-7,-87],[11,-60]],3,light);
 poly(gold,[[-38,-63],[11,-70],[52,-54],[73,-23],[17,-40],[-19,-24]]);
 poly(hot,[[-66,-37],[-38,-63],[17,-40],[-24,26],[-82,18]]);
 poly(fire,[[-24,26],[17,-40],[37,-14],[23,39]]);
 poly(light,[[18,-39],[60,-35],[71,-22],[38,-14]]);
 poly(gold,[[68,-17],[74,-9],[103,10],[69,22],[44,5]]);
 poly(cream,[[-31,18],[24,27],[54,9],[85,14],[98,34],[73,50],[18,58]]);
 poly(light,[[18,58],[71,38],[81,49],[69,64],[18,66],[-15,45]]);
 poly(ink,[[37,-18],[66,-22],[57,-8],[43,2],[49,23],[74,38],[58,36],[32,19],[38,0],[25,-13]]);
 if(blink<.93){push(49,-12,-.22,1,1-blink);poly('#fff19b',[[-14,-3],[10,-5],[7,4],[-5,6]]);ellipse(ink,2,0,4.3,6);ellipse('white',5,-3,2,2);pop()}
 line(ink,4,[21,-17],[45,-21],[67,-23]);
 poly(ink,[[80,7],[106,9],[101,23],[94,27],[86,19]]);line(ink,3,[97,21],[92,34],[76,40],[56,41]);
 for(let i=0;i<7;i++)ellipse(wine,65+i%3*8,19+floor(i/3)*6,2,1.6);
 for(let i=0;i<4;i++)line('#fff1c8cc',1.25,[74,23+i*3],[23,21+i*9],[1,24+i*12]);
 for(let [x,y,r] of [[-45,4,8],[-18,-9,10],[6,-26,5],[11,8,7],[-12,14,4],[22,-53,6],[40,-47,4],[6,-56,4],[-54,21,6],[-29,36,5]])sigil(x,y,r,r*.79,.4);
 push(-37,-31,wind);sheet(ink,[[-23,13],[-53,-38],[-46,-54],[-21,-53],[0,-36],[12,-5]],4,gold);
 poly('#e98557',[[-37,-39],[-20,-39],[1,-14],[-15,-8]]);poly(cream,[[-47,-47],[-23,-47],[-41,-35]]);pop()
}

function cat(u,t,jump,prep,land,angle){
 let co=cos(T*u),g=(1-co)*.5*(1-jump),lift=sin(2*T*u-.7)*12,low=prep*80+land*64;
 let A=[-192+76*g,-287+38*sin(T*u)-22*g+low*.72],B=[166-55*g,-285+36*sin(T*u)+3*g+low];
 A[1]-=42*g; B[1]-=10*g;
 const surface=(k,v)=>{let x=mix(A[0]-53,B[0]+71,k),z=mix(A[1],B[1],k)-sin(k*PI)*(12+89*g-32*land),th=68-24*sin(k*PI)+47*exp(-((k-.79)**2)/.031);return [x,z+th*v+31*sin(k*PI)*v]};
 let H=[B[0]+135+16*jump,B[1]-47+24*sin(T*u+PI)-23*jump-33*prep];
 push(0,-267,angle);c.translate(0,267);
 let old;
 for(let n=0;n<=32;n++){let v=n/32,x=A[0]-26-501*v+84*v**4,y=A[1]-11-90*sin(v*4+t*3.1)*v-105*v**3-68*v*sin(T*u-v*4)-jump*54*v;
 let a=[x,y];if(old){let l=atan2(y-old[1],x-old[0]),h=hypot(y-old[1],x-old[0]),w=18-6*v+3*sin(v*PI*3);
 push(...old,l);let band=n>29?cream:n>16&&n%5<3?ink:n%4===0&&n<=16?wine:fire;
 poly(band,[[-6,-w],[h+3,-w],[h+4,w],[-6,w]]);
 poly('#47082144',[[-6,-w],[h+3,-w],[h+3,1]]);line('#ffe999ac',1.8,[-4,w],[h+2,w]);pop()}old=a}
 for(let f of [false,true])limb(f?B:A,u,f,true,jump);
 let ks=[0,.12,.28,.46,.61,.77,.91,1],p=ks.map(k=>surface(k,k==0||k==1?-.3:-1));
 sheet(red,[...p,...ks.slice().reverse().map(k=>surface(k,k==0||k==1?.3:1))],8,gold);
 for(let i=0;i<ks.length-1;i++){
 let k=ks[i],q=ks[i+1],a=p[i],b=p[i+1],d=surface(k,k==0?.3:1),e=surface(q,q==1?.3:1),m=surface(k,-.4+.22*cos(i*4)),n=surface(q,-.4+.22*cos((i+1)*4));
 poly(i%2?hot:fire,[a,b,n,m]);poly(i%2?gold:'#ff9230',[a,b,n]);line(light,2,a,b);
 poly(i%2?red:hot,[m,n,e]);poly(i%2?dark:'#b01d22',[m,d,e]);poly(i%2?gold:light,[pt(d,m,.27),pt(e,n,.15),e,d]);
 line('#ffcf6688',1,m,e)
 }
 seed=221;for(let i=0;i<42;i++){let k=(i%14+.55+R(-.26,.26))/14,v=floor(i/14)*.51-.79+R(-.1,.1),a=surface(k,v);sigil(...a,R(5,11),R(4,9),k*2-1.6,pick([ink,wine,ink]))}
 let neck=[[B[0]-36,B[1]-86],[H[0]-37,H[1]-56],[H[0]+24,H[1]+47],[B[0]+78,B[1]+48],[B[0]-16,B[1]+45]];
 sheet(hot,neck,4,gold);poly(fire,[neck[0],neck[1],neck[3]]);poly(gold,[neck[2],neck[3],pt(neck[0],neck[2],.54)]);poly(cream,[neck[2],neck[3],[B[0]+42,B[1]+72]]);
 for(let i=0;i<8;i++){let a=pt(neck[0],neck[1],.17+i%4*.18);sigil(a[0]+floor(i/4)*21,a[1]+16+floor(i/4)*24,8,6,-.52)}
 for(let f of [false,true]){
 let a=f?B:A;limb(a,u,f,false,jump);
 push(...a,f?.25*sin(T*u):-.41*cos(T*u),f?.91:1);
 let lp=[[-66,-23],[-36,-67],[7,-76],[54,-46],[66,-7],[41,45],[8,58],[-46,36]];
 sheet(grad(-40,-73,52,48,gold,hot,red),lp,5,light);
 poly('#b42226',[lp[0],lp[1],lp[6],lp[7]]);poly(fire,[lp[1],lp[3],lp[6]]);poly('#fcd761',[lp[1],lp[2],lp[3]]);
 for(let [x,y,r] of [[-36,-26,10],[-24,4,7],[-13,-46,7],[5,-18,11],[22,9,7],[30,-36,8],[42,-9,5],[-5,26,8]])sigil(x,y,r,r*.79,-.67);pop()
 }
 push(...H,-angle*.74+.043*sin(2*T*u),1.04);felineHead(exp(-((t-.21)**2)/.001),-.13+.12*sin(T*u));pop();pop()
}
const depart=5.20,hit=8.15,period=.60,stride=1325;
function motion(t){
 t-=.36*smooth(11.03,12,t);
 let air=sat((t-depart)/(hit-depart)),before=t<depart;
 let pace=t<.74?.88-7.433333333+(t-.74)*.21:.88+(t-depart)/period;
 let phase=mod(before?pace:t<hit?.88+.33*air:.21+(t-hit)/period,1);
 let dist=before?stride*(pace-.88):t<hit?air*1690:1690+stride*(t-hit)/period;
 let jump=smooth(0,.27,air)*(1-smooth(.70,1,air)),prep=1-smooth(.52,1.08,t)+.45*exp(-((t-5.01)**2)/.014),land=exp(-((t-8.225)**2)/.008);
 let height=4*air*(1-air)*322,angle=-.29*sin(air*T);
 return {phase,dist,jump,prep,land,height,angle,air}
}

function stock(){
 let tile=document.createElement('canvas'),D=768;tile.width=tile.height=D;
 let b=tile.getContext('2d'),v=b.createImageData(D,D);
 seed=61;
 for(let j=0;j<v.data.length;j+=4){
 let shade=rand()<.52?255:24;v.data[j]=shade;v.data[j+1]=shade*.93;v.data[j+2]=shade*.79;v.data[j+3]=R(2,15)
 }
 b.putImageData(v,0,0);
 for(let i=0;i<10400;i++){
 let x=R(0,D),y=R(0,D),l=R(2,20),a=R(-PI,PI);
 b.beginPath();b.moveTo(x,y);b.quadraticCurveTo(x+cos(a)*l*.56+R(-2,2),y+sin(a)*l*.48,x+cos(a)*l,y+sin(a)*l);
 b.strokeStyle=i%2?'#44121317':'#fff8cd26';b.lineWidth=R(.35,1.43);b.stroke()
 }
 return c.createPattern(tile,'repeat')
}
const grain=stock();
function fleck(x,y,r,cl){sigil(x,y,r,r*.44,R(-1,1),cl)}
function cloud(x,y,r,col){
 push(x,y,0,r);
 let p=[[-297,3],[-194,-7],[-152,-6],[-89,-24],[-72,-19],[14,-40],[109,-31],[135,-17],[216,-16],[274,-1],[94,3],[75,8],[-165,7]];
 sheet(col,p,4,'#fff9d1aa','#983b3729');poly('#fff1aa66',[p[3],p[6],p[10],p[12]]);
 line('#ffefbca9',3,[-153,18],[89,16],[154,18]);pop()
}
function sky(t,d,air,end){
 let sunx=1450-430*smooth(1,7.3,t)+350*end,suny=286+111*air+213*end,r=177+86*sin(air*PI)+43*end;
 box(grad(0,-35,0,775,'#22747d','#87b8a4','#ffcb75','#ff9753','#db5643'),0,0,1920,1080);
 box(glow(sunx,suny,1110,'#ffec8c','#ffc75588','#ff974100'),0,0,1920,1050);
 push(sunx,suny,t*.018);
 seed=8;for(let i=0;i<78;i++){let a=i*T/78;push(0,0,a);
 poly(i%2?'#fff5b419':'#ffb45219',[[r,-3],[1280,-R(2,40)],[1250,R(2,60)],[r,4]]);pop()}
 pop();
 for(let i=0;i<5;i++)ellipse('#fff1a015',sunx,suny,r+18+i*19,r+18+i*19);
 ellipse('#f78d39',sunx+4,suny+8,r,r);ellipse(grad(0,suny-r,0,suny+r,'#fffdeb','#fff9bd','#ffcd57'),sunx,suny,r,r);
 seed=354;for(let i=0;i<52;i++){let x=R(-334,2280);let y=R(20,565);let w=R(30,332);poly('#fff5cc19',[[x,y],[x+w*.48,y-R(2,15)],[x+w,y-2],[x+w*.78,y+2],[x+10,y+6]])}
 for(let i=0;i<11;i++)cloud(mod(i*729+345-d*.024-t*8,2850)-450,53+(i*161)%425,.53+i%4*.19,i%2?'#fff1c59c':'#f9d79c9e');
 for(let l=0;l<4;l++){
 let h=[476,559,656,744][l]-end*(l-1)*49,dx=-d*[.029,.064,.125,.23][l],a=[91,59,53,35][l];
 let points=[];
 for(let i=floor(-dx/117)-1;i<=(1920-dx)/117+1;i++)points.push([i*117+dx,h+a*(.57*sin(i*.78+l)+.59*cos(i*.35+l)+.28*sin(i*3.48))]);
 let col=['#dc8056','#c1503d','#84303c','#3d2539'][l];
 sheet(grad(0,h-a,0,h+158,col,['#ffc46e','#fc9057','#cf5d40','#a13531'][l]),[...points,[2110,1090],[-250,1090]],6,'#ffe9a7','#67223155');
 for(let i=1;i<points.length;i++){let x=points[i][0];poly(i%2?'#67153620':'#ffdb8922',[points[i-1],points[i],[x-151,985],[x-219,940]])}
 }
}
function tree(x,y,r,idx,l){
 push(x,y,0,r);
 seed=idx*331+2145;
 let darks=['#81323a','#442938','#192d34','#0c1d2b'],greens=['#b5583e','#78403a','#2e5650','#133744'],highs=['#d48349','#b16b36','#737433','#3e5a44'];
 let dark=darks[l],mid=greens[l],hi=highs[l],lean=R(-38,35);
 let trunk=[[-52,15],[-14,-90],[lean-19,-191],[lean-48,-256],[lean-21,-250],[lean+16,-205],[17,-95],[29,7]];
 sheet(dark,trunk,6,'#ed9f4f');poly(mid,[trunk[1],trunk[2],trunk[3],trunk[4],trunk[5]]);line(hi,3,[19,3],[8,-90],[lean+14,-183]);
 let branches=[];
 for(let i=0;i<10;i++){
 let k=i/9,xx=(k-.5)*577+lean,yy=-296-87*sin(k*PI)+R(-49,27);
 let a=[lean*.7,-136-R(0,79)],b=[xx*.53+lean*.52,yy*.62+R(-35,14)],d=[xx,yy+18];
 line(dark,15,a,b);line(dark,10,b,d);line(mid,3,[a[0],a[1]-7],[b[0]+1,b[1]-7],[xx+4,yy]);
 for(let j=0;j<4;j++)line(dark,R(3,8),pt(b,d,R(0,1)),[xx+R(-86,86),yy-20]);branches.push([xx,yy])
 }
 for(let [xx,yy] of branches){
 push(xx,yy,R(-.12,.12),R(.81,1.34));let p=[[-116,4],[-87,-27],[-52,-32],[-27,-55],[39,-50],[57,-42],[91,-35],[122,-5],[83,10],[34,8],[6,22],[-54,21]];
 sheet(dark,p,6,hi);poly(mid,[...p.slice(0,7),[61,-14],[-20,1]]);poly(hi,[p[1],p[3],p[5],[-40,-36]]);
 for(let j=0;j<52;j++){let v=R(-109,106),u=R(-50,-6)+abs(v)*.23;fleck(v,u,R(3,16),pick([mid,dark,hi,mid]))}
 pop()}
 pop()
}
function trees(t,d,end){
 for(let l=0;l<3;l++){
 let z=[.19,.47,1.02][l]*(1-.36*end),pitch=[327,777,2280][l],offset=-d*[.104,.26,.68][l]+[75,123,993][l],y=[590,698,801][l]-end*(l*57);
 for(let i=floor((-offset-460)/pitch);i*pitch+offset<2450;i++){
 let x=i*pitch+offset;if(l===2&&(abs(i)<1||i===3)||l===1&&i===4)continue;

 tree(x,y+21*sin(i*11),z*(.98+.27*sin(i*51+4)),i+18*l,l)
 }
 }
}
function reed(x,y,h,a,k,plume){
 push(x,y,a,h/225);
 let cols=[['#0e3340','#215451','#9ca04d'],['#622634','#bf4d25','#ffa52b'],['#b74525','#f79529','#ffe58c'],['#0c1d2c','#17414a','#296254']][k],bend=28*cos(h*.12);
 let p=[[-9,7],[-13+bend*.45,-118],[bend,-230],[12+bend*.52,-144],[10,4]];
 poly(cols[0],p);poly(cols[1],[p[0],p[1],p[2],[bend*.59,-118]]);line(cols[2],1.6,p[1],p[2],[bend*.59,-118],[1,1]);
 if(plume){line(cols[0],4,[0,0],[bend,-240],[bend+7,-299]);
 for(let i=0;i<11;i++){let q=-229-i*6,m=i%2?1:-1;poly(cols[i%3===0?2:1],[[bend,q],[bend+12*m,q-16],[bend+17*m,q-39],[bend+2,q-15]])}}
 pop()
}
function grass(d,view,s,t,front){
 let step=front?735:229;
 for(let i=floor((d-view)/step);i*step<d+view+step;i++){
 let X=i*step+sin(i*49.32)*(front?164:41);
 if(X>-340&&X<2050)continue;
 seed=4135+i*111;let size=(.63+.31*sin(i*7.9)+R(0,.22))*(front?1.54:.74),n=front?22:14;
 for(let j=0;j<n;j++){
 let x=X-d+R(-88,88);reed(x,front?277:37,size*R(64,245),R(-1.22,1)+sin(t*3+i)*.15,front?pick([0,3,3]):pick([1,2]),j%8===0)
 }
 }
}
function cliff(d,view,t,right){
 let e=(right?1806:-139)-d;
 if(right?e>view:e<-view)return;
 let v=right?1:-1;
 push(e,0,0,v,1);
 let p=[[0,0],[36,55],[14,79],[100,254],[71,353],[172,3800],[27000,3800],[27000,0]];
 poly(grad(0,0,0,500,'#b53524','#61162c','#241b30'),p);
 poly('#ee6128',[p[0],p[1],[183,109],[241,0]]);poly('#752336',[p[2],p[3],[188,705],[197,132]]);poly('#ed7431',[p[1],p[2],p[3],[59,63]]);
 for(let j=0;j<8;j++){
 let x=100+j*81;poly(j%2?'#46172a6e':'#ff964224',[[x,42],[x+147,132],[x+106,600],[x+49,376]])}
 pop();
 let start=right?max(-view,e): -view,stop=right?view:min(e,view);
 if(stop<=start)return;
 push();path([[start,0],[stop,0],[stop,2700],[start,2700]]);c.clip();
 for(let i=floor((d+start)/527)-1;i*527<d+stop+527;i++){
 let x=i*527-d;seed=368+i*391;
 for(let j=0;j<39;j++){
 let y=R(280,2280),r=R(28,289);
 let a=x+R(-10,520);
 poly(j%3?'#bd473116':'#150e2c34',[[a-r,y+R(-43,72)],[a+r*.66,y-R(2,53)],[a+r,y],[a,y+R(3,28)]])
 }
 }
 for(let i=floor((d+start)/176)-1;i*176<d+stop+176;i++){
  seed=995+i*178;let x=i*176-d,h=R(68,129);
  poly('#a02d27',[[x,25],[x+200,44],[x+116,195],[x-94,151]]);
  poly('#dd5120',[[x-38,35],[x+187,22],[x+143,h],[x+21,h+34]]);
  poly('#f89623',[[x-29,23],[x+182,5],[x+38,h+10]]);
  poly('#ffd15a',[[x-6,0],[x+181,0],[x+163,32],[x+26,51],[x,43]]);
  for(let n=0;n<41;n++)fleck(x+R(0,174),R(2,121),R(1,8),pick(['#fff0a45f','#9f292658','#ffae2755']));
  line('#ffe88e',4,[x,2],[x+177,2]);
  for(let j=0;j<4;j++){let y=R(119,260);line('#fc7f3655',R(1,4),[x,y],[x+R(13,80),y-6])}
 }
 pop()
}
function openReeds(t){
 if(t>1.47)return;
 let q=smooth(.14,1.47,t);seed=85;
 for(let i=0;i<71;i++){
 let x=R(-50,1970),k=x<1030?-1:1,dist=abs(x-1030);
 let y=1130+q*480,h=(R(220,535)+dist*.62)*(1-.32*q);
 reed(x+k*q*630,y,h,k*(.31+R(-.66,.25)+q*.87)+.04*sin(8*t+i),pick([0,0,1,2,3]),i%6===0)
 }
}
function dart(x,y,sz,r,a,flap){
 push(x,y,r,sz);
 let top=-17-13*a,neck=33+51*a,ny=-14-21*a;
 let amber=grad(-45,-8,57,20,a<.37?'#de6222':'#ffb441',a<.53?'#ffcd44':'#fff8cd');
 let w=sin(flap)*a;
 function wing(side){
 let y=top+104*w*side+14*side;
 let p=[[-31,0],[-52-a*8,y*.7],[-88*a-19,y],[-24,y*.89],[23,-10],[3,12]];
 sheet(side>0?amber:'#dc7027',p,3,cream);poly(side>0?light:hot,[p[0],p[2],p[4]]);poly(side>0?cream:'#ffd881',[p[2],p[3],p[4]]);
 poly('#582537',[p[2],pt(p[2],p[3],.51),pt(p[2],p[4],.38)]);
 }
 wing(-1);
 sheet(amber,[[-97*a-28,-5-17*a],[-35,-14],[17,top+14],[neck-13,ny],[neck+2,ny-4],[neck+26*a,ny+6],[neck,ny+7],[27,16],[-16,22]],4,cream);
 poly('#b93525',[[-41,-8],[-14,21],[29,14]]);poly(wine,[[neck-4,ny+1],[neck+24*a,ny+7],[neck+1,ny+7]]);
 ellipse(red,neck-6,ny,6,4);wing(1);pop()
}
function birds(t,dist,x,y,z,end){
 if(t<depart)return;
 for(let i=12;i>=0;i--){
 let s=t-depart-i*.072;if(s<0)continue;
 let a=smooth(.14,.94,s),k=smooth(.04,1.63,s),f=smooth(2.07,6.12,s);
 let u=sin(i*18.31),v=cos(i*9.7),scale=(.67+.27*v)*(1-.59*end);
 let bx=mix(x+(-135+i*4-dist)*z,283+u*210+i*13+f*1240,k),
 by=mix(y-(155+i*16)*sqrt(s)*z,249+v*119-59*sin(s*1.6+i)+f*14,k);
 dart(bx,by,scale,(1-a)*(i*.72+s*3)-.19+.23*sin(s*1.7+i),a,s*6.4+i*2.7)
 }
}
function spray(s,origin,heavy){
 if(s<0||s>1.45)return;seed=88;
 let n=heavy?510:31;
 for(let j=0;j<n;j++){
 let spread=rand(),speed=-97+sin(spread*6.28)*R(155,heavy?1399:505),vy=R(100,heavy?982:288)*(.27+.89*abs(cos(spread*6.28))),x=origin+speed*s+R(-31,30),y=s*(s*622-vy),r=R(1,heavy?16:9)*R(.33,1.1)*(1-s*.59);
 let color=pick([cream,gold,light,fire,'#bb462c']),a=R(0,T)+s*R(-14,14);
 if(y>3)continue;
 push(x,y,a,r);
 poly(color,[[-1,-1],[1,-.28],[.5,1],[-.7,.4]]);poly('#9a2c2844',[[-1,-1],[.5,1],[-.7,.4]]);pop()
 }
}
function dust(t,d){
 for(let f=-7;f<=6;f++)for(let v of [.29,.78]){
 let a=f<0?depart+(f+v-.88)*period:hit+(f+v-.21)*period;
 if(a<.91||a>depart&&a<hit||a>t||t-a>.56)continue;
 let h=motion(a).dist+(v<.5?111:-177);spray(t-a,h-d,false)
 }
 spray(t-hit,1888-d,true);spray(t-depart,-168-d,false)
}
function draw(t){
 let {phase,dist:d,jump,prep,land,height,angle,air}=motion(t);
 let intro=1-smooth(.24,1.84,t),wide=smooth(4.05,6.21,t)-smooth(7.08,8.64,t),end=smooth(9.25,12.12,t);
 let z=1.27+.102*sin(2.1*t)*(1-end)-.527*wide+intro*2.42-end*0.968;
 let x=978+sin(t*2.7)*63+wide*(air-.41)*235-829*intro+298*end;
 let y=821+655*intro+35*wide-163*end+land*24+5*sin(5*t);
 c.setTransform(S,0,0,S,0,0);c.lineJoin='round';sky(t,d,air,end);trees(t,d,end);
 let view=2190/z;
 let rim=smooth(3.96,5.51,t)-smooth(7.84,8.94,t);
 if(rim>0){push();c.globalAlpha=rim;box(grad(0,766,0,1070,'#ffb44900','#ed8c46aa','#ffdb84'),0,766,1920,330);pop()}
 for(let i=0;i<2;i++){
 let xx=(t-[2.76,9.78][i])*4750+876;
 if(xx>-1030&&xx<2950){push(xx,-487,.045,2.24,-1.47);tree(0,0,1,6+i,3);pop()}
 }
 push(x,y,0,z);
 grass(d,view,z,t,false);cliff(d,view,t,false);cliff(d,view,t,true);
 if(d<-50||d>1770){push();c.globalAlpha=max(smooth(-50,-550,d),smooth(1770,2120,d));ellipse('#47112544',-50,17,439,20);ellipse('#56201d7d',-35,11,312,15);pop()}
 pop();
 birds(t,d,x,y,z,end);
 push(x,y,0,z);push(0,-height);
 cat(phase,t,jump,prep,land,angle);pop();dust(t,d);
 grass(d,view,z,t,true);pop();
 openReeds(t);
 seed=915;for(let i=0;i<127;i++){
 let xx=mod(R(0,2000)-d*R(.12,.48),2010)-45,yy=R(12,1010)+sin(i+t*2)*31;
 fleck(xx,yy,R(1,5),i%4?'#fff5b877':'#ffbb3c99')
 }
 box(glow(955,480,1180,'#2a0a2100','#29122a00','#2507204d'),0,0,1920,1080);
 c.setTransform(1,0,0,1,0,0);box(grain,0,0,canvas.width,canvas.height)
}
window.draw=draw;
