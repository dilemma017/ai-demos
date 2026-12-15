const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
const {sin,cos,PI:pi,sqrt,hypot,floor,abs,max,min}=Math,T=pi*2;
const K='#151528',N='#2a2941',P='#fff4d7',W='#fffbec',R='#f53326',Y='#ffb928',B='#104fe4',L='#64daff',D='#132979';
let seed=1,t,travel,dot,small,grain,scale;
function r(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
const clamp=v=>min(1,max(0,v)),mix=(a,b,u)=>a+(b-a)*u,smooth=v=>clamp(v)**2*(3-2*clamp(v)),step=(a,b,x=t)=>smooth((x-a)/(b-a)),bump=(a,b,x=t)=>Math.exp(-(((x-a)/b)**2));
function curve(list,x=t){let i=1;while(i<list.length-1&&x>list[i][0])i++;let [a,b]=list[i-1],[u,v]=list[i];return mix(b,v,step(a,u,x))}
function push(x=0,y=0,a=0,s=1){c.save();c.translate(x,y);if(a)c.rotate(a);if(s!==1)c.scale(s,s)}
const pop=()=>c.restore();
function paintPath(p,f,k,w){if(f){c.fillStyle=f;c.fill(p)}if(k&&w){c.lineWidth=w;c.strokeStyle=k;c.stroke(p)}return p}
const path=(s,f,k=K,w=3)=>paintPath(new Path2D(s),f,k,w);
function poly(a,f,k=K,w=3,close=true){let p=new Path2D;p.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)p.lineTo(a[i],a[i+1]);if(close)p.closePath();return paintPath(p,f,k,w)}
const line=(a,k=K,w=2)=>poly(a,null,k,w,false);
function box(x,y,w,h,f,k=null,z=2){if(f){c.fillStyle=f;c.fillRect(x,y,w,h)}if(k){c.lineWidth=z;c.strokeStyle=k;c.strokeRect(x,y,w,h)}}
function oval(x,y,a,b,f,k=null,w=2,ang=0){let p=new Path2D;p.ellipse(x,y,a,b,ang,0,T);return paintPath(p,f,k,w)}
function orb(x,y,a,f,k=null,w=2){oval(x,y,a,a,f,k,w)}
function arc(x,y,a,b,e,k,w){let p=new Path2D;p.arc(x,y,a,b,e);paintPath(p,null,k,w)}
function grad(x,y,u,v,...cols){let g=c.createLinearGradient(x,y,u,v);cols.forEach((f,i)=>g.addColorStop(i/(cols.length-1),f));return g}
function clip(x,y,w,h){push();c.beginPath();c.rect(x,y,w,h);c.clip()}
function pattern(n,a,col){let el=document.createElement('canvas');el.width=el.height=n*4;let ctx=el.getContext('2d');ctx.fillStyle=col;for(let i=0;i<2;i++){ctx.beginPath();ctx.arc((.25+i*.5)*n*4,(.25+i*.5)*n*4,a*4,0,T);ctx.fill()}let p=c.createPattern(el,'repeat');p.setTransform(new DOMMatrix().scale(.25));return p}
function texture(){
 dot=pattern(10,1.9,'#17152e55');small=pattern(6,1.12,'#20132765');
 let el=document.createElement('canvas');el.width=el.height=768;let ctx=el.getContext('2d'),im=ctx.createImageData(768,768);
 for(let i=0;i<im.data.length;i+=4){let v=r()>.53?255:12;im.data.set([v,v*.91,v*.78,r()*19],i)}
 ctx.putImageData(im,0,0);ctx.fillStyle='#46280f33';for(let j=0;j<390;j++)ctx.fillRect(r()*768,r()*768,r()**3*9+.5,1.1);grain=c.createPattern(el,'repeat')
}
// The contact track is sampled in print-space units. Offset the centre of each tyre
// along the normal, then solve the rigid axle spacing on that second curve.
let road=[],ax=[],radius=34,wb=147;
const base=-1790, hill=x=>base+step(5110,5700,x)*(127*sin((x-5080)/224)+32*sin(x/101));
function add(x,y){road.push({x,y})}
function build(){
 for(let x=-1000;x<1690;x++)add(x,0);
 for(let i=0;i<600;i++){let a=i*pi/1200;add(1690+380*sin(a),-380+380*cos(a))}
 for(let y=-380;y>-1430;y--)add(2070,y);
 for(let i=0;i<580;i++){let a=i*pi/1160;add(2430-360*cos(a),-1430-360*sin(a))}
 for(let x=2430;x<10001;x++)add(x,hill(x));
 let s=-1000;
 road.forEach(({x,y},i)=>{let a=road[max(i-1,0)],b=road[min(i+1,road.length-1)],th=Math.atan2(b.y-a.y,b.x-a.x);x+=radius*sin(th);y-=radius*cos(th);if(i)s+=hypot(x-ax[i-1].x,y-ax[i-1].y);ax.push({s,x,y,th})})
}
function pt(s){let i=0,j=ax.length-1;while(j-i>1){let h=(i+j)>>1;if(ax[h].s<s)i=h;else j=h}let a=ax[i],b=ax[j],u=(s-a.s)/(b.s-a.s);return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),th:mix(a.th,b.th,u)}}
function jumpY(x){
 let q=x,dy=0,y=0;
 for(let i=0;i<6;i++){
  const u=clamp((q-2860)/990);
  y=base-4080*u*u*(1-u)**2;
  dy=-8160*u*(1-u)*(1-2*u)/990;
  q=x-radius*dy/hypot(1,dy)
 }
 return y-radius/hypot(1,dy)
}
function pos(s){
 let h=wb/2,a,b;
 for(let j=0;j<5;j++){a=pt(s-h);b=pt(s+h);h+=(wb-hypot(a.x-b.x,a.y-b.y))/2}
 let x=(a.x+b.x)/2,y=(a.y+b.y)/2,th=Math.atan2(b.y-a.y,b.x-a.x);
 let lift=0;
 if(s>4200&&s<5500){
 let lo=45,hi=wb/2;
 for(let i=0;i<22;i++){
 let dx=(lo+hi)/2,ya=jumpY(x-dx),yb=jumpY(x+dx);
 if(hypot(2*dx,yb-ya)>wb)hi=dx;else lo=dx;
 a={x:x-dx,y:ya};b={x:x+dx,y:yb}
 }
 th=Math.atan2(b.y-a.y,b.x-a.x);lift=y-(a.y+b.y)*.5
 }
 return {x,y:y-lift,th,lift,error:abs(wb-hypot(a.x-b.x,a.y-b.y))}
}
const keys=[[0,210,935],[1.18,1210,680],[1.82,1450,220],[2.65,1910,822],[4.12,3080,735],[5,3710,789],[6.02,4430,650],[6.86,4860,530],[7.62,5420,908],[8.65,6270,590],[9.2,6480,355],[10.35,7270,808],[12.35,8770,800],[14,10040,760]];
function distance(q){let j=1;while(j<keys.length-1&&q>keys[j][0])j++;let [a,b,d]=keys[j-1],[e,f,g]=keys[j],l=e-a,u=(q-a)/l;return mix(b,f,smooth(u))+l*u*(1-u)*(d*(1-u)-g*u)}
const cuts=[1342,3046,4500,6244];let hits=[];
function prepare(w){canvas.width=w;canvas.height=w*9/16;c.lineJoin=c.lineCap='round';texture();build();hits=cuts.map(v=>{let i=0;while(distance(i/600)<v)i++;return i/600});let error=0;for(let i=0;i<840;i++)error=max(error,pos(distance(i/60)).error);return {w,h:canvas.height,hits,error,spots:cuts.map(pos),end:pos(distance(14))}}
function wheel(x){
 push(x,0);orb(0,0,34,K);arc(0,0,31,3.35,5.87,'#545268',2.4);arc(0,0,31,.6,1.97,'#494353',1);
 push(0,0,travel/34);for(let i=0;i<18;i++){c.rotate(T/18);line([0,31,2,33],'#857267',1.25)}
 orb(0,0,24,P);orb(0,0,20,N,K);for(let i=0;i<8;i++){c.rotate(pi/4);poly([-3,4,0,19,4,19,4,5],i%2?'#aabdc1':W,null)}
 arc(0,0,22,0,1.25,Y,3);arc(0,0,26,2,3.4,W,1.25);pop();orb(0,0,12,'#8596a7',K);orb(0,0,7,K);orb(-1,-1,3,W);pop()
}
function ribbon(x,y,s){
 let a=[],b=[];for(let i=0;i<=62;i++){let u=i/62,xx=x-u*s,yy=y-16*u+u*(11*sin(12*u-t*17)+8*sin(7*u-t*9))-20*u*u,h=(8+4*sin(8*u-12*t))*(1-u**6);a.push(xx,yy-h);b.unshift(xx,yy+h)}
 poly(a.concat(b),R,K,3);line(a.slice(2,98),'#ff9271',1.6);line(b.slice(20,108),'#961431',2.4)
}
function rider(brake,land){
 const j=sin(31*t)*1.3+sin(69*t)*.55,lean=.16*(1-brake)-.11*brake+land*.13;
 let hx=6+lean*72,hy=-139+land*9+j;
 // split ends and hand-stitched saddle
 ribbon(hx-25,hy+42,145);ribbon(hx-27,hy+36,212+8*sin(t*9));
 path('M-65 -69 Q-81 -50 -28 -52 L10 -55 Q26 -70 9 -71Z','#462334');line([-60,-65,5,-66],'#ce7650',2);
 path('M-38 -73 Q-28 -108 -4 -113 L13 -92 L19 -69Z',Y,K,4);
 push(-22,-69,lean);path('M-16 0 Q-25 -37 1 -53 Q23 -60 36 -39 L40 -8 Q28 6 -16 0Z','#ffae1c',K,4);
 path('M-13 -2 Q-15 -28 -2 -39 L7 -33 L8 -19 L31 -10 L14 -9 L22 -2Z','#da5620',null);path('M-13 -4 L-8 -35 L-1 -24 L11 -9Z',small,null);line([-15,-5,13,-5,35,-10],K,3);line([-9,-31,0,-43,10,-46],P,3);
 path('M4 -49 L12 -52 L31 -6 L23 -4Z','#703425',K,2.4);line([10,-47,25,-10],Y,1.3);pop();
 push(hx,hy,.05+.08*sin(t*3)-brake*.19);
 // face, windswept curls, glass, enamel helmet
 path('M-31 -6 L27 -7 L29 6 L36 11 L29 15 Q29 35 13 35 L-8 32 Q-28 25 -31 -6Z','#ffbc78',K,3.6);
 path('M-32 -6 Q-25 21 -10 26 L24 31 L10 37 L-19 34 Q-40 16 -32 -6Z','#c45c45',null);
 path('M-37 4 Q-46 17 -54 14 Q-48 24 -35 22 Q-44 27 -47 26 Q-37 36 -22 27 Q-13 34 -4 17 L3 -9Z','#482432',K,3);
 path('M-44 2 C-49 -57 28 -61 37 -9 L29 -2 L-9 5 L-22 22 Q-42 22 -44 2Z',P,K,4.6);
 path('M-43 1 Q-35 -38 -3 -42 Q-31 -30 -28 -2 L-14 3 L-20 18 Q-43 21 -43 1Z','#d58e61',null);
 path('M-20 -37 Q-8 -45 1 -43 Q-15 -30 -15 -9 L-28 -5 Q-31 -24 -20 -37Z',R,K,1.8);
 path('M-40 -5 Q3 -16 27 -17 Q44 -18 50 -11 L36 -4 Q12 -6 -37 6Z',B,K,3.4);line([-36,-3,15,-13,36,-13],L,1.8);
 path('M-2 -3 L32 -6 Q36 9 28 14 Q12 20 2 12Z',K,K,3);
 path('M4 0 L29 -3 Q31 11 22 12 Q6 16 4 0Z','#76dce2',null);
 oval(21,5,4.4,6,K);orb(22,3,1.4,W);line([6,1,13,9],W,2.2);line([11,0,15,4],W,1.1);
 arc(-19,7,13,0,T,K,5);orb(-19,7,11,Y);orb(-19,7,7,R,K);orb(-20,5,2.8,P);
 line([-14,18,-5,32,8,35],K,4);line([20,22,26,21],K,2.2);line([6,18,4,21,10,18],R,1.4);
 path('M-29 25 Q-9 36 13 32 L17 43 Q-5 52 -33 39 L-37 31Z',R,K,3);
 line([-27,29,-10,36,7,36],'#ff9271',2.3);pop();
 // bent arm and driving glove
 let ex=16+lean*28,ey=-69+land*5+j;
 path('M'+(hx-22)+' '+(hy+44)+' Q'+(hx-11)+' '+(hy+33)+' '+ex+' '+(ey-12)+' L45 -91 L54 -78 Q'+ex+' '+(ey+28)+' '+(ex-13)+' '+(ey+6)+' L'+(hx-22)+' '+(hy+56),Y,K,3.7);
 line([ex-16,ey-9,ex-6,ey+4,ex+7,ey+1,42,-78],'#d96a22',4);
 line([ex+11,ey-9,41,-85],P,3);
 path('M41 -89 Q44 -99 57 -94 Q68 -89 61 -80 L49 -77Z','#562638',K,3);line([48,-91,56,-91],'#ffa443',2)
}
function bike(o){
 let brake=bump(1.7,.32),land=bump(7.5,.15)+bump(5.04,.15)+brake*.55;
 push(o.x,o.y,o.th);
 // low contact brushwork
 if(abs(o.lift)<.01){for(let x of [-73.5,73.5]){let p=pt(travel+x);push(x,0,p.th-o.th);oval(-6,34,32,3.2,K);pop()}}
 push(73.5,0,.112*brake);c.translate(-73.5,0);
 wheel(-73.5);wheel(73.5);
 path('M49 -69 L62 -69 L79 3 L69 6Z','#9aaac3',K,3);line([57,-57,72,-1],W,2);orb(74,0,6,Y,K);
 path('M34 -23 Q58 -62 103 -30 L107 -19 Q79 -43 39 -12Z',B,K,3.6);path('M46 -27 Q70 -48 96 -29 Q67 -40 46 -23Z',L,null);
 path('M-111 -18 Q-107 -48 -76 -54 L-29 -58 Q-1 -58 5 -33 L33 -32 L42 -70 L62 -67 L52 -18 Q45 1 32 2 L-31 0 Q-56 -41 -111 -18Z',B,K,4);
 path('M-106 -24 Q-75 -48 -31 -39 L-4 -28 L-15 -44 Q-77 -64 -106 -24Z',L,null);
 path('M-36 -23 L35 -17 L56 -47 L49 -11 L31 0 L-33 0Z',D,null);
 line([-20,-11,34,-9,45,-17],L,2);line([-76,1,-39,-9,-10,-8],K,9);line([-74,0,-36,-8],'#a0b6d2',3);
 path('M-98 5 L-32 -1 L-27 12 L-95 16Z','#8094ab',K,3);line([-88,8,-40,3],P,2);
 for(let i=0;i<3;i++)line([-68+i*8,-29,-65+i*8,-37],D,3);
 path('M28 -37 Q47 -61 35 -77 L60 -81 L60 -63 Q57 -44 39 -29Z',B,K,3.5);
 line([42,-70,43,-55,37,-43],L,2.3);
 path('M48 -81 L58 -86 L63 -107 L72 -111',null,K,4);
 oval(72,-110,10,6,'#a5eaf2',K,3,-.25);
 path('M52 -82 Q58 -98 81 -91 L85 -68 Q59 -60 52 -82Z',B,K,3);
 oval(82,-80,9,13,Y,K,3,-.21);oval(84,-81,5.5,9,W);line([59,-84,70,-88],L,2);
 path('M-112 -49 L-108 -87 L-63 -89 L-56 -49Z','#ba512a',K,3);
 path('M-118 -46 L-121 -85 L-62 -84 L-57 -44Z',B,K,4);path('M-122 -82 L-61 -83 L-64 -72 L-115 -70Z',L,K,2.6);
 poly([-105,-76,-76,-77,-74,-56,-103,-55],P,K,2);line([-104,-75,-89,-64,-77,-76],K,1.8);line([-119,-51,-60,-49],Y,3);
 box(-117,-44,8,10,R,K);rider(brake,land);
 path('M-37 -65 Q-28 -74 3 -66 Q21 -63 15 -47 L0 -23 L-17 -25 L-9 -46 Q-41 -41 -37 -65Z','#33324c',K,3.6);
 line([-27,-63,3,-58,7,-54],'#657595',3);
 path('M-17 -33 L2 -29 L2 -22 Q16 -21 16 -12 L-18 -14Z','#883726',K,3);line([-16,-17,13,-15],Y,2.1);
 pop();pop()
}

// Architecture. Four separate print plates and extensive spot inking.
let vis;
const palettes=[
 ['#fb623e','#ffc052','#ffe09a','#e88146','#a54335','#82383a','#ffcb71'],
 ['#26acb9','#8ae1d6','#fbe9b4','#5cb7b3','#366476','#283c58','#ffac49'],
 ['#ef3142','#ff7150','#ffc352','#ea6852','#963754','#582543','#fde8a5'],
 ['#28215d','#4554af','#70c1d6','#554c93','#38335f','#22213d','#ffe499']];
function cloud(x,y,s){
 push(x,y,0,s);path('M-164 4 L-73 0 Q-81 -14 -49 -9 Q-44 -30 -18 -21 C-5 -80 53 -51 53 -26 Q76 -32 85 -11 Q110 -15 114 -4 L181 2Z',P,null);
 poly([-113,8,66,8,-22,13],P,null);pop()
}
function farCity(l,h,y,p,layer){
 let x=l-40;
 while(x<h){let w=20+r()*105,v=y-r()**2*142-layer*70,a=p[3+layer];
 box(x,v,w,740,a);
 if(r()>.6){box(x+7,v-15,w-22,19,a);line([x+w*.43,v-10,x+w*.43,v-54],a,2)}
 if(r()>.81)poly([x,v,x+w*.5,v-75,x+w,v],a,null);
 if(layer===1){for(let j=0;j<w-15;j+=15){if(r()>.45)box(x+7+j,v+12,6,40,p[2]+'7a')}}
 x+=w-2
 }
}
function block(x,y,w,h,p,night){
 push(x,y);let side=w*.26,face=night?p[4]:[p[6],p[2],'#f4af6b','#ffdd95'][floor(r()*4)],shade=night?K:p[5];
 box(0,0,w,h,face,K,3);box(w-side,0,side,h,shade,K,3);box(0,0,w,18,shade);box(0,17,w-side,h-17,dot);
 let roof=r();
 if(roof<.36){
 poly([-8,2,12,-39,w*.72,-39,w+6,3],shade,K);
 for(let i=14;i<w*.7-8;i+=9)line([i,-37,i-8,-2],p[3],1.7);
 for(let i=15;i<w*.6;i+=44){box(i,-24,24,24,p[6],K);box(i+5,-20,13,16,K);poly([i-4,-23,i+11,-38,i+28,-23],shade,K)}
 }else if(roof<.65){
 let u=w*.5;
 path('M7 0 Q5 -42 '+u+' -70 Q'+(w-5)+' -42 '+(w-7)+' 0Z',shade,K);
 for(let i=.1;i<.7;i+=.12)path('M'+u+' -68 Q'+(w*i)+' -35 '+(w*i)+' -2',null,p[3],2);
 box(u-7,-88,14,23,face,K);orb(u,-89,8,shade,K);line([u,-94,u,-123],K,2.4);orb(u,-124,3,p[6],K)
 }else{
 for(let j=0;j<3;j++){let i=r()*(w-25),v=15+r()*32;box(i,-v,17,v,face,K);box(i-4,-v-5,24,7,shade,K)}
 line([w*.65,0,w*.65,-90],K,2);line([w*.65-29,-68,w*.65+16,-76],K,2);line([w*.65-21,-57,w*.65+15,-63],K,1.5)
 }
 box(-7,-3,w+14,11,face,K,3);line([-5,0,w+4,0],P,1.7);
 for(let j=28;j<h-30;j+=72){
 box(-3,j-8,w+7,5,shade,K,1.6);
 for(let i=11;i<w-side-19;i+=36){
 let lit=night&&r()>.39;
 let win=lit?p[6]:K;
 box(i-3,j+7,26,38,shade);box(i,j+1,20,39,win,K);
 if(!lit)box(i+4,j+5,12,30,night?p[5]:p[4]);
 line([i+10,j,i+10,j+39],lit?K:face,1.6);line([i,j+15,i+20,j+15],lit?K:face,2);box(i-4,j+39,29,5,face,K);
 if(r()>.47){box(i-7,j+27,35,16,null,K,1.5);for(let z=-5;z<28;z+=6)line([i+z,j+28,i+z,j+43],K,1.5);box(i-9,j+43,39,6,shade,K)}
 }
 for(let i=w-side+8;i<w-9;i+=19){box(i,j,10,37,K);if(r()>.62)box(i+2,j+3,4,19,p[6])}
 }
 for(let i=0;i<34;i++){let u=r()*(w-side-14),v=r()*h;line([u,v,u+4+r()*9,v-1],shade,1.15)}
 line([w-side-4,9,w-side-4,h],K,1.2);pop()
}
function sun(x,y,s,p,moon){
 orb(x,y,s,p[6]);arc(x,y,s+7,0,T,p[6],2);arc(x,y,s+17,0,T,p[6],1);
 if(moon){for(let j=0;j<14;j++){let a=r()*T,b=r()*s*.75;orb(x+sin(a)*b,y+cos(a)*b,r()*s*.15,'#eba36566')}}
 else for(let j=0;j<70;j++){let a=r()*T,b=s+25+r()*60;line([x+sin(a)*b,y+cos(a)*b,x+sin(a)*(b+60),y+cos(a)*(b+60)],P+'88',1.8)}
}
function bird(x,y,s,phase,k=K){
 push(x,y,.1*sin(phase),s);let h=sin(phase)*11;
 path('M-20 '+h+' Q-7 '+(h-5)+' 0 -1 Q10 '+(h-6)+' 18 '+(h-3)+' Q10 '+h+' 0 5 Q-11 '+h+' -20 '+h,k,null);pop()
}
function city(l,top,w,h,ground,id,sx,sy){
 let p=palettes[id],night=id===3;seed=432+id;box(l,top,w,h,grad(0,top,0,ground,...p.slice(0,3)));
 box(l,top,w,h*.36,dot);
 if(night)for(let j=0;j<145;j++){let a=l+r()*w,b=top+r()*h*.55;orb(a,b,1+r()*2,P);if(j%7===0){line([a-6,b,a+6,b],P,1);line([a,b-8,a,b+8],P,1.2)}}
 sun(sx,sy,id===1?101:154,p,night);
 for(let j=0;j<10;j++){let x=l+r()*w,y=top+r()*h*.45;cloud(x+15*sin(t*.4+j),y,.26+r()*.7)}
 for(let i=0;i<2;i++)farCity(l,l+w,ground-175+i*114,p,i);
 for(let x=l-90;x<l+w;){let a=105+floor(r()*115),y=ground-(id===1?85:55)-r()**1.5*(id===1?190:136);
 if(x+a>vis.l-100&&x<vis.r+100&&ground>vis.top){let tmp=seed;block(x,y,a,ground-y+30,p,night);seed=tmp}
 x+=a-1}
 for(let i=0;i<9;i++)bird(sx-200+i*51-28*t,sy-54+sin(i*4.2)*57+sin(t*3+i)*8,.45+i%3*.21,t*8+i*12,night?P:K);
 // trolley wires, insulators, pairs of suspended lanterns
 for(let x=l+40;x<l+w+380;x+=420){
 let y=ground-303+sin(x)*28,y2=ground-303+sin(x+420)*28;
 for(let j=0;j<2;j++)path('M'+x+' '+(y-j*9)+' q209 '+(95-j*15)+' 420 '+(y2-y),null,K,2.3);
 line([x,ground,x,y-40],K,7);line([x-27,y,x+27,y],K,4);line([x-17,y-14,x-17,y+2],K,4);
 let v=(y+y2)*.5+46;
 line([x+210,v,x+210,v+20],K,2.4);orb(x+210,v+25,8,Y,K);poly([x+190,v+22,x+210,v+11,x+230,v+22],K,K)
 }
}
function track(a,b,bridge=false){
 // Broad white keyline with navy contour, hatching along the fascias
 let v=[],m=[],n=[];for(let i=a;i<=b;i+=6){let pt=road[i],q=ax[i];if(!pt)continue;let {x,y}=pt,u=(x-q.x)/34,g=(y-q.y)/34;v.push(x,y);m.unshift(x+u*52,y+g*52);n.push(x+u*17,y+g*17)}
 poly(v.concat(m),K,K,4);line(n,'#bb5a41',19);line(n,dot,15);line(v,K,12);line(v,P,6);line(m,P,3);
 for(let j=0;j<v.length-2;j+=6){let x=v[j],y=v[j+1],dx=v[j+2]-x,dy=v[j+3]-y,z=hypot(dx,dy);dx/=z;dy/=z;line([x-10*dy,y+10*dx,x-25*dy+8*dx,y+25*dx+8*dy],K,2.8)}
}
function viaduct(x,y,w){
 for(let u=x;u<x+w;u+=225){
 push(u,y);path('M0 5H225V815H203V155 A91 90 0 0 0 21 155V815H0Z','#292943',K,5);
 arc(112,155,100,pi,T,'#df7752',9);arc(112,155,106,pi,T,P,2);for(let i=0;i<21;i++){let a=pi+i*pi/20;line([112+cos(a)*94,155+sin(a)*94,112+cos(a)*108,155+sin(a)*108],K,2)}
 box(0,151,29,13,'#ed9162',K);pop()
 }
}
function panel(l,top,w,h,fn){
 if(l>vis.r||l+w<vis.l||top>vis.b||top+h<vis.top)return;
 clip(l,top,w,h);fn();pop();box(l,top,w,h,null,K,10);box(l+7,top+7,w-14,h-14,null,P,2)
}
function clockTower(x,y){
 push(x,y);box(-81,0,162,1650,'#e47842',K,6);box(-79,0,80,1640,dot);box(49,0,31,1640,'#642f3d',K,4);
 for(let j=160;j<1460;j+=110){box(-86,j,172,11,P,K,4);for(let i=-65;i<40;i+=38){box(i,j+24,25,67,K);box(i+6,j+26,6,46,Y)}}
 poly([-95,0,-36,-82,-12,-217,0,-283,15,-207,38,-80,95,0],N,K,5);
 line([-74,-10,-20,-83,-3,-219],P,4);orb(0,-267,9,Y,K);box(-97,-5,194,16,P,K,4);
 orb(0,82,66,Y,K,6);orb(0,82,57,P,K,3);
 push(0,82);for(let j=0;j<12;j++){c.rotate(pi/6);box(-2,43,4,10,K)}
 line([0,0,32,-14],K,7);line([0,0,42*sin(t*1.6),-42*cos(t*1.6)],R,4);orb(0,0,6,K);pop();pop()
}

function book(){
 box(-7000,-9000,24000,16000,'#452135');for(let i=0;i<6;i++)box(-445+i*3,-2610+i*4,7310-i*6,3470-15*i,i===0?R:i%2?P:'#ad8567',K,9);
 box(-418,-2600,7265,3350,W);
 panel(-350,-2530,3470,1160,()=>{
 city(-350,-2530,3470,1160,-1570,2,2630,-2168);
 clockTower(1350,-2100);viaduct(2430,base,800);track(4330,4910+690)
 });
 panel(-350,-1300,1800,480,()=>{box(-350,-1300,1800,480,Y);box(-350,-1300,1800,480,dot);push(770,-890,-.12,6.6);wheel(0);path("M-39 -25 Q-1 -63 42 -27 L34 -15 Q0 -42 -39 -16Z",B,K,3);line([-50,-101,1,1],K,11);line([-50,-101,1,1],L,5);orb(0,0,6,Y,K);pop();for(let i=0;i<16;i++)line([-350,-1260+i*27,410-120*sin(i),-1260+i*27],K,5)});
 panel(-350,-755,1800,1420,()=>{city(-350,-755,1800,1420,50,0,715,-385);viaduct(-365,0,1950);box(-350,316,1800,360,N);track(0,2450)});
 panel(1520,-1300,1600,1965,()=>{
 city(1520,-1300,1600,1965,-7,1,1757,-903);
 clockTower(1605,-661);
 for(let x=2080;x<3150;x+=218)block(x,-1130+(x%13)*15,220,1920,palettes[1],false);
 box(2070,-1300,160,949,'#f8b451',K,4);box(2070,-1300,160,949,dot);
 for(let i=-1280;i<-350;i+=128){box(2080,i,149,14,K);for(let j=2137;j<2220;j+=43){box(j,i+30,31,76,K);box(j+7,i+35,13,38,'#4e6770');line([j,i+66,j+30,i+66],P,2)}}
 track(2520,4212);
 });
 panel(3300,-2530,1580,1160,()=>{city(3300,-2530,1580,1160,-1560,3,4200,-2140);viaduct(3300,base,1730);track(5780,7360)});
 panel(3300,-1300,3480,1965,()=>{city(3300,-1300,3480,1965,110,2,5600,-760);clockTower(4130,-814);clockTower(4420,-642);viaduct(3300,0,3500)});
 box(3050,-2600,310,3350,grad(3050,0,3360,0,'#00000000','#7e46331c','#33132766','#ffefd7cc','#00000000'));
 line([3210,-2600,3210,750],'#422e3355',6);
 if(vis.r>=4930)screenPrint();
}
// The horizontal rows of printing dots are lifted by a travelling wave.
// At the wave's leading edge the page is still a flat two-colour screen.
function screenPrint(){
 const end=6780+4300*step(9.3,10.6),start=4960;
 panel(start,-2530,end-start,1160,()=>{
 box(start,-2530,6400,1160,'#ffecbc');
 let lead=pos(travel).x,up=step(8.7,9.65);
 let xmin=max(start,floor(vis.l/20)*20-40),xmax=min(end,vis.r+60);
 let sx=5690+max(0,lead-5180)*.62+step(11,14)*860;
 sun(sx,-2154,149,[0,0,0,0,0,0,'#fa4026'],false);
 for(let x=xmin;x<xmax;x+=20){
 let wave=step(x-950,x-150,lead)*up,z=(hill(x)-base)*wave;
 for(let j=-38;j<36;j++){
 let a=x+(j&1)*10,y=base+12+j*20;
 let ht=j>=0?z:z*max(.1,1+j/39);
 let rad=j>=0?mix(5.1,10-3*sin(j*.26+x*.007),wave):max(.7,5.5+j*.13);
 if(y+ht>vis.b+40||y+ht<vis.top-40)continue;
 let col=j>=0?(j<3?K:j<7?'#13436a':j<14?'#067f93':K):'#e88642';
 if(j<0&&hypot(a-sx,y+ht+2154)<146)col='#ffb42c';
 if(j===0)rad=mix(6,12,wave);
 orb(a,y+ht,rad,col)
 }
 }
 let a=[],b=[];for(let x=xmin;x<=xmax;x+=4){
 let y=base+(hill(x)-base)*step(x-950,x-150,lead)*up;
 a.push(x,y);b.push(x,y+47)
 }
 line(a,K,4);line(b,K,1.8);
 for(let j=0;j<7;j++)bird(sx-200+j*55,-2220+sin(j*3.4+t)*42,.52+j*.11,t*7+j);
 })
}
function rip(index,x,y,ang,w,half){
 let dt=t-hits[index];if(dt<0)return;
 let open=step(0,.14,dt),fall=step(.02,.38,dt),a=half*open;seed=801+index;
 push(x,y,ang);
 for(let side of [-1,1]){
 push();c.scale(1,side);
 let edge=[-32,0,-12,a*.63];for(let i=0;i<13;i++)edge.push(-18+(w+42)*i/12,a*(.82+r()*.28));
 edge.push(w+28,a*.47,w+50,0);poly(edge,'#fff9e6',null);if(index===1){let f=clamp(dt*4);for(let j=0;j<4;j++){let v=a*(.6+j*.11);poly([-28+j*10,v,52,v-29*f,w+104*f,v+15,28,v+39],j%2?'#e98b52':P,K,1.8)}}
 let p=[-20,a*.74,w*.3,a+14,w+20,a*.77,w+74*fall,a*(1.07+fall*.21),w*.24,a*1.35];
 poly(p,'#1a112b48',null);push(-5,-10);poly(p,grad(0,a*.6,0,a*1.4,'#e5ad7f',W,'#d7c3a7'),K,2);
 poly([w*.3,a+14,w+20,a*.77,w+74*fall,a*(1.07+fall*.21)],P,K,1);
 for(let j=0;j<8;j++){let v=r()*w;line([v,a*.84,v+12,a*(1+r()*.5)],'#94493488',1.8)}
 pop();pop()
 }

 if(dt<.52&&index!==2){
 push();c.globalAlpha=1-step(.08,.38,dt);
 let p=[];for(let i=0;i<44;i++){let b=i*pi/22,v=(i%2?74:125+r()*158)*(.55+open*.55);p.push(cos(b)*v,sin(b)*v*.85)}
 poly(p,[Y,L,P,R][index],K,3);push(0,0,.1,.76);poly(p,W,null);pop();pop()
 }
 if(dt<1.32)for(let j=0;j<46;j++){
 let v=r()*T,u=110+r()*612,dx=(cos(v)*u+231)*dt,dy=sin(v)*u*dt+dt*dt*240;
 let z=(4+r()**2*31)*(1-step(.55,1.3,dt));push(dx,dy,v+dt*(r()-.5)*25);c.scale(1,.24+.76*abs(cos(v+dt*11)));
 poly([-z,-z*.43,-z*.32,-z*.62,z*.87,-z*.17,z*.41,z*.54],j%4?W:K,K,1);
 if(index===3){orb(0,0,z*.92,j%3?K:'#13a9ac');pop();continue}if(j%4)poly([-z,-z*.43,z*.87,-z*.17,z*.41,z*.54],'#deb487',null);
 pop()
 }
 pop()
}
function action(o){
 push(o.x,o.y,o.th);seed=19;
 for(let i=0;i<38;i++){let x=-55-r()*420-((t*(250+r()*240)+r()*180)%240),y=-315+r()*406,z=26+r()**2*241;
 poly([x,y,x-z,y-2-r()*4,x-z*.45,y+1],i%4?P+'cf':K+'77',null)}
 for(let i=0;i<21;i++){
 let u=(r()+t*1.9)%1,z=1-step(0,.9,u);
 let x=-71-u*(160+r()*230),y=32-u*(r()*77)+u*u*47;
 if(o.lift<3){oval(x,y,z*(2+r()*13),z*4.5,i%3?P:K,K,.68)}
 }
 for(let i=0;i<31;i++){
 let u=(r()+t*2.7)%1,z=bump(1.7,.3);
 if(z>.01){let x=-70-u*(30+r()*270),y=19-u*r()*96;oval(x,y,23*z*(1-u),16*z*(1-u),P,K,1.7)}
 }
 pop()
}
function paint(q){
 t=q;travel=distance(t);let o=pos(travel);
 let width=curve([[0,571],[.75,802],[1.75,1050],[2.43,1120],[3.32,1370],[4.12,1170],[4.98,1050],[5.55,770],[6.02,1320],[6.78,7690],[7.04,7690],[7.91,945],[8.49,661],[9.2,1060],[10.23,1430],[11.4,1090],[12.52,1050],[13.93,1600]]);
 let bookview=step(6,6.78)*(1-step(7.04,7.91)),ang=curve([[0,.09],[1,-.04],[1.86,0],[2.83,.24],[3.45,.04],[4.2,.03],[4.97,-.11],[5.75,0],[6.8,-.028],[7.99,.052],[8.68,0],[10,-.064],[12.4,.065],[14,0]]);
 let lead=width*.077,look=step(2.28,3.08)*(1-step(4.16,4.88));
 let cx=mix(o.x+lead*(1-look)-look*45,3210,bookview),cy=mix(o.y-width*(.09-.032*look)-34*look,-924,bookview);
 let kick=0;hits.forEach(v=>kick+=bump(v+.06,.095));cx+=kick*9*sin(87*t);cy+=kick*13*cos(65*t)-step(11.84,12.28)*54*(1-step(12.43,12.94));
 vis={l:cx-width*.61,r:cx+width*.61,top:cy-width*.44,b:cy+width*.44};scale=canvas.width/width;
 c.setTransform(1,0,0,1,0,0);c.fillStyle=P;c.fillRect(0,0,canvas.width,canvas.height);
 push(canvas.width/2,canvas.height/2,ang,scale);c.translate(-cx,-cy);book();
 rip(0,1450,-49,0,70,146);rip(1,2010,-1300,-pi/2,70,157);rip(2,3120,-1938,0,180,185);rip(3,4880,-1850,0,80,155);
 if(vis.r>2800&&vis.l<3300){
 // Scored strip lifting out of the flat bridge as the front wheel compresses it.
 let f=step(5.53,5.84),a=[];
 for(let i=0;i<=264;i+=4){
 let u=i/990,z=255*16*u*u*(1-u)**2;
 a.push(2860+i,base-z*f)
 }
 poly([...a,3070,base+8,2860,base+12],P,K,3);line(a,K,6);
 poly([3010,base-56*f,3124,base-156*f,3070,base+8],'#f4af64',K,2);
 poly([3010,base-56*f,3124,base-156*f,3070,base+8],dot,null);
}
if(bookview>.03){
 push();c.globalAlpha=bookview*.94;
 let points=[];for(let u=90;u<travel;u+=10){let a=pos(u);points.push(a.x,a.y-28)}
 line(points,K,36);line(points,R,27);line(points,'#ff9760',6);pop()
 }
 action(o);bike(o);airmail(o);pop();box(0,0,canvas.width,canvas.height,grain)
}

// A letter escapes too. Fold around the centre crease, then bank into the sun.
function airmail(o){
 if(t<11.77)return;
 let v=step(11.77,12.41),u=step(12.32,13.89),fold=step(12.15,12.61);
 let x=o.x-91*cos(o.th)+67*sin(o.th)+v*16+461*u;
 let y=mix(o.y-91*sin(o.th)-67*cos(o.th),min(-2154,o.y-263),v)-68*sin(pi*u)+7*sin(12*t)*v;
 let angle=mix(o.th,-.26,v)+sin(9*t)*.17*fold;
 push(x,y,angle,(.56+v*.63+.36*sin(u*pi))*step(11.77,11.93));
 if(u>.02){path('M-51 -6 Q-130 -9 -186 14',null,P,2.5);line([-72,5,-139,11],K,1.5)}
 let a=fold;
 poly([-38,-25,38+46*a,-25+25*a,38-70*a,25+8*a,-38+23*a,25-19*a],W,K,3);
 poly([-38,-25,2-17*a,5,38+46*a,-25+25*a],P,K,2.6);
 if(a>.01){poly([-15,5,38+46*a,-25+25*a,-30,5+a*34],'#b49d91',K,2);poly([-15,5,-38-a*16,6+12*a,38+46*a,-25+25*a],W,K,2.5)}
 line([-31,-20,4,-10],R,3);pop()
}
