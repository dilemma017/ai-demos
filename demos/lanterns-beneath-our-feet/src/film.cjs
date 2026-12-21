// Lanterns Beneath Our Feet — integer scanline painter, ABGR little endian
'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process');
const W=480,H=270,B=350,N=960,FF=process.env.FFMPEG_PATH || 'ffmpeg';
const {round:R,abs:A,cos:C,sin:S,PI:P,max:M,min:m,sqrt:Q,floor:F}=Math, tau=2*P;
let canvas=new Uint32Array(W*B),scene=canvas,frame=new Uint32Array(W*H),h=B,t=0,pan=0,shore=0,seed;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const clamp=v=>M(0,m(1,v)),mix=(a,b,q)=>a+(b-a)*q, ease=(a,b,x=t)=>{let q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const rgb=(r,g,b)=>0xff000000|r|g<<8|b<<16,cache={};
function ink(c){if(typeof c==='number')return c; if(cache[c])return cache[c];let n=parseInt(c,16);return cache[c]=rgb(n>>16,n>>8&255,n&255)}
function blend(a,b,q){a=ink(a);b=ink(b);return rgb(mix(a&255,b&255,q),mix(a>>8&255,b>>8&255,q),mix(a>>16&255,b>>16&255,q))}
function dot(x,y,c){x=R(x);y=R(y);if(x>=0&&y>=0&&x<W&&y<h)canvas[y*W+x]=ink(c)}
function box(x,y,w,l,c){let a=M(0,R(x)),b=m(W,R(x+w)),d=m(h,R(y+l));if(a>=b)return;c=ink(c);for(let j=M(0,R(y));j<d;j++)canvas.fill(c,j*W+a,j*W+b)}
function oval(x,y,r,s,c){x=R(x);y=R(y);r=R(r);s=R(s);c=ink(c);for(let j=-s;j<=s;j++){let i=R(r*Q(1-j*j/(s+.28)**2));box(x-i,y+j,2*i+1,1,c)}}
function line(x,y,a,b,c,k=1){let l=M(1,Math.ceil(M(A(x-a),A(y-b))));c=ink(c);for(let i=0;i<=l;i++){let u=mix(x,a,i/l),v=mix(y,b,i/l);if(k==1)dot(u,v,c);else box(R(u)-F(k/2),R(v)-F(k/2),k,k,c)}}
function stroke(c,v,k=1){for(let i=2;i<v.length;i+=2)line(v[i-2],v[i-1],v[i],v[i+1],c,k)}
function poly(c,v){let a=h,b=0;c=ink(c);for(let i=1;i<v.length;i+=2){a=m(a,v[i]);b=M(b,v[i])}
for(let y=M(0,Math.ceil(a));y<=m(h-1,b);y++){let p=[];for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){if((v[i+1]>y)!=(v[j+1]>y))p.push(v[i]+(v[j]-v[i])*(y-v[i+1])/(v[j+1]-v[i+1]))}p.sort((a,b)=>a-b);for(let i=0;i<p.length;i+=2)box(p[i],y,p[i+1]-p[i]+1,1,c)}}
function glow(x,y,r,c,p=.5,s=r){c=ink(c);x=R(x);y=R(y);for(let j=M(0,y-s|0);j<m(h,y+s+1);j++){let k=1-((j-y)/s)**2;for(let i=M(0,x-r|0);i<m(W,x+r+1);i++){let f=k-((i-x)/r)**2;if(f<=0)continue;let z=j*W+i,a=canvas[z];if(!a)continue;f=f*f*f*p;canvas[z]=rgb(m(255,(a&255)+(c&255)*f),m(255,(a>>8&255)+(c>>8&255)*f),m(255,(a>>16&255)+(c>>16&255)*f))}}}
const night='100e2b',wine='581d3a',red='d63832',fire='ff7338',gold='ffbe50',cream='fff4ae',white='fffeda',blue='1c3351',cyan='70e4d8';
function star(x,y,r,c=cream){line(x-r,y,x+r,y,c);line(x,y-r-1,x,y+r+1,c);dot(x,y,white)}
function sky(){
seed=133;let stops=[[0,'090b28'],[85,'181c50'],[165,'30538a'],[227,'418fa2'],[276,'bf758f'],[350,'ff996a']];
for(let i=1;i<stops.length;i++){let [a,c]=stops[i-1],[b,d]=stops[i];for(let j=a;j<b;j++)box(0,j,W,1,blend(c,d,(j-a)/(b-a)))}
for(let i=0;i<380;i++){let x=rnd()*530-pan*.15,y=rnd()*247,q=S(t*2+i*19);dot(x,y,blend('395794','fff8b6',.55+.45*q));if(i%31==1&&q>-.5)star(x,y,q>.73?2:1,cyan)}
let x=R(293-pan*.18+50*ease(3,6.6)+40*ease(11.9,14.4)),y=219-R(25*ease(3,6.8));
glow(x,y,90,'67dfcd',.63);oval(x,y,28,28,'9fede0');oval(x,y,26,26,'ffe9a7');oval(x,y-1,25,24,'fff9cd');
for(let i=0;i<27;i++){let u=rnd()*42-21,v=rnd()*40-20;if(u*u+v*v<395)oval(x+u,y+v,1+rnd()*3,1+rnd()*2,'ffeeb3')}
for(let i=0;i<34;i++){let x=(rnd()*740+t*(1+i%4))%740-97-pan*.28,y=66+rnd()*197,k=4+rnd()*11,c=blend('292b64','e09198',clamp((y-112)/200)*.72),d=blend(c,'f8ac99',.24);for(let j=0;j<5;j++){let u=x+j*k*.86,v=k*(.4+rnd()*.7);oval(u,y-v*.3,k,v*.64,d);oval(u,y-v*.3+2,k,v*.64,c)}box(x-k*2,y,k*8,2,c);box(x+k*2,y+4,k*6,1,d)}
for(let layer=0;layer<3;layer++){
let base=259+layer*26,c=['364478','273466','19284e'][layer];
for(let i=0;i<W;i++){let z=i+R(pan*(.36+.13*layer)),d=base+S(z*.027+layer*5)*22+S(z*.064)*6+S(z*.175)*2+S(z*1.35)*1.6-22*C(z*.012+layer);box(i,R(d),1,B,c);if(S(z*.73)>.1)box(i,R(d),1,2+S(z*.4)*2,blend(c,'8bb9b4',.16))}
for(let i=0;i<170;i++){let x=rnd()*590-pan*.57,y=base+rnd()*37;if(C(x*.05)<.5)box(x,y,rnd()*2+1,1,i%3?fire:gold)}
}
}
function lamp(x,y,k=3,r=0){x=R(x);y=R(y);let f=k>3;glow(x,y,k*4,'ff4910',.55+.15*C(t*4+x));oval(x,y,k,k+1,r?'c53939':'f15229');oval(x,y,k*.7,k,r?'ff7241':'ffab36');box(x,y-k,1,k*2+1,r?gold:cream);box(x-k*.6,y-k-1,k*1.2+1,1,wine);box(x-k*.6,y+k+1,k*1.2+1,1,wine);if(f){line(x,y+k+2,x+S(t*4+x)*2,y+k*2+2,gold);for(let n of [-1,1]){box(x-k*.83,y+n*R(k*.54),R(k*1.66)+1,1,fire);line(x+n*R(k*.41),y-k,x+n*R(k*.41),y+k,gold)}dot(x-2,y-2,white)}}
function string(x,y,x1,y1,bow,n,k){let u=x,v=y;for(let i=1;i<=n;i++){let f=i/n,a=mix(x,x1,f),b=mix(y,y1,f)+4*f*(1-f)*bow+S(t*2+i*.4);line(u,v,a,b,night);if(i<n){line(a,b,a,b+4,wine);lamp(a+S(t*3+i*.4),b+4+k,k,i%3)}u=a;v=b}}
function roof(x,y,w,k=1,far=false){
let edge=far?'424374':'40818a',dark=far?'24234b':night,body=far?'303362':'203853',trim=far?'aa5365':'dc6544';
let a=w/2,d=R(w*.145),b=R(k*4);
box(x-a+3,y-3,w-6,b+5,dark);box(x-a+5,y+b-1,w-10,2,trim);
for(let j=-a+6;j<a-5;j+=4)box(x+j,y+b,2,3,dark);
for(let j=-a;j<=a;j++){let q=A(j/a),v=R(y-d*(1-q)**2-d*.55*q**7),z=R(y+2-d*.55*q**7);box(x+j,v,1,z-v+1,body);if((j+a)%4===0)line(x+j*.94,v+1,x+j,z,edge);dot(x+j,v,edge);dot(x+j,z,dark);dot(x+j,z+1,trim);if(j%3==0)dot(x+j,z+2,gold)}
for(let s of [-1,1]){let u=x+s*a,v=y-d*.55;stroke(edge,[u-s*5,v+2,u,v-1,u+s*2,v-5,u+s*1,v-6]);if(!far){dot(u,v-3,cream);line(u-s*4,v+3,u-s*4,v+10,trim);lamp(u-s*4,v+11,2,1)}}
box(x-w*.15,y-d-1,w*.3,3,dark);box(x-w*.15,y-d-1,w*.3,1,edge)
}
function house(x,y,w,l,levels=1,far=false){
x=R(x);y=R(y);let wall=far?'372747':'48203b',dark=far?'211d42':night;
for(let a=0;a<levels;a++){let u=R(w*(1-a*.115)),b=R(u*.36),v=R(y-a*l);
box(x-b-2,v-l,b*2+5,l+1,dark);box(x-b,v-l,b*2,l,wall);
for(let j=-b+3;j<b-4;j+=8){let c=rnd()>.25?(rnd()>.5?gold:fire):'8e3947';box(x+j,v-l+5,6,l-9,c);box(x+j+1,v-l+7,4,l-12,blend(c,cream,.32));box(x+j+3,v-l+5,1,l,wall);box(x+j,v-9,6,1,wall)}
box(x-b-3,v-4,b*2+7,4,dark);box(x-b-4,v-6,b*2+9,1,far?wine:fire);for(let j=-b;j<b;j+=5)box(x+j,v-6,1,4,dark);
roof(x,v-l,u,far?.6:1,far);
if(a==levels-1&&levels>=2){let z=v-l-R(u*.14);line(x,z,x,z-13,dark);for(let q=0;q<4;q++)box(x-3+q,z-2-q*3,7-q*2,1,far?'705174':gold);dot(x,z-14,cream)}
}}
function pennant(x,y,w,l,c){for(let j=0;j<l;j++){let dx=R(3*S(t*3-j*.17+x)*j/l+j*.15);box(x+dx,y+j,w,1,c);box(x+dx+1,y+j,1,1,gold);if(j>4&&j<l-4)box(x+dx+F(w/2)-R(2*S(P*(j-4)/(l-8))),y+j,1+2*R(2*S(P*(j-4)/(l-8))),1,cream)}}
function festival(){
sky();seed=7211;
for(let i=0;i<28;i++){let x=i*27-15-R(pan*.68),l=R(1+rnd()*2);house(x,327+S(i)*7,32+R(rnd()*14),15,l,true)}
for(let [x,y,w,l,n] of [[22,338,95,24,4],[119,340,64,23,3],[186,337,72,22,2],[247,341,59,19,1],[336,335,73,21,2],[404,336,88,23,4],[478,340,79,22,2],[560,344,89,26,5],[650,339,94,23,3]])house(x-R(pan*.84),y,w,l,n);
let dx=R(pan);
for(let x of [-10,90,212,350,487,600]){let u=x-dx;box(u,285,3,60,night);pennant(u+4,292,9,24,x%3?red:'187486');string(u,285,u+(x==90?122:x==212?138:x==350?137:x==-10?100:113),285,15,9,3)}
for(let j=0;j<16;j++){let x=j*45-dx-20;box(x,320,45,24,wine);box(x+2,322,40,14,'ff8c43');for(let i=0;i<6;i++)box(x+3+i*7,322,5,12,cream);for(let i=0;i<6;i++){let c=j%3==0?'26717a':j%3==1?'ab3441':'953356';poly(i%2?c:blend(c,white,.21),[x+4+i*6,311,x+10+i*6,311,x+8+i*7,322,x+i*7,322]);oval(x+4+i*7,322,3,2,c)}box(x,335,44,3,'733048');box(x+1,324,2,15,night);lamp(x+5,327,2)}
for(let i=0;i<117;i++){let x=R((rnd()*730+t*(i%2?6:-5)+730)%730)-dx-42,y=R(343+S(i*6+t*7)*.8-rnd()*4),c=['203151','752843','176370','a64740','372040'][i%5];oval(x,y-8,2,3,night);box(x-1,y-8,2,2,'ec9c69');poly(c,[x-2,y-6,x+2,y-6,x+4,y,x-4,y]);box(x-2,y-4,5,1,i%3?'da7c55':gold);if(i%8==0){line(x+2,y-4,x+5,y-14,night);lamp(x+5,y-14,2)}}
box(0,343,W,7,night);box(0,343,W,1,'da6144');for(let j=-dx;j<W;j+=15){box(j,338,3,9,night);box(j,337,3,1,gold);box(j,346,10,1,'503453')}
box(0,340,W,1,night);
for(let y=191;y<350;y++)for(let x=0;x<W;x++){let i=y*W+x;canvas[i]=blend(canvas[i], '201642',.12*ease(196,250,y)+.19*ease(195,350,y))}
for(let x of [18,116,222,353,452,554])glow(x-dx,321,57,'ff7626',.21,29)
}

// The procession follows a travelling curve. Segment spacing is measured along the arc.
function dragon(){
let T=t-9.48;if(T< -3.4||T>4.36)return;
let X=274-T*(T<0?86:85)-M(0,T-.42)**2*79+14*S(-T*2.7)*ease(.76,.11,A(T))*(-1);
let Y=x=>144+39*S((x-274)*.023-T*1.72)+13*S((x-274)*.039-T*2.7)+18*ease(9.7,11.3);
let y=Y(X),k=.77+.23*ease(6,8.5)+.22*ease(9.7,11.6),seg=[],xx=X;
for(let i=0;i<24;i++){let f=i/23,s=k*(1-.79*f**2);if(i>0){for(let j=0;j<12;j++){let g=Y(xx+1)-Y(xx);xx+=s*2.33/Q(1+g*g)}}seg.push([R(xx),R(Y(xx)),s])}
for(let i=23;i>=1;i--){
let [u,v,s]=seg[i],[a,b]=seg[i-1];if(u<-80||a>W+50)continue;
let r=R(18*s),dy=R(5*S(t*7-i*.55));
glow(u,v,49*s,'ff4710',.63);
if(i==23){for(let j=-2;j<=2;j++)poly(j%2?fire:gold,[u,v,u+36,v+dy+9*j,u+15,v+9*j-4,u+30,v+dy+j*8-4])}
line(a,b,u,v,wine,R(s*24));line(a,b,u,v,red,R(s*20));
let spike=[u-r,v-r*.62,u-r*.5,v-r*1.5,u+r*.6,v-r*1.95+dy,u+r*.31,v-r*1.43,u+r*1.35,v-r*1.68+dy,u+r*.6,v-r*.52];
poly('c83225',spike);stroke(gold,spike,2);
oval(u,v,r,r+2,wine);oval(u,v,r-1,r+1,gold);oval(u,v,r-2,r,fire);oval(u,v-1,r-2,R(r*.74),red);oval(u,v+4*s,r-3,r*.58,'ffad29');oval(u,v+6*s,r*.64,r*.41,cream);
for(let z=-2;z<=2;z++)for(let j=0;j<2;j++){let g=u+z*r*.4+j*r*.18,w=v-r*.6+j*5*s;if(A(g-u)>r*.8)continue;stroke(j?'ffea74':'ff9c39',[g-3*s,w,g,w+3*s,g+3*s,w])}
stroke('983135',[u-r*.53,v-r*.77,u-r*.7,v-2,u-r*.66,v+r*.5,u-r*.41,v+r*.83],2);
if(i%2==1){let l=v+r,a=R(7*S(4*t-i)+6);line(u,l,u+a,l+r,fire);oval(u+a,l+r,3,3,gold);for(let n=-2;n<=2;n++)line(u+a+n,l+r,u+a*1.4+n*1.5,l+r+10*s+n%2,n%2?fire:red)}
if(i%4==0){oval(u,v,6*s,6*s,wine);oval(u,v,5*s,5*s,'008790');oval(u,v,3*s,3*s,cyan);dot(u,v,white)}
glow(u,v+7*s,24*s,'ff9220',.34);
}
if(X< -200||X>W+150)return;
let angle=.16*C(t*3)+.09*S(t*5),ca=C(angle),sa=S(angle);
function pt(u,v){return [R(X+k*(u*ca-v*sa)),R(y+k*(v*ca+u*sa))]}
function coords(a){let p=[];for(let i=0;i<a.length;i+=2)p.push(...pt(a[i],a[i+1]));return p}
function shape(c,...a){poly(c,coords(a))}
function path(c,d,...a){stroke(c,coords(a),d)}
function disk(u,v,r,s,c){oval(...pt(u,v),r*k,s*k,c)}
glow(X,y,99*k,'ff460c',.66);
// split antlers, tasselled ears and streaming mane
for(let j of [-1,1]){
let u=j==1?7:-18,d=j==1?0:-7;
for(let [c,w] of [[wine,8],['f1822b',6],[cream,2]]){
path(c,w,u,-22,u+10,-43+d,u+28,-45+d,u+41,-64+d,u+52,-66+d);
path(c,w-1,u+14,-44+d,u+20,-56+d,u+18,-63+d);
path(c,w-1,u+34,-55+d,u+46,-55+d,u+60,-60+d)
}}
for(let i=0;i<12;i++){
let a=i*P/11-P*.5,u=8+C(a)*25,v=S(a)*24,b=8*S(t*7+i),l=30+13*C(i*13+t*3);
shape(i%2?'f33b1e':'951f2b',u-14,v-4,u+l*.5,v-8+b,u+l+13,v+v*.47+b,u+l*.6,v+v*.52+b+6,u-15,v+13);
path(i%2?'ffc239':'ff6c22',3,u,v,u+l*.5,v-8+b,u+l+13,v+v*.47+b)
}
shape('037078',8,-19,23,-34,49,-36,36,-19,15,-9);path(cyan,2,9,-19,26,-32,45,-35,32,-21,16,-15);
disk(-1,-1,35,30,wine);disk(-2,-3,34,27,'e74525');disk(-4,-6,32,23,'ff8726');
shape(wine,-32,-9,-50,-8,-60,-2,-59,13,-46,17,-20,17,5,11,5,-12);
let jaw=R(4+4*S(t*5)+6*ease(9.1,9.54)-6*ease(9.54,10));
path(wine,12,-44,16+jaw,-23,18+jaw,-2,9);
path('ff772a',9,-44,16+jaw,-23,18+jaw,-2,9);
path(cream,3,-47,16+jaw,-24,18+jaw,-4,9);
shape(white,-45,15+jaw,-42,7+jaw,-39,15+jaw);shape(cream,-30,10,-23,10,-26,20);
shape('fe9825',-34,-13,-56,-11,-63,-4,-57,8,-36,12,-13,5,-6,-10);
path(cream,4,-58,6,-36,10,-18,6,-13,1);
disk(-53,-6,10,7,'108281');disk(-54,-8,8,4,cyan);disk(-57,-6,3,2,night);
for(let i=0;i<3;i++){let u=11+i*5;path('a42d26',4,u,-2,u-5,8,u+2,12,u+6,5);path(gold,2,u,-3,u-5,6,u+2,11,u+6,4)}
disk(-14,-10,17,16,wine);disk(-14,-11,15,14,'03868c');disk(-15,-10,13,13,cyan);disk(-16,-9,11,11,cream);disk(-19,-8,8,9,night);disk(-22,-12,3,3,white);disk(-16,-6,2,2,cyan);
path(wine,8,-31,-19,-22,-26,-9,-28,3,-23,17,-30);
path(gold,6,-31,-20,-22,-27,-9,-29,3,-24,17,-31);
path(white,2,-31,-21,-22,-28,-9,-30,3,-25,17,-32);
disk(-4,-34,7,7,wine);disk(-4,-34,5,5,'20d5b8');disk(-6,-36,2,2,white);
for(let j=0;j<5;j++){let v=30+S(t*6+j)*5;path(j%2?'029698':cyan,3,-41+j*4,20+jaw,-36+j*5,v+jaw,-18+j*6,v+10+jaw,6+j*5,v+4+jaw)}
for(let j of [-1,1]){let p=[];for(let i=0;i<=52;i++){let a=i/52*tau;p.push(...pt(-51+i*1.76-20*S(a),j*(3+17*S(a*.77)+23*i/52)+S(a*1.18+t*5)*i*.25))}stroke(wine,p,3);stroke(j==1?white:gold,p,2)}
glow(...pt(-23,2),47,'ff7625',.19)
}
function burst(x,y,start,rad,count){
let q=t-start;if(q<0||q>1.8)return;seed=R(start*100);
for(let i=0;i<count;i++){let a=rnd()*tau,r=rad*(.44+rnd()*.64),f=.95+rnd()*.85;if(q>f)continue;
let b=r*(1-(1-q/f)**3),u=x+C(a)*b,v=y+S(a)*b*.85+30*q*q;
line(u,v,u-C(a)*7*(1-q/f),v-S(a)*7*(1-q/f)-q*2,i%3?fire:cyan);
if(i%8==0&&q<.75)star(u,v,1,cream);else dot(u,v,white)}
}
function branches(x,y,sign,size=1){
seed=409;
for(let j=0;j<7;j++){
let u=x,v=y+j*5;for(let i=1;i<=8;i++){let a=u+sign*(7+rnd()*17)*size,b=v+size*(rnd()*14-8+j*.8);
line(u,v,a,b,night,M(1,8-i));u=a;v=b;
for(let n=0;n<11;n++){let l=u+(rnd()-.5)*31,g=v+(rnd()-.5)*19+S(t*2+i*.5)*2;oval(l,g,2+rnd()*4,2+rnd()*3,['231936','561f46','983456','d64f62'][n%4]);if(n%3==0){box(l,g,2,2,'ff8982');dot(l+2,g+2,gold)}}
}}
}
function decor(){
let shift=R(pan*1.41),rise=ease(4.4,6.6),ret=ease(11.25,14.3);
if(t<5.3){
let j=shore-166;
string(-shift,j+1,174-shift,j-17,40,9,6);
branches(-7-shift,j-28,1,.9);
for(let [x,y,k] of [[20,77,11],[62,50,8],[110,27,6]]){line(x-shift,j,x-shift,j+y,wine,2);lamp(x-shift,j+y,k,1)}
branches(493-shift*.2,j-27,-1,.72);
string(480,j+47,455,j+25,4,2,5)
}
if(t>4.35){
let v=R((1-rise)*-322),x=R((1-rise)*134+ret*83);seed=839;
for(let i=0;i<55;i++){let a=rnd()*630-pan*.61,b=270-((rnd()*365+t*(4+i%6))%365)+v;
if(i%4===0)lamp(a,b,2);else{box(a,b,2,3,i%2?gold:fire);dot(a,b,cream);glow(a,b,6,'ff7622',.47)}}
if(v> -195){
let temp=new Uint32Array(W*B);canvas=temp;h=B;
for(let [u,b,w,l,n] of [[-13,359,97,26,4],[53,369,75,27,3],[120,371,61,24,2],[382,369,78,25,3],[465,365,114,29,5]])house(u+(u>230?x:-x),b,w,l,n);
for(let i=0;i<196;i++)for(let j=0;j<W;j++){let c=temp[(B-i-1)*W+j],b=i+v;if(c&&b>=0)frame[b*W+j]=c}
canvas=frame;h=H;
string(-x,v+66,140-x,v-6,32,9,4);string(327+x,v-12,480+x,v+96,35,9,4);
pennant(24-x,v+39,14,62,'bc2738');pennant(451+x,v+74,13,72,'11777b');
}}
}
function balcony(){
let q=ease(4.96,7.44),b=ease(11.55,14.57),y=R(362-78*q-42*b),p=R(b*89+36*ease(6,11));
if(y>332)return;
for(let j=-1;j<9;j++){let x=j*86+p-90;
let v=y+R(21*S(x*.01));box(x,v,10,89,night);box(x+1,v,2,85,wine);box(x-3,v-3,16,5,night);box(x-3,v-4,16,1,fire);
oval(x+5,v-10,6,6,wine);oval(x+5,v-11,4,4,gold);glow(x+5,v-11,19,'ff8521',.58);
let z=y+R(21*S((x+86)*.01));line(x+6,v+11,x+90,z+11,night,8);line(x+6,v+7,x+90,z+7,'b94b3b',2);
for(let k=1;k<7;k++)box(x+6+k*12,mix(v,z,k/7)+15,4,46,night)}
branches(-21,y-20,1,.69);branches(495,y-10,-1,.92);
if(b>.07){
let l=R(390-178*b);
for(let i=0;i<5;i++){let x=R(338+i*30+6*S(i*5+t*2)),v=l+R(38*S(i*9+t*.66));let k=[6,10,7,13,9][i];line(x,v+k,x+6,310,wine);lamp(x,v,k,i%2);box(x-k,v-2,k*2+1,1,'e35529')}
}
}
function flecks(){
seed=400;
for(let i=0;i<94;i++){
let y=(rnd()*380+t*(i%2?14:7))%380-48,x=(rnd()*840+t*(12+i%14)-pan*1.1+20*S(t*1.4+i)+840)%840-128;
if(i%3==0){let l=R(2*S(t*5+i));line(x-l,y,x+l,y+2,'d95671',2);line(x-l,y,x+l,y+1,'ffaf97')}else{dot(x,y,cream);glow(x,y,5,gold,.4+.4*S(t*4+i))}
}
}
function pier(x,y){
seed=454;
poly(night,[x-221,y-11,x+7,y-11,x+57,y,x+56,y+20,x+18,y+28,x-220,y+30]);
for(let j=0;j<2;j++)for(let i=0;i<8;i++){let u=x+54-i*35-j*14,v=y+2+11*j;box(u-32,v,32,9,'263452');box(u-32,v,32,2,'576085');box(u-9,v+2,9,5,'3c435f');box(u-25,v+7,17,1,'191b39');box(u-5,v,4,1,'e17052')}
poly('565473',[x-218,y-15,x+19,y-15,x+58,y,x-220,y]);line(x-210,y,x+57,y,'f69e62');line(x+19,y-15,x+58,y,'f3aa70');
for(let i=0;i<100;i++){let u=x+22-rnd()*233,v=y-rnd()*13;box(u,v,rnd()*7+1,1,i%3?'373955':'a77c82')}
for(let i=0;i<5;i++)line(x-i*46,y-14,x+34-i*46,y-1,'292943',2);
for(let i=0;i<24;i++){let u=x-168+rnd()*202,v=y-14+rnd()*13;box(u,v,3,1,i%2?'eb5267':'ffab94')}
}
function cat(x,y,look=0){
x=R(x);y=R(y);let jump=ease(.23,.71)-ease(.71,1.66),lean=ease(.7,2.18)-.45*ease(13,15),breath=S(t*3)*1.3;
let X=x+R(lean*10+jump*7),Y=y-44+R(lean*8-jump*7+breath);
const fur='ffe7b0',mid='e8a770',shade='ae5960',black='212039',grey='3b3951',ging='d56132',l='1a112b';
pier(x,y);
for(let k=0;k<2;k++)for(let i=0;i<105;i++){
let q=i/105,u=x-54-80*q+19*S(q*6+t*2)*q,v=y-15+12*S(q*6)-q*q*37+9*S(q*8-t*3)*q;
oval(u,v,7-k,7-k,k?(i<40?ging:i<74?black:fur):l);
if(k)dot(u,v-5,i<75?shade:cream)}
oval(x-48,y-25,42,27,l);oval(x-48,y-25,40,25,mid);oval(x-47,y-29,39,22,fur);
oval(x-59,y-32,26,19,ging);oval(x-66,y-32,16,15,black);oval(x-62,y-37,14,9,grey);
oval(x-24,y-25,29,25,shade);oval(x-20,y-25,27,24,mid);oval(x-14,y-28,23,21,fur);
oval(x-56,y-10,23,10,shade);oval(x-56,y-11,21,9,mid);oval(x-42,y-5,14,5,fur);line(x-38,y-4,x-37,y-1,shade);
oval(x+7,y-6,17,7,l);oval(x+7,y-7,16,6,fur);for(let i=0;i<2;i++)line(x+14+i*4,y-5,x+15+i*4,y-2,mid);
let a=X+45+R(10*jump-lean*8+9*(1-ease(0,.66))),b=Y+2-R(jump*19)+R(lean*22);
line(X-3,Y+17,a,b,l,14);line(X-3,Y+17,a,b,mid,12);line(X-3,Y+14,a,b-2,fur,8);oval(a,b,10,8,l);oval(a,b,9,7,fur);for(let i=0;i<2;i++)line(a+4+i*3,b+1,a+3+i*3,b+4,mid);
for(let j=0;j<2;j++)for(let i=0;i<76-j*17;i++){let u=X-12-i,v=Y+18+j*7+R((4*S(i*.11+t*5)-.24*i)*i/70-jump*i*.3);box(u,v,1,7-j,wine);box(u,v+1,1,4-j,i%21<3?gold:red)}
oval(X-9,Y+20,26,8,wine);oval(X-9,Y+18,26,7,red);line(X-29,Y+21,X+11,Y+20,fire,2);oval(X+12,Y+23,4,4,gold);star(X+13,Y+21,1);
let blink=M(ease(1.82,1.9)-ease(1.93,2.05),ease(14.86,14.98)-ease(15.05,15.2)),e=R(3*S(t*3)+jump*4);
function face(c,p){poly(c,p.map((v,i)=>v+(i%2?Y:X)))}
face(l,[-29,-1,-30,-34-e,-8,-21,9,-21,25,-36+e,27,1]);
face(black,[-27,-2,-28,-31-e,-6,-17,9,-17,23,-32+e,25,0]);
face('dc7f74',[-24,-11,-26,-26-e,-13,-16]);face('ffaf7c',[13,-16,22,-27+e,22,-10]);
oval(X,Y,30,23,l);oval(X,Y,28,21,fur);oval(X-6,Y-3,23,19,black);oval(X-9,Y-7,18,13,grey);
face(ging,[-6,-20,8,-20,19,-15,24,-7,15,7,5,10,2,-3]);face(fur,[10,-14,17,0,29,4,23,16,8,19,1,11,5,0]);
oval(X+18,Y+8,12,8,fur);oval(X-21,Y+8,6,4,mid);
for(let i=0;i<3;i++)line(X-28,Y+3+i*4,X-23,Y+2+i*4,black,2);
let g=R(look*10);
function eye(u,v){let r=R(6*(1-blink));if(r==0){line(u-4,v,u+4,v,l,2);return}
oval(u,v,5,r+1,l);oval(u+1,v,4,r,'70b5a2');oval(u+1,v+1,3,M(1,r-2),'a6f6bc');oval(u+2-R(look*2),v,2,M(1,r-1),night);box(u-1,v-r+1,2,2,white)}
if(g>1)eye(X+23-R(g*.77),Y-1);
eye(X+8-R(g*1.6),Y);
let n=X+25-R(g*2.15);
line(n-2,Y+5,n+2,Y+5,l,2);line(n,Y+6,n,Y+8,l);stroke(l,[n-4,Y+9,n-2,Y+10,n,Y+8,n+2,Y+10,n+4,Y+9]);
for(let i=0;i<3;i++){line(n-10,Y+9+i*2,n-28,Y+7+i*5,'ffe6b7');line(n+5,Y+9+i*2,n+20,Y+5+i*5,cream)}
line(X-25,Y-30-e,X-14,Y-21,'ffb660');line(X+23,Y-30+e,X+25,Y-13,gold);
}
function pearl(x,y,k=1,dir=1){
x=R(x);y=R(y);let r=R(16*k),l=R(18*k),f=S(t*6);
glow(x,y,64*k,'ff620d',.88+.09*f);glow(x,y,34*k,'ffb022',.95);
for(let i=0;i<3;i++)line(x+i-1,y+dir*l,x+i-1+R(4*S(t*5)),y+dir*(l+10*k),i==1?gold:red);
for(let i=-1;i<=1;i++)line(x+i*5*k,y-dir*l,x+R(f*3),y-dir*(l+9*k),gold);
oval(x,y,r+1,l,red);oval(x,y,r,l-1,gold);oval(x,y,r-2,l-2,'ffed7d');oval(x,y,r*.58,l-2,white);
for(let j=-l+3;j<l-2;j++){let v=Q(1-(j/l)**2);for(let i of [-.78,-.44,.44,.78])dot(x+i*v*r,y+j,i<-.6?fire:'ffb24c')}
for(let i of [-1,1]){box(x-R(r*.54),y+i*(l-1)-1,2*R(r*.54)+1,3,wine);box(x-R(r*.48),y+i*(l-1),2*R(r*.48)+1,1,fire)}
for(let i=0;i<5;i++)oval(x+S(tau*i/5)*k*4,y+C(tau*i/5)*k*4,2*k,2*k,red);oval(x,y,k,k,white);
glow(x,y,22*k,'ffd348',.19);star(x+r-2,y-l*.47,2,white)
}
function reflection(){
let power=1-ease(3.35,6.45),rise=ease(4.05,6.8);
for(let y=0;y<H;y++){let d=y-shore;if(d<0){frame.set(scene.subarray((B+d)*W,(B+d+1)*W),y*W);continue}
let f=clamp(d/58)*power, wave=(3.5*S(d*.34-t*4)+2.5*C(d*.69-t*3)+2*S(d*.114+t*3)+S(d*2+t*6))*f;
for(let x=0;x<W;x++){let q=S(x*.053+d*.68+t*4),u=m(W-1,M(0,x+R(wave+q*2*f))),v=m(B-1,M(0,B-1-d+R(f*2.1*q+f*1.3*S(d*1.3+x*.027-t*4)))),c=scene[v*W+u];frame[y*W+x]=blend(c,'092442',power*(.18+.34*f+.06*q))}}
canvas=frame;h=H;seed=784;
if(power>.01){for(let i=0;i<460;i++){let x=rnd()*W,y=rnd()*219,v=.5+.5*S(t*3+i*78);if(v>.4&&power>.08)box(x+8*S(t*1.6+i),y+shore,rnd()*v*17*power,1,blend('173559',i%3?'529ead':gold,v*.74))}line(0,shore,W,shore,'ffbc73')}
}
function compose(time){
t=time;canvas=scene;h=B;
let enter=ease(2.4,7.15),back=ease(11.25,14.3);
pan=R(8*ease(0,2)+164*enter-202*back);
shore=R(165-58*ease(.85,2.85)-191*enter+69*back);
festival();reflection();decor();
let x=R(133-pan*1.74),y=shore+23;
let backup=canvas,base=shore+54;
if(x>-85){
let tmp=new Uint32Array(W*H);canvas=tmp;
cat(x,157,ease(13.71,14.55));canvas=backup;
for(let i=0;i<H;i++){let d=i-base,offset=R((1-ease(3.5,6))*S(t*4+i*.52)*4),j=157+31-A(d);if(j<0||j>=H)continue;if(back>0&&d<0)j=181-R(A(d)%19);
for(let k=0;k<W;k++){let a=tmp[j*W+m(W-1,M(0,k+offset*(d>=0)))];if(a)frame[i*W+k]=d>=0?blend(a,'042a52',.43*(1-ease(3.4,6.4))):a}}
}
let u=202+85*ease(.35,2.2)+10*ease(2.2,4)-pan,v=shore-28-28*ease(.33,1.1)+99*ease(1.05,2.23)+3*S(t*4),k=1-.19*ease(.7,2.2);
if(t<2.22){
 let mirror=shore+89-v;
 if(mirror<300){
 let tmp=new Uint32Array(W*H);tmp.fill(ink('010101'));canvas=tmp;pearl(u,mirror,k,-1);canvas=frame;
 for(let j=M(shore+45,0);j<H;j++){
 let off=R((2+ease(2.2,1.3)*5)*S(t*5+j*.35)+S(j)*2);
 for(let i=M(0,R(u)-62);i<m(W,R(u)+62);i++){let c=tmp[j*W+i+off];if((c&255)>3)frame[j*W+i]=blend(frame[j*W+i],c,.30+.12*C(j*3+t*4))}}
 }
 pearl(u,v,k)
}
if(t>=2.22&&t<4.9){let q=ease(2.22,4.9);if(q<.95)pearl(u,shore+43-4*A(S((t-2.22)*6))*(1-q),.8*(1-.87*q))}
dragon();
if(t>2.55){let q=ease(2.55,6.7),v=ease(8.76,9.45),w=ease(9.58,11.41),end=ease(11.57,14.58);
let a=mix(mix(u+64*q+12*S(t*2)*q,200,v),296,w),b=mix(mix(shore+44+173*q+10*S(t*2.7)*q,145,v),181,w);
a=mix(a,258,end)+S(t*4)*4*w;b=mix(b,90,end)+C(t*3)*5*w+83*(ease(9.49,10.16)-ease(10.16,11.76));
pearl(a,b,.78+.18*end,-1);
if(t>9.45){glow(a,b,85,'ffb126',.92*(1-ease(9.45,10.05)));burst(200,145,9.45,89,109);burst(350,152,11.15,61,72);burst(130,183,11.78,67,71)}
}
balcony();flecks();
if(t>2.19&&t<4.2){let z=t-2.19;seed=391;for(let i=0;i<3;i++){let l=z-i*.28;if(l<0)continue;for(let j=0;j<240;j++){if(S(j*.28)<l*1.35-.92)continue;dot(u+C(j*.026)*l*67,shore+44+S(j*.026)*l*15,i?cyan:cream)}}
for(let i=0;i<38;i++){let f=rnd(),b=rnd();let a=u+z*(i%2?1:-1)*(12+f*83),v=shore+42-z*(37+120*b)+211*z*z;if(v<shore+43){line(a,v,a+z*(i%2?2:-2),v+3,i%4?cyan:white,2);dot(a,v,white)}}}
}
function save(name){let r=spawnSync(FF,['-v','error','-f','rawvideo','-pix_fmt','rgba','-s','480x270','-i','-','-frames:v','1','-threads','1','-y',path.join(__dirname,name+'.png')],{input:Buffer.from(frame.buffer)});if(r.error)throw r.error;if(r.status!==0)throw Error(String(r.stderr))}
if(process.argv[2]==='test')for(let sec of process.argv.slice(3)){compose(+sec);save('test'+sec)}

function audio(){
 const score=require('./score.cjs'),wav=path.join(__dirname,'score.wav');
 const input=['-nostats','-hide_banner','-threads','1','-f','f32le','-ar','48000','-ac','2','-i','-'];
 function processAudio(filter,dst){let r=spawnSync(FF,[...input,'-af',filter,...dst],{input:score});if(r.error)throw r.error;if(r.status!==0)throw Error(String(r.stderr));return r.stderr.toString()}
 let txt=processAudio('ebur128=peak=true',['-f','null','-']).split('Summary:').pop();
 let gain=-30-parseFloat(txt.match(/I:\s*([-\.\d]+)/)[1]);
 let info=processAudio('volume='+gain+'dB,ebur128=peak=true',['-c:a','pcm_s24le','-y',wav]).split('Summary:').pop();
 console.log('gain',gain,info);return wav
}
async function render(){
 let wav=audio();
 const outfile=path.join(__dirname,'Lanterns-Beneath-Our-Feet.mp4');
 const child=spawn(FF,['-hide_banner','-loglevel','warning','-filter_threads','1','-threads','1','-f','rawvideo','-pix_fmt','rgba','-s','480x270','-framerate','60','-i','-','-i',wav,'-vf','scale=1920:1080:flags=neighbor+accurate_rnd:out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-color_range','tv','-c:v','libx264','-preset','veryfast','-threads:v','2','-crf','14','-g','120','-c:a','aac','-b:a','192k','-movflags','+faststart','-y',outfile],{stdio:['pipe','inherit','inherit']});
 let end=new Promise((res,rej)=>child.on('close',code=>code?rej(Error('ffmpeg '+code)):res()));
 for(let i=0;i<N;i++){compose(i/60);if(i%120==0)console.log(i+'/'+N);if(!child.stdin.write(Buffer.from(new Uint8Array(frame.buffer))))await new Promise(r=>child.stdin.once('drain',r))}
 child.stdin.end();await end;console.log('Done',outfile)
}
if(process.argv[2]==='render')render().catch(e=>{console.error(e);process.exitCode=1});
if(process.argv[2]==='audio')audio();
