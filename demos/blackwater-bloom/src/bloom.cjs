// Blackwater Bloom | original software light drawing, coordinates in half-UHD units
'use strict';
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events');
const file=n=>path.join(__dirname,n);
const ff='ffmpeg';
const {sin,cos,sqrt,pow,exp,abs,floor,ceil,min,max,PI,hypot}=Math,T=2*PI;
const sat=x=>max(0,min(1,x)),mix=(a,b,x)=>a+(b-a)*x,sm=x=>x*x*(3-2*x),ease=(a,b,x)=>sm(sat((x-a)/(b-a))),sq=x=>x*x;
let seed=61727;function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const N=3840,H=2160,L=N*H,B=N/8,D=H/8;
const buf=new Float32Array(3*L), glow=new Float32Array(B*D*3),wide=glow.slice(),aux=glow.slice(),rgb=Buffer.alloc(L*3);
const palette=[
 [0.09,1.42,1.8], [0.105,0.42,2.1], [1.82,0.67,0.18], [0.055,1.46,0.82],
 [0.77,0.43,1.8],[0.68,1.52,1.92],[2.25,1.46,0.67],[0.03,0.74,1.84]
];
let cr,cg,cb;function ink(i,p,j=0,q=0){const a=palette[i],b=palette[j];cr=a[0]*p+b[0]*q;cg=a[1]*p+b[1]*q;cb=a[2]*p+b[2]*q}
function add(k,a){buf[k]+=cr*a;buf[k+1]+=cg*a;buf[k+2]+=cb*a}
function pt(x,y,a){
 if(x<0||x>=N-1||y<0||y>=H-1)return;
 let X=x|0,Y=y|0,f=x-X,g=y-Y,k=(Y*N+X)*3;
 add(k,a*(1-f)*(1-g));add(k+3,a*f*(1-g));add(k+3*N,a*(1-f)*g);add(k+3*N+3,a*f*g)
}
function pearl(x,y,r,a){
 if(r<1){pt(x,y,r*a);return}
 let s=1/(r*r);
 for(let v=max(0,ceil(y-r));v<=min(H-1,y+r);v++){
 let h=1-sq(v-y)*s;
 for(let u=max(0,ceil(x-r));u<=min(N-1,x+r);u++){
 let m=h-sq(u-x)*s;if(m>0)add((v*N+u)*3,m*m*a)
 }}
}
let X,Y;
function line(x,y,a,w=1){
 let dx=x-X,dy=y-Y,n=sqrt(dx*dx+dy*dy),c=ceil(n),u=X,v=Y;X=x;Y=y;
 if((x<0&&u<0)||(x>N&&u>N)||(y<0&&v<0)||(y>H&&v>H)||!c)return;
 if(w<=1){let e=a*n/c*w;for(let i=0;i<c;i++)pt(u+dx*i/c,v+dy*i/c,e)}
 else {c=ceil(n/max(1,.56*w));let e=a*n/c/w;for(let i=0;i<c;i++)pearl(u+dx*i/c,v+dy*i/c,w,e)}
}
function blur(src,dst,r){
 for(let pass=0;pass<2;pass++){
 const a=pass?aux:src,b=pass?dst:aux,S=pass?3*B:3,M=pass?D:B,K=pass?B:D;
 for(let k=0;k<K;k++)for(let ch=0;ch<3;ch++){
 let j=(pass?k*3:k*B*3)+ch,sum=0;
 for(let i=-r;i<=r;i++)sum+=a[j+max(0,i)*S];
 for(let i=0;i<M;i++){b[j+i*S]=sum/(2*r+1);sum+=a[j+min(M-1,i+r+1)*S]-a[j+max(0,i-r)*S]}
 }
 }
}
const lut=Uint8Array.from({length:65536},(_,i)=>min(255,255*pow(1-exp(-i/5700),.72)));
function finish(){
 glow.fill(0);
 for(let j=0;j<H;j++)for(let i=0,k=j*N*3;i<N;i++,k+=3){
 let b=((j>>3)*B+(i>>3))*3;glow[b]+=buf[k]/64;glow[b+1]+=buf[k+1]/64;glow[b+2]+=buf[k+2]/64
 }
 blur(glow,glow,2);blur(glow,glow,2);blur(glow,wide,10);blur(wide,wide,15);
 for(let i=0;i<glow.length;i++)glow[i]=glow[i]*.54+wide[i]*.59;
 for(let j=0;j<H;j++){
 let y=max(0,j/8-.5),f=y-(y|0),row=(y|0)*B*3,nxt=min(row+B*3,(D-1)*B*3);
 let sky=1-sq((j-1040)/1360);
 for(let c=0;c<B*3;c++)aux[c]=mix(glow[row+c],glow[nxt+c],f);
 for(let i=0,k=j*N*3;i<N;i++,k+=3){
 let x=max(0,i/8-.5),p=(x|0)*3,q=min(p+3,3*B-3),g=x-(x|0),v=sky*(1-sq((i-1920)/2250));
 let l=(buf[k]+mix(aux[p],aux[q],g))*4096,m=(buf[k+1]+mix(aux[p+1],aux[q+1],g))*4096,n=(buf[k+2]+mix(aux[p+2],aux[q+2],g))*4096;
 rgb[k]=min(255,lut[min(65535,l|0)]+v+1);
 rgb[k+1]=min(255,lut[min(65535,m|0)]+4*v+1);
 rgb[k+2]=min(255,lut[min(65535,n|0)]+9*v+1)
 }}
}
const flock=[];
const rings=[// count, radii, hues, size
 [17,199,127,1,29],[26,262,172,7,28],[34,328,214,0,29],
 [41,397,252,3,27],[47,461,296,2,30],[54,532,337,6,26],
 [62,609,389,3,28],[65,693,436,0,22]
];
rings.forEach(([n,rx,ry,col,sz],k)=>{
 for(let j=0;j<n;j++){
 let a=T*(j+.34*k+.26*rng())/n, z=rng(), s=sz*(.64+.62*z),r=1+.049*(rng()-.5);
 let x=rx*sin(a)*r*(1-.18*cos(a)), y=-ry*cos(a)*r;
 flock.push({k,a,x,y,z,col,sz:s,ph:rng()*T,id:flock.length+1})
 }
});
flock.sort((a,b)=>a.z-b.z);
let water,t,cam,heroX,heroY,heroR;
function animal(x,y,r,col,ph,id,tilt,depth,amp){
 if(x<-2.9*r||x>N+2.9*r||y<-5*r||y>water+1.5*r)return;
 seed=3467+id*37437;
 const hero=!id,P=t*(hero?3.24:2.65+.43*sin(ph))+ph;
 const beat=.5+.5*sin(P-.75*sin(P)),force=sq(.5+.5*cos(P-.55));
 const roll=tilt+.104*sin(.94*t+ph),cs=cos(roll),sn=sin(roll);
 const dip=.23+.086*sin(t*.84+ph), spin=ph+t*.193+.19*sin(t*.86);
 const R=r*(.86+.145*beat), ht=r*(.745+.18*(1-beat)),gain=amp*(hero?1:.86)*(.8+.34*force);
 const accent=hero?2:(col==2||col==6?6:5);
 let pulse=((P/T+.95)%1+1)%1;
 function wave(u){let h=abs(u-pulse);return exp(-150*sq(min(h,1-h)))}
 function plot(m,u,v,a,w=1){let xx=x+cs*u-sn*v,yy=y+sn*u+cs*v;if(m)line(xx,yy,a,w);else{X=xx;Y=yy}}
 // Long marginal filaments, lagged contraction travels down each strand.
 let Xp,Yp;
 let M=hero?118:18;
 for(let i=0;i<M;i++){
 let a=i*T/M+spin,aa=cos(a),bb=sin(a),z=.52+.48*bb,fr=rng(),len=(.76+2.53*sq(fr))*(hero?1:.74);
 let phase=7*rng();shell(PI/2,a);let home=Xp,base=Yp,steps=hero?ceil(len*151):max(13,ceil(r*len/6));
 let color=i%11===0?accent:(i%4?col:hero?1:col);
 let da=.14+.25*rng(),off=.4*sin(a*3+ph);
 ink(color,gain*(.26+.64*z),5,gain*.035);
 for(let m=0;m<=steps;m++){
 let f=m/steps,h=len*f,drag=sin(h*2.9-t*2+phase);
 let v=base+r*(h*(1.015-.065*sin(P-1.6*h))+f*.052*drag);
 let u=home*(1-.82*ease(0,1.65,h))+r*(da*sin(h*4.2-t*2.15+phase)*min(1,h)*.47+.235*sin(h*2.6-t*1.72+ph)*min(1,h)+off*f+.053*sin(14*h+phase-3*t)*h*.29);
 let light=wave(.31+h*.19),w=.72+.58*sq(sin(9*h+phase-t*2));
 plot(m,u,v,(1-.9*f)*(.73+light*4.2)*w,hero?min(1.52,.8+.0008*r):.78);
 if(i%5===0&&m%6==1)pearl(X,Y,max(.86,r*.0035),(1+3*light)*(1-f))
 }
 }
 // Frilled oral arms. Corrugated, translucent helical folds.
 for(let i=0;i<(hero?7:4);i++){
 let a=i*2.4+spin,ln=1.04+.95*rng(),K=hero?22:5,J=ceil(28+r*ln*.283),hh=rng()*4;
 for(let j=0;j<K;j++){
 let b=j/(K-1)*2-1;
 ink(i%3==0?accent:col,gain*(hero?.193:.32),hero?4:col,gain*.042);
 for(let m=0;m<=J;m++){
 let f=m/J,h=ln*f,l=h*11.8+a-2.2*t,p=sin(h*34+hh-t*3),s=(1-.79*f);
 let u=r*(cos(a)*(.27+.108*sin(h*4.3-t+a))+.126*sin(l*.54)+.163*sin(h*2.6-t*1.72+ph)+b*s*(.124*cos(l)+.051*p+.028*sin(77*h+a-4*t)));
 let v=r*(-.27+h*(1+.08*sin(P-h*2))+.098*sin(a)+s*b*(.083*sin(l)+.036*cos(h*42-2.9*t)));
 plot(m,u,v,(.32+1.4*pow(abs(b),8))*(1+wave(.28+h*.28)*2)*s)
 }
 }
 }
 // Scalloped luminous bell, latitude washes, radial combs and nerves.
 function shell(theta,ang){
 let b=sin(theta),h=cos(theta),l=ang-spin;
 let b2=b*b,b4=b2*b2,frill=b4*b4,d=sin(16*l+.7*sin(4*l)+.65*sin(2*t));
 let rad=R*b*(1+.028*sin(5*l+.4*t)*b+.025*d*frill-.096*frill*b4*b2*(1-beat));
 let v=-ht*h+rad*dip*sin(ang)+r*frill*(.035*d+.015*sin(49*l+3*t)+.024*sin(7*l-2*t));
 Xp=rad*cos(ang);Yp=v
 }

 let bands=max(12,ceil(min(r*.57,532))),seg=max(48,ceil(min(r*.75,968)));
 for(let j=1;j<=bands;j++){
 let f=j/bands,theta=f*PI/2,b=sin(theta),radiance=wave(f*.335),p=(hero?.062:.087)*r/bands;
 let sub=ceil(seg*(.31+.69*b)),shine=pow(1-f,3)+.58*pow(f,6);
 for(let i=0;i<=sub;i++){
 let a=i*T/sub;
 shell(theta,a);
 let g=.48+.51*sq(sin(8*(a-spin)+.49*sin(f*8+a*5)+t*.51)),caustic=sq(sin(f*46+3*sin(a*5+f*10-t)+a*8+3*sin(13*a+t)));
 let light=g*(.19+.45*caustic+.88*shine+.48*radiance)*(.8+.27*sin(a));
 ink(col,p*gain*light,hero?7:col,p*gain*(.18+.28*caustic));
 plot(i,Xp,Yp,1)
 }
 }
 let ribs=hero?448:48,J=max(14,hero?172:ceil(r*.19));
 for(let i=0;i<ribs;i++){
 seed=72343+i*24933+id;
 let a=i*T/ribs+spin,major=i%(ribs/16)==0,lo=rng()*.49,s=rng(),sz=.4+rng(),b=rng()*6;
 let luminous=major?.81:(hero?.044+.29*s*s:.27);
 ink(major?accent:hero&&i%7===0?2:col,luminous*gain,5,luminous*gain*.32);
 for(let j=0;j<=J;j++){
 let f=mix(major?0:lo,1,j/J),theta=f*PI*.5;
 let ang=a+.043*sin(6.7*f+a*4+t*.78)+.023*sin(18*f+a*7-1.6*t)*f+(major?0:.007*sin(f*57+b+t));
 shell(theta,ang);
 let m=(.19+f*.79)*(1+wave(f*.335)*6.8)*(.52+.48*sq(sin(23*f+a*3-t*2)));
 plot(j,Xp,Yp,m,major&&hero?max(1,r*.0019):1);
 if(hero&&rng()<.023)pearl(X,Y,max(1.08,r*.0033*sz),m*4.8)
 }
 }
 seed=4371;
 let rim=hero?24:5;
 for(let j=0;j<rim;j++){
 let f=j/rim;
 ink(j%6==0?accent:col,gain*(j%6==0?.58:.19),5,gain*.14);
 for(let i=0;i<=seg;i++){
 let a=i*T/seg;
 shell(PI/2-.117*f,a);
 plot(i,Xp,Yp+r*.017*sin(a*67+f*5+t*2)*f,(.48+.38*sin(a)+.21*sq(cos(16*a)))*(1+wave(.33)*1.6));
 if(j==0&&hero&&i%3===0)pearl(X,Y,max(1.3,r*(.0024+.0017*sin(a*79))),.5+rng()*1.8)
 }
 }
}
function mirror(){
 let y0=water|0,A=1-ease(3.2,7,t);
 for(let y=y0;y<H;y++){
 let h=y-y0,ratio=h/(H-y0),dist=sqrt(h+4),str=.5+.5*ratio;
 let p=sin(h*.38+2*t)+sin(.123*h-4*t)+.47*sin(h*1.6-3*t);
 for(let x=0;x<N;x++){
 let m=(x-heroX)/max(500,heroR),ell=sqrt(m*m+sq(h/(heroR*.213+90)));
 let s=sin(ell*31-t*6)+.61*sin(ell*76-t*10)+.44*sin(ell*134-15*t);
 let ripple=p+sin(h*.184+x*.012+t*2)+.4*sin(h*.72-x*.03+3*t)+.64*s;
 let a=max(0,min(N-1,x+dist*.43*ripple))|0,b=max(0,min(y0-1,y0-h*.88+dist*1.85*ripple))|0;
 let i=(b*N+a)*3,j=(y*N+x)*3;
 let refl=(.66-.51*ratio)*(.72+.18*ripple);
 let glint=min(1,h/57)*(.025+.24*A)*max(0,s-.92)*max(0,ripple*.63+.32)*exp(-h/204-m*m*.51);
 buf[j]=max(0,buf[i]*refl)+glint*.51;buf[j+1]=max(0,buf[i+1]*refl)+glint;buf[j+2]=max(0,buf[i+2]*refl)+glint*1.43
 }
 }
 // Expanding capillary waves
 for(let j=0;j<20;j++){
 let age=(t*.41+j*.05)%1,rx=heroR*(.75+2*age),ry=rx*.128,alpha=sq(1-age)*(.94-.79*ease(2,6,t));
 ink(j%6==0?6:0,alpha);
 for(let i=0;i<1420;i++){
 let a=i*PI/1420;
 let x=heroX+rx*cos(a),y=water+ry*sin(a)+sin(9*a+3*t)*6;
 if(!i){X=x;Y=y}else line(x,y,min(1,3*sin(a))*(.21*sq(sin(a*17+t*2+j))+.41*pow(abs(sin(a*43-t+j*2)),8)))
 }
 }
}
function draw(frame){
 t=frame/60;buf.fill(0);
 let s=ease(2,10.8,t),e=ease(0,2.95,t);
 heroR=2*(537-172*e)*exp(-2.218*s)*(1-.041*sin(2*t));
 heroX=N*.5-156*sin(.88*t+.73)*(1-s);
 water=2*(671+295*ease(1.3,7.8,t));
 heroY=2*(720-319*e+88*s-25*sin(2.94*t)*(.95-.77*s));
 cam=heroR/78;
 for(let o of flock){
 let {x,y,z,a,k,col,sz,ph,id}=o;
 let start=2.77+1.14*z+.27*k+.66*cos(a)+.21*sin(ph),u=ease(start,start+3.76+.18*k,t);
 let v=ease(6.6,10.55,t),drift=sin(t*1.61+a*3+k*.68),d=1+.016*drift+.018*sin(.95*t+a*2);
 let dx=x*d+9*sin(2*t+ph)+((1-v)*(.43*x*cos(ph)+215*sin(ph+t*.63)));
 let dy=y*d+9*sin(2.56*t+ph)+10*drift+(1-v)*(136*sin(ph+t*.4)+48);
 let zoom=(1-.077*v)*cam/(1+(cam-1)*(.04+.17*z));
 let xx=heroX+2*zoom*dx,yy=mix(water+sz*zoom*3,heroY+zoom*2*dy,u);
 let rad=sz*zoom*2*(.97+.052*sin(t+ph));
 let flash=exp(-sq((t-9.83-k*.283)/.45));
 animal(xx,yy,rad,col,ph,id,.32*sin(a)+.18*sin(ph+t*.76),z,(.72+.57*z)*(1+1.38*flash))
 }
 animal(heroX,heroY,heroR,0,.2,0,-.091*cos(.88*t),1,1+.84*exp(-sq((t-9.48)/.55)));
 mirror();finish()
}
const frames=780;
async function main(){
 if(process.argv[2]==='render'){
 const enc=spawn(ff,['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','3840x2160','-r','60','-i','pipe:0','-i',file('tide.wav'),'-filter_threads','1','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-threads','2','-crf','15','-maxrate','75M','-bufsize','150M','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-c:a','aac','-b:a','224k','-movflags','+faststart',file('Blackwater-Bloom.mp4')],{stdio:['pipe','inherit','inherit']});
 const done=once(enc,'close');
 const workers=Array.from({length:3},()=>new Worker(__filename)),jobs=[];
 function assign(i){
 let w=workers[i%workers.length];jobs[i]=once(w,'message');w.postMessage(i)
 }
 workers.forEach((_,i)=>assign(i));
 for(let i=0;i<frames;i++){
 const [bytes]=await jobs[i];jobs[i]=null;
 if(i+workers.length<frames)assign(i+workers.length);
 if(!enc.stdin.write(bytes))await once(enc.stdin,'drain');if(!(i%30)){console.log(i,new Date().toISOString());fs.writeFileSync(file('progress.txt'),i+' / '+frames)}}
 enc.stdin.end();await Promise.all(workers.map(w=>w.terminate()));let [code]=await done;if(code)throw Error('encoder '+code);fs.writeFileSync(file('progress.txt'),'780 / 780')
 }else{
 for(let arg of process.argv.slice(2)){
 let f=+arg;let cpu=process.cpuUsage(); console.time(arg);draw(f);console.timeEnd(arg);console.log(process.cpuUsage(cpu));
 let res=spawnSync(ff,['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','3840x2160','-i','pipe:0','-threads','2','-vf','scale=1152:-2','-frames:v','1',file('study'+arg+'.png')],{input:rgb});
 if(res.status)throw Error(res.stderr.toString())
 }
 }
}
if(isMainThread)main().catch(e=>{console.error(e);process.exit(1)});
else parentPort.on('message',i=>{draw(i);let copy=new Uint8Array(rgb);parentPort.postMessage(copy,[copy.buffer])});
