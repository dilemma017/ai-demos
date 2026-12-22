import {add,ball,box,cyl,tube,rod,ext,circ,hexa,tf,lathe,roundPoly,faceTeeth,PI,TAU,YT,AZ,T2,YR} from './parts1.js';
const at=(a,r,y,turn=0)=>g=>tf(g,{r:[0,PI/2-a+turn,0],p:[r*Math.cos(a),y,r*Math.sin(a)]}); // local +z faces outward
const B={},put=(grp,m,...g)=>{(B[grp]??=[]).push(...g.flat().map(m))},D=PI/180,id=g=>g;
// island: disc, terrace, parapet, stairs
add('Town island','body','stone',[tube(50.2,8.75,YT-3,YT,120,.4)],{lift:2});
add('Terrace','body','grass',[tube(21.5,3.5,YT,T2,72,.8)],{lift:2});
put('stone',id,tube(22.6,21.2,YT,YT+3.2,72,.4));
for(let i=0;i<26;i++)put('stone',at(i/26*TAU,22.2,YT),box(3.6,1.5,1.6,[0,3.6,0],[0,0,0],.35));
for(let i=0;i<5;i++)put('stone',at(122*D,28-i*1.35,YT),box(6,1.4*(i+1),1.5,[0,.7*(i+1),0],[0,0,0],.15));
// rails + sleepers either side of the cable slot
put('rail',id,tube(48.7,47.7,YT+.8,YT+2.1,144,.2),tube(56.3,55.3,YT+.8,YT+2.1,144,.2));
for(let i=0;i<60;i++)for(const r of[47.6,56.4])put('sleeper',at(i/60*TAU,r,YT),box(1.7,1,4.4,[0,.5,0],[0,0,0],.2));
const win=(m,x,y,z,w=2.6,h=3.4)=>{
 put('cream',m,box(w+1.1,h+1.1,.7,[x,y,z],[0,0,0],.15),box(w+1.7,.7,1.3,[x,y-h/2-.6,z+.2],[0,0,0],.15),box(.45,h,.5,[x,y,z+.52],[0,0,0],0),box(w,.45,.5,[x,y,z+.52],[0,0,0],0));
 put('glow',m,box(w,h,.6,[x,y,z+.32],[0,0,0],.08))};
const swin=(m,x,y,z,w,h)=>win(g=>m(tf(g,{r:[0,Math.sign(x)*PI/2,0],p:[x,y,z]})),0,0,0,w,h);
const house=(a,r,W,Dp,Hh,rh,wall,dx)=>{
 const m=at(a*D,r,YT),w=W/2,d=Dp/2,L=Math.hypot(w,rh),n=[rh/L,w/L],ex=[w/L*1.5,-rh/L*1.5],t=1.3;
 put(wall,m,ext([[-w,0],[w,0],[w,Hh],[0,Hh+rh],[-w,Hh]],-d,d,[],.3));put('stone',m,box(W+.9,1.5,Dp+.9,[0,.75,0]));
 for(const s of[1,-1]){
  put('roof',m,ext([[0,Hh+rh-.15],[s*(w+ex[0]),Hh+ex[1]-.15],[s*(w+ex[0]+n[0]*t),Hh+ex[1]+n[1]*t-.15],[0,Hh+rh+t*1.3]],-d-1.2,d+1.2,[],.25));
  for(let k=1;k<5;k++){const f=k/5;put('roof',m,box(.6,.6,Dp+2.6,[s*((w+ex[0])*f+n[0]*t),Hh+rh+(ex[1]-rh)*f+n[1]*t-.1,0],[0,0,-s*Math.atan2(rh,w)],.1))}
 }
 put('stone',m,box(2.2,rh+2.4,2.2,[w*.5,Hh+rh*.5+1.4,-d*.45]));put('roof',m,box(2.8,.8,2.8,[w*.5,Hh+rh+2.7,-d*.45]));
 put('door',m,box(2.7,4.9,.8,[dx,2.6,d+.2]),box(4,1,1.2,[-dx*.8,1.4,d+.8]));put('brass',m,ball(.32,[dx+.8,2.7,d+.75],[1,1,1],8));
 put('cream',m,box(3.7,.8,1.7,[dx,5.5,d+.6]));put('stone',m,box(3.6,.7,1.6,[dx,.35,d+.9]));
 for(const x of[-1.2,0,1.2])put('flower',m,ball(.75,[-dx*.8+x,2.2,d+.9],[1,1,1],10));
 const two=Hh>11;win(m,-dx*.8,4.6,d);if(two)for(const x of[-W*.25,W*.25])win(m,x,9.7,d,2.3,2.8);win(m,0,Hh+rh*.3,d,1.7,2);
 for(const s of[-1,1])for(const y of two?[4.6,9.4]:[4.6])swin(m,s*w,y,0,2.4,2.8);win(g=>m(tf(g,{r:[0,PI,0]})),0,4.8,d);
};
house(12,33,12.5,10,9,5.5,'coral',2.9);house(96,33.5,11,9.5,12.6,5.2,'blue',2.4);house(238,33,12.5,10,12.4,6,'coral',2.9);
house(280,33.5,11.5,9.5,9,5.6,'mustard',2.6);house(326,33,11.5,10,12.8,5.6,'cream2',2.6);house(192,33.5,12,9.5,9,5.6,'blue',2.7);
// clock tower
{const m=at(145*D,32.5,YT);
 put('cream2',m,box(8,20,8,[0,10,0],[0,0,0],.4));put('stone',m,box(9.2,1.6,9.2,[0,.8,0]),box(9,1,9,[0,14.4,0]),box(9.2,1.1,9.2,[0,20.2,0]));
 put('roof',m,tf(lathe([[0,0],[6.7,0],[3.5,3.8],[1.4,7.8],[0,10.5]],4),{r:[0,PI/4,0],p:[0,20.7,0]}));put('brass',m,ball(.9,[0,31.4,0],[1,1.2,1],12));
 for(const q of[0,1,2,3]){const n=g=>m(tf(g,{r:[0,q*PI/2,0]}));
  put('cream',n,tf(cyl(2.7,0,.8,32,.15),{r:[PI/2,0,0],p:[0,17.3,3.9]}));put('ink',n,box(.4,1.9,.3,[0,18,4.8],[0,0,0],0),box(1.5,.4,.3,[.6,17.3,4.8],[0,0,0],0));win(n,0,9.8,4,2,3.6)}
 put('door',m,box(3.4,5.4,.9,[0,3,4.1]))}
// fountain square in front of the sails
{const m=at(55*D,34.5,YT);put('stone',m,tube(5.6,4.4,0,2.4,32),cyl(5,0,.8,32),cyl(1,.5,5,16),cyl(2.6,4.2,5,24,.2),ball(.9,[0,5.6,0],[1,1,1],12));put('water',m,tube(4.5,.9,.7,1.7,32,.1))}
const tree=(a,r,s,pine)=>{const m=g=>at(a*D,r,YT,a)(tf(g,{s}));put('door',m,rod([0,0,0],[0,6,0],1.05,.7,10));
 if(pine)put('leafB',m,...[[3,4.6],[6,3.7],[9,2.6]].map(([q,w])=>lathe([[0,q],[w,q],[w*.96,q+.7],[.5,q+4.4],[0,q+4.5]],14)));
 else put('leafA',m,ball(4,[0,8,0],[1,.95,1],14),ball(2.8,[2.4,6.6,1],[1,.9,1],12),ball(2.7,[-2.3,7,-1],[1,.9,1],12),ball(2.4,[.4,11,.6],[1,.9,1],12))};
for(const t of[[35,29,.75,1],[74,29.5,.8,1],[32,39,.62],[78,40.3,.55],[120,38,1.05,0],[168,31,1,1],[169,39.5,.62],[215,31,1.1],[215,40,.6,1],[259,30,1,1],[302,31,1.05],[303,40,.58,1],[350,30,.75,1]])tree(...t);
for(const a of[24,46,86,107,133,157,180,204,226,249,269,291,314,338]){const m=at(a*D,43.2,YT);put('rail',m,rod([0,0,0],[0,7,0],.5,.42,10),cyl(.9,0,.8,12,.15),cyl(1.15,8.7,9.2,12,.15));put('glow',m,cyl(.85,6.9,8.8,12,.15))}
for(const a of[42,68]){const m=at(a*D,39.5,YT);put('door',m,box(5,.6,1.7,[0,1.8,0]),box(5,1.6,.5,[0,3,-.9]),box(.6,1.6,1.5,[-1.9,.8,0]),box(.6,1.6,1.5,[1.9,.8,0]))}
// windmill
const tw=(a,r=0)=>g=>tf(g,{r:[0,AZ+a*D,0],p:[0,T2,0]});
add('Windmill tower','body','cream',[lathe([[8,-.2],[13.4,-.2],[13.4,1.6],[12.6,2.2],[11.2,21.4],[8,21.4],[8,-.2]],48)].map(g=>tf(g,{p:[0,T2,0]})),{lift:2});
add('Windmill gallery','body','sleeper',[tube(14.6,3.5,T2+21.3,T2+23.6,48,.5)],{lift:2});
for(const[a,y]of[[0,14],[90,9],[180,14],[-90,9],[45,16],[-45,16]])win(tw(a),0,y,12.45-y*.073,2.8,4);
put('door',tw(-45),box(4,6.6,1.6,[0,3.4,12.2]));put('stone',tw(-45),box(5.4,.9,2,[0,7,12.4]));
const cap=g=>tf(g,{r:[0,AZ,0],p:[0,YR,0]}),yb=T2+23.5-YR,wall=[[-9.4,yb],[9.4,yb],[10.4,6.8],[0,16.6],[-10.4,6.8]];
add('Windmill cap frame','body','sleeper',[cap(ext(wall,10.3,12.4,[circ(2.45,24)],.3)),cap(ext(wall,-12,-9.9,[circ(2.45,24)],.3))],{lift:2});
add('Windmill cap roof','body','roof',[1,-1].map(k=>cap(ext([[0,16.4],[13.4*k,3.8],[14.4*k,5],[0,18.6]],-14,13.6,[],.4))),{lift:2});
add('Sail crown gear 16T','rotor','gearA',[ext(circ(9.7,48),6.15,9.6,[hexa(2.3)]),tf(faceTeeth(1,10,16,7.7,9.5,PI/2,.5,.62),{r:[PI/2,0,0]})]);
add('Sail axle','rotor','shaft',[ext(hexa(2.2),-13.4,18.6)]);
{const sail=[],frame=[ext(circ(3.6,32),14.4,18,[hexa(2.3)],.5),ball(2.4,[0,0,18.4],[1,1,.7],16)];
 for(let i=0;i<4;i++){const q=g=>tf(g,{r:[0,0,i*PI/2+.35]});frame.push(q(box(1.5,20,1.3,[0,11.4,16.2])),q(box(.7,15.6,.9,[4.7,13.4,16.2],[0,0,0],.12)));
  for(let k=0;k<6;k++)frame.push(q(box(5.6,.7,.9,[2.1,6.2+k*2.9,16.2],[0,0,0],.12)));sail.push(q(box(4,14.6,.6,[2.5,13.4,15.7],[0,0,0],.1)))}
 add('Sail lattice','rotor','door',frame);add('Sail cloth','rotor','sail',sail)}
// tram: pegged to the ring gear through the cable slot
{const m=at(0,52,YT),q=(n,gr,...g)=>add('Tram '+n,'ring',gr,g.flat().map(m),{tram:1});
 q('peg','shaft',box(5,7.4,2.4,[0,-1.7,0],[0,0,0],.3));
 q('body','tram',box(20,1.6,8.6,[0,3.6,0]),box(19,4,8.2,[0,6.2,0],[0,0,0],.5),box(1.4,1.4,6,[10.4,3.6,0]),box(1.4,1.4,6,[-10.4,3.6,0]));
 const pil=[];for(const x of[-9,-4.6,0,4.6,9])for(const z of[-3.7,3.7])pil.push(box(.9,4.4,.9,[x,10.2,z],[0,0,0],.1));
 q('cabin','cream',...pil,box(19.4,.8,8.4,[0,8.4,0]),box(19.4,.7,8.4,[0,12.4,0]));q('windows','glow',box(18,3.6,6.8,[0,10.3,0]));
 q('roof','tramroof',box(21,1.2,9.4,[0,13.2,0],[0,0,0],.5),box(14,1.2,5,[0,14.2,0],[0,0,0],.4),rod([-3,14.6,0],[1.5,18,0],.45,.45,8),rod([1.5,18,-2.6],[1.5,18,2.6],.45,.45,8));
 q('wheels','ink',...[-5.8,5.8].flatMap(x=>[-3.8,3.8].map(z=>tf(cyl(1.75,-.6,.6,20,.15),{r:[PI/2,0,0],p:[x,3.9,z]}))));
 q('lamps','glow',...[9.7,-9.7].flatMap(x=>[2.6,-2.6].map(z=>ball(.8,[x,6,z],[.6,1,1],10))))}
const names={stone:'Stonework',rail:'Tram rails and lamp posts',sleeper:'Sleepers',cream:'Trim and frames',glow:'Windows and lamps',coral:'Coral houses',blue:'Blue houses',mustard:'Mustard house',cream2:'Cream house and clock tower',roof:'Roofs',door:'Doors, trunks, benches',flower:'Flower boxes',leafA:'Round trees',leafB:'Pines',brass:'Brass details',water:'Fountain water',ink:'Clock hands'};
for(const k in B)add(names[k]??k,'body',k,B[k],{lift:2.6,town:1});
