/* ---------- sound: everything is synthesized ---------- */
const AU={on:false,muted:false};
function audioInit(){if(AU.ctx){AU.ctx.resume();return}const A=AU.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'}),sr=A.sampleRate,G=(v,to)=>{const g=A.createGain();g.gain.value=v;g.connect(to);return g},F=(type,f,q,to)=>{const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
 const an=A.createAnalyser();an.fftSize=2048;an.connect(A.destination);const lim=A.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=14;lim.knee.value=6;lim.attack.value=.003;lim.release.value=.18;lim.connect(an);const master=G(.62,lim);
 const ir=A.createBuffer(2,sr*2.4,sr);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,2.8)}const rev=A.createConvolver();rev.buffer=ir;rev.connect(G(.34,master));
 const nb=A.createBuffer(1,sr*5,sr),nd=nb.getChannelData(0);let l=0;for(let i=0;i<nd.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;nd[i]=l}for(let i=0;i<sr*.4;i++){const k=i/(sr*.4);nd[i]=nd[i]*k+nd[nd.length-Math.floor(sr*.4)+i]*(1-k)}
 const noise=(to,rate=1)=>{const s=A.createBufferSource();s.buffer=nb;s.loop=true;s.loopEnd=4.6;s.playbackRate.value=rate;s.connect(to);s.start(0,Math.random()*3);return s};
 const w1=G(0,master),w2=G(0,master),r1=G(0,master),r2=G(0,master);noise(F('lowpass',420,.4,w1));noise(F('bandpass',1500,.5,w2),1.3);noise(F('lowpass',150,.8,r1),.7);noise(F('bandpass',640,.7,r2),.9);const pan=(p,to)=>{const s=A.createStereoPanner();s.pan.value=clamp(p,-1,1);s.connect(to);return s};
 const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);g.gain.setValueAtTime(0,t+a+d+.01)};
 const tone=(f,t,v,d,o={})=>{const g=A.createGain();g.connect(o.to||master);if(o.rev){const q=G(o.rev,rev);g.connect(q)}env(g,t,o.a||.004,v,d);const s=A.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.slide)s.frequency.exponentialRampToValueAtTime(o.slide,t+d*.7);s.connect(g);s.start(t);s.stop(t+(o.a||.004)+d+.03)};
 const thud=(t,v,f,d,p=0)=>{const g=A.createGain();g.connect(pan(p,master));env(g,t,.003,v,d);const b=F('bandpass',f,.9,g),s=A.createBufferSource();s.buffer=nb;s.connect(b);s.start(t,Math.random()*4,d+.05)};
 const mus=G(1,master);const felt=(m,t,v,d=2.6)=>{const f=440*Math.pow(2,(m-69)/12);[[1,1],[2,.32],[3,.1],[4,.05]].forEach(([k,a])=>tone(f*k*(1+k*k*.00018),t,v*a,d/Math.sqrt(k),{to:mus,rev:.55*a,a:.006}))},pad=(m,t,d,v)=>{const f=440*Math.pow(2,(m-69)/12),g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+1.1);g.gain.setValueAtTime(v,t+d-.5);g.gain.linearRampToValueAtTime(0,t+d+1.1);const lp=F('lowpass',900,.3,g);g.connect(mus);g.connect(G(.5,rev));for(const q of[-3,3]){const s=A.createOscillator();s.type='triangle';s.frequency.value=f;s.detune.value=q;s.connect(lp);s.start(t);s.stop(t+d+1.2)}};
 Object.assign(AU,{A,an,master,mus,w1,w2,r1,r2,tone,thud,felt,pad,pan,buf:new Float32Array(2048),peak:0,sum:0,cnt:0})}
// original little piece: warm major sevenths, 76 bpm
const BAR=240/76,CH=[[43,59,62,66,69],[45,57,61,64,71],[42,57,61,64,69],[47,57,62,66,69],[43,59,62,66,71],[45,59,61,64,69],[38,57,61,66,69],[38,54,61,64,69]],MEL=[[0,78],[1.5,76],[2,74],[4,73],[5.5,74],[6,76],[8,73],[9,69],[10,71],[12,74],[13.5,76],[14,78],[16,81],[17.5,79],[18,78],[20,76],[21.5,74],[22,73],[24,74],[26,69],[28,66],[29,69],[30,74]];
const MSTART=1.2;
function audioReset(){Object.assign(AU,{bar:0,mel:0,bell:-1,joint:null,cic:3.2,gull:.6,foot:0,ding:0,horn:0,mel2:0,done:0});if(AU.A){const n=AU.A.currentTime;AU.mus.gain.cancelScheduledValues(n);AU.mus.gain.setValueAtTime(.0001,n);AU.mus.gain.linearRampToValueAtTime(1,n+2.5);AU.master.gain.cancelScheduledValues(n);AU.master.gain.setTargetAtTime(AU.muted?0:.62,n,.08)}}
function audioTick(t,s){const A=AU.A;if(!A||A.state!='running')return;const n=A.currentTime,la=t+.18,cam=s.cam,set=(p,v)=>p.setTargetAtTime(v,n,.07);
 const sea=1/(1+Math.max(0,cam.z+17)*.055),sw=.5+.5*Math.sin(t*.62-.4),sw2=.5+.5*Math.sin(t*.62+.9),inn=s.inside?.35:1;set(AU.w1.gain,(.10+.24*sw)*sea*inn);set(AU.w2.gain,(.012+.11*sw2*sw2)*sea*sea*inn);
 const dx=Math.max(0,Math.abs(cam.x-s.tx)-18),d=Math.hypot(dx,cam.z+9),v=Math.min(s.tv/13,1.2),near=TR.visible?1/(1+Math.pow(d/7,1.7)):0;set(AU.r1.gain,(s.inside?.62:.95)*near*(.12+.88*v));set(AU.r2.gain,(s.inside?.05:.3)*near*v);
 const j=Math.floor(s.tx/9);if(AU.joint!=null&&j!=AU.joint&&s.tv>1&&near>.03)for(const k of[0,.085])AU.thud(n+.01+k*(13/Math.max(s.tv,4)),.32*near,240-k*400,.09,clamp((s.tx-cam.x)*.03,-.6,.6));AU.joint=j;
 if(s.closed){const b=Math.floor(t/.42);if(b!=AU.bell){AU.bell=b;const q=s.inside?.18:1/(1+Math.pow(Math.hypot(cam.x-2.7,cam.z+6)/11,1.6));if(q>.01){const to=AU.pan(clamp((2.7-cam.x)*.04,-.6,.6),AU.master);for(const[f,a]of[[698,.105],[741,.085],[1398,.026],[2110,.012]])AU.tone(f,n+.01,a*q,.34,{to,a:.002,rev:.12*a/.1})}}}
 while(MSTART+AU.bar*BAR<la&&AU.bar<15){const c=CH[AU.bar%8],q=n+Math.max(0,MSTART+AU.bar*BAR-t);c.slice(1).forEach(m=>AU.pad(m,q,BAR,.0125));AU.felt(c[0],q,.085,3.2);[1,2,3,4,3,2,4,3].forEach((k,i)=>{if(i)AU.felt(c[k],q+i*BAR/8+Math.random()*.008,.028+.01*(i%4==0),1.8)});AU.bar++}
 while(AU.mel<46){const M=MEL[AU.mel%23],at=MSTART+BAR*2+(M[0]+Math.floor(AU.mel/23)*32)*BAR/4;if(at>=la)break;if(at<45)AU.felt(M[1],n+Math.max(0,at-t),.075,2.8);AU.mel++}
 if(t>AU.cic&&t<37){AU.cic=t+rr(4.2,6.5);const p=rr(-.8,.8),q=n+.05,to=AU.pan(p,AU.master),k=(.35+.65*ss(-6,16,cam.z))*(s.inside?.2:1);for(let i=0;i<15;i++)AU.tone(3650-i*14,q+i*.105,.0085*k*Math.sin(Math.PI*(i+1.5)/17),.085,{to,type:'triangle',rev:.012})}
 if(t>AU.gull&&t<33){AU.gull=t+rr(3.4,6);const to=AU.pan(rr(-.7,.7),AU.master);for(let i=0;i<3;i++)AU.tone(1250+i*40,n+.05+i*.24,.02*sea*inn,.2,{to,slide:820,type:'triangle',a:.03,rev:.03})}
 if(!AU.horn&&t>26.4){AU.horn=1;for(const f of[349,440])AU.tone(f,n+.02,.035,.85,{type:'triangle',a:.06,rev:.06})}
 if(!AU.ding&&t>TA+.4){AU.ding=1;const q=Math.max(.15,near);[83,79].forEach((m,i)=>AU.tone(440*Math.pow(2,(m-69)/12),n+.02+i*.34,.07*q,.8,{rev:.05}))}
 if(!AU.mel2&&t>s.dep-1.7){AU.mel2=1;const q=Math.max(.15,near);[74,78,81,86,83,81].forEach((m,i)=>AU.tone(440*Math.pow(2,(m-69)/12),n+.02+i*.17,.05*q,.5,{rev:.05,type:'triangle'}))}
 const f=Math.floor(s.step/Math.PI);if(f!=AU.foot){AU.foot=f;if(s.moving)AU.thud(n,.075,f%2?520:430,.07)}
 if(s.end&&!AU.done){AU.done=1;AU.master.gain.setTargetAtTime(.0001,n,.6)}
 AU.an.getFloatTimeDomainData(AU.buf);let e=0;for(const x of AU.buf){AU.peak=Math.max(AU.peak,Math.abs(x));e+=x*x}AU.sum+=e/2048;AU.cnt++}

/* ---------- game ---------- */
const $=q=>document.querySelector(q),params=new URLSearchParams(location.search);
const cv=$('#c'),R=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene,cam=new THREE.PerspectiveCamera(58,16/9,.12,1600);
makeMats();MAT.wing=std({side:THREE.DoubleSide,roughness:.9},{round:1});
hemi=new THREE.HemisphereLight('#fff','#555',2);scene.add(hemi);sunL=new THREE.DirectionalLight('#fff',5);sunL.castShadow=true;sunL.shadow.mapSize.set(4096,4096);const SH=sunL.shadow.camera;SH.left=SH.bottom=-62;SH.right=SH.top=62;SH.near=1;SH.far=460;sunL.shadow.bias=-.0005;sunL.shadow.normalBias=.05;scene.add(sunL,sunL.target);
makeSky(scene);makeSea(scene);makeTown(scene);for(let i=0;i<10;i++){const q=spot(2,38.5+(i%5)*.55,-.9+Math.floor(i/5)*.8+(i%3)*.25);SPAR.push([q.x,q.z])}
makeLife(scene);makeTrain(scene);makeLightField();
let post,scaleI=0,H0=+params.get('res')||1080;const SC=[1,.85,.72,.6];
function resize(){const h=Math.round(H0*SC[scaleI]/2)*2,w=Math.round(h*16/9/2)*2;R.setPixelRatio(1);R.setSize(w,h,false);post?post.resize(w,h):post=makePost(R,w,h);SG_.halo.material.uniforms.uH.value=h;SG_.size=[w,h]}resize();

const PATH=new THREE.CatmullRomCurve3([[0,-2.3],[.1,1.5],[.6,7],[1.9,13.4],[3.7,18.8],[7.2,21.9],[18,23.4],[34,22.2],[50,24.8],[64,26.5],[74,25.1],[79.3,21.4],[83.5,14],[87.2,5.8],[89.7,.4],[91.4,-2.4],[91.5,-5.4],[91.5,-7]].map(([x,z])=>new V3(x,0,z)),false,'centripetal');PATH.arcLengthDivisions=900;const PL_=PATH.getLength();
const D0=2.7,D1=36.5,DEP=39.7,walkS=t=>{const u=clamp((t-D0)/(D1-D0)),a=.035;return PL_*(u<a?u*u/(2*a):u>1-a?1-a-(1-u)*(1-u)/(2*a)+0:u-a/2)/(1-a)};
const LOOK=[[0,0,.03],[6,0,.05],[8,-.12,.1],[10.5,.1,.03],[13,.1,.0],[15,-.2,-.05],[17,.05,.04],[19.5,.45,.05],[21.5,.3,.03],[23.5,-.1,.07],[25.5,.12,.03],[28,.06,-.07],[31,-.05,-.03],[33.5,-.32,.03],[35.5,-.1,.02],[36.6,0,0]];
const key=(K,t,i)=>{let k=0;while(k<K.length-2&&t>K[k+1][0])k++;return lerp(K[k][i],K[k+1][i],ss(K[k][0],K[k+1][0],t))};
const S={mode:'idle',t:0,x:0,z:-2.3,y:0,yaw:0,pitch:.03,dep:47,board:null,step:0,startle:1e9,keys:{},vx:0,vz:0,end:false,cam:cam.position,shown:''};
let demoStartle=0;for(let t=5;t<30;t+=.05){const p=PATH.getPointAt(walkS(t)/PL_);if(Math.hypot(p.x-SPAR[2][0],p.z-SPAR[2][1])<5.2){demoStartle=t;break}}
const tmp=new V3,tm2=new V3;
function rideCam(t,b,dep,fx,fz,fy,yaw0,p0){const u=ss(b,b+1.4,t),v=ss(b+.7,b+2.6,t),tx=trainX(t,dep);const lx=lerp(fx-XS,-5.62,ss(b+.9,b+2.4,t)),z=lerp(fz,-8.72,u);const sway=t>dep?Math.min(1,(t-dep)*.3):0;cam.position.set(tx+lx,lerp(fy,2.24,u)+Math.sin(t*9.3)*.006*sway+Math.sin(t*2.1)*.008*sway,z+Math.sin(t*1.4)*.012*sway);
 cam.rotation.set(lerp(p0,.03+.03*ss(dep+1,dep+4,t),v),lerp(yaw0,2.66+.12*Math.sin((t-dep)*.35),v),Math.sin(t*1.7)*.004*sway)}
function demoCam(t){if(t<D1+.1){const s=walkS(t),p=PATH.getPointAt(s/PL_,tmp),q=PATH.getPointAt(Math.min(1,(s+4.2)/PL_),tm2);let y=Math.atan2(-(q.x-p.x),-(q.z-p.z));if(s>PL_-4.6)y=lerp(y,0,ss(PL_-4.6,PL_-1.5,s));y+=key(LOOK,t,1);const w=ss(2.5,5.0,t),y0=-.62*ss(.9,2.7,t);S.yaw=lerp(y0+Math.sin(t*1.1)*.012,y,w);S.pitch=key(LOOK,t,2)+Math.sin(t*.9)*.008;S.step=s*2.35;const m=ss(0,3,s)*(1-ss(PL_-1.5,PL_,s));let g=0;for(const e of[-.35,0,.35]){const r=PATH.getPointAt(clamp((s+e)/PL_));g+=ground(r.x,r.z)/3}
  cam.position.set(p.x+Math.cos(S.yaw)*Math.sin(S.step/2*2)*.012*m,g+1.68+Math.abs(Math.sin(S.step))*.032*m,p.z);cam.rotation.set(S.pitch,S.yaw,Math.sin(S.step)*.0022*m);S.moving=m>.2}
 else{S.moving=false;const y=key(LOOK,D1+.1,1);rideCam(t,D1+.1,DEP,91.5,-7,PF.y+1.68,y,0)}}
function playStep(dt){const k=S.keys,f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0),r=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0),l=Math.hypot(f,r)||1,sp=4.5,s=Math.sin(S.yaw),c=Math.cos(S.yaw),tx=(-s*f+c*r)/l*sp,tz=(-c*f-s*r)/l*sp,a=1-Math.exp(-dt*11);S.vx+=(tx-S.vx)*a;S.vz+=(tz-S.vz)*a;const ox=S.x,oz=S.z,p={x:S.x+S.vx*dt,z:S.z+S.vz*dt};
 collide(p);if(S.closed&&Math.abs(p.x)<3.4){if(oz>=-5.65&&p.z<-5.6)p.z=-5.6;if(oz<=-12.35&&p.z>-12.4)p.z=-12.4}
 p.x=clamp(p.x,-62,110);p.z=clamp(p.z,-16.5,57);const onPf=p.x>PF.x0&&p.x<PF.x1&&p.z<-4.2;
 if(onPf&&p.z<-6.7){const o=doorOpen(S.t,S.dep),d=[-14.55,-3.75,3.75,14.55].find(q=>Math.abs(p.x-(XS+q))<.85);if(o>.6&&d!=null&&S.t>TA){S.board={t:S.t,x:p.x,z:p.z,y:PF.y+1.68,yaw:S.yaw,p:S.pitch};S.dep=Math.max(S.t+2.9,TA+3);S.dep=Math.min(S.dep,Math.max(47,S.t+2.9))}p.z=Math.max(p.z,-7.05)}
 if(!onPf&&p.x>79.5&&p.z<-5.3)p.z=-5.3;
 const g=ground(p.x,p.z),mv=Math.hypot(p.x-ox,p.z-oz);S.x=p.x;S.z=p.z;S.y=lerp(S.y,g,1-Math.exp(-dt*16));S.step+=mv*2.35;S.moving=mv/dt>1;S.bob=lerp(S.bob||0,S.moving?1:0,.12);
 cam.position.set(S.x,S.y+1.68+Math.abs(Math.sin(S.step))*.03*S.bob,S.z);cam.rotation.set(S.pitch,S.yaw,Math.sin(S.step)*.002*S.bob);if(S.startle>1e8&&Math.hypot(S.x-SPAR[2][0],S.z-SPAR[2][1])<5.2)S.startle=S.t}
cam.rotation.order='YXZ';
function say(h){if(S.shown!==h){S.shown=h;$('#end').innerHTML=h;$('#end').className=h?'on':''}}
const clock=t=>{const m=18*60+12+Math.min(46,t*46/47)|0;return(m/60|0)+':'+String(m%60).padStart(2,'0')};
function frame(dt){S.t+=dt;const t=S.t,demo=S.mode=='demo';if(S.mode=='idle'&&t>13.5){start('idle');return}
 const dep=demo?DEP:S.dep,tx=trainX(t,dep),tv=Math.abs(trainX(t+.02,dep)-trainX(t-.02,dep))/.04;S.closed=tx<45&&tx>-60&&(t<14||t>dep);const down=t<14?1-ss(3.3,5,t):ss(48,40,tx);for(const a of arms)a.g.rotation.z=-1.35*(1-down);xlamps.forEach(l=>{const on=S.closed&&(Math.floor(t/.42)+(l.q>0?1:0))%2;l.m.forEach(m=>on?m.material.color.setRGB(5,.35,.18):m.material.color.setRGB(.09,.012,.01))});
 updateTrain(t,dep);
 if(demo)demoCam(t);else if(S.mode=='idle'){cam.position.set(0,1.68,-2.3);cam.rotation.set(.03+Math.sin(t*.9)*.006,-.5*ss(.9,2.7,t)*(1-ss(4,7.5,t))+Math.sin(t*.5)*.02,0)}else if(S.board){const b=S.board;rideCam(t,b.t,dep,b.x,b.z,b.y,Math.atan2(Math.sin(b.yaw),Math.cos(b.yaw)),b.p)}else playStep(dt);
 U.uT.value=t;setDay(t);const fw=cam.getWorldDirection(tmp);const cx=cam.position.x+fw.x*30,cz=cam.position.z+fw.z*30,sn=124/4096*8;sunL.target.position.set(Math.round(cx/sn)*sn,3,Math.round(cz/sn)*sn);sunL.position.copy(U.uSun.value).setY(Math.max(U.uSun.value.y,.012)).normalize().multiplyScalar(230).add(sunL.target.position);R.shadowMap.autoUpdate=sunL.intensity>.03;
 updateLife(t,dep,cam.position,demo?demoStartle:S.startle);
 writeLights(dynFrom);R.autoClear=true;R.setRenderTarget(lmRT);R.setClearColor(0,0);R.render(lmScene,lmCam);
 const inside=demo?t>D1+.6:!!S.board,ended=demo?t>47.6:S.board?t>dep+9:false;post.fade.value=S.mode=='idle'?ss(12.7,13.4,t):ended?ss(0,1.6,t-(demo?47.6:dep+9)):0;S.end=ended;
 post.render(scene,cam);
 if(S.mode!='idle')audioTick(t,{cam:cam.position,tx,tv,closed:S.closed,inside,dep,step:S.step,moving:S.moving,end:ended});
 if(demo)say(t>43?'<b>Made it.</b>':'');else if(S.mode=='play'){say(S.board?(t>dep+2.5?`<b>Made it.</b><i>${clock(S.board.t)} · R to play again</i>`:''):t>dep+1.5?'<b>The last train left without you.</b><i>R to try again</i>':'');const d=Math.hypot(S.x-91.5,S.z+5);$('#hud').textContent=S.board||t>dep?'':`${clock(t)}   ·   last train 18:58   ·   station ${Math.round(d)} m`}
 if((demo||S.board)&&S.t>(demo?52:dep+13))S.hold=true}
function start(mode){if(scaleI){scaleI--;resize()}Object.assign(S,{mode,t:0,x:0,z:-2.3,y:0,yaw:0,pitch:.03,dep:47,board:null,step:0,startle:1e9,vx:0,vz:0,end:false,hold:false});say('');$('#hud').textContent='';$('#title').className=mode=='idle'?'on':'';document.body.classList.toggle('live',mode!='idle');audioReset();if(mode!='idle')audioInit(),AU.bar==null&&audioReset()}
addEventListener('keydown',e=>{if(e.repeat)return;if(/^(Key[WASDRM]|Arrow)/.test(e.code)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();else return;
 if(e.code=='KeyR'){start('idle');return}if(e.code=='KeyM'){AU.muted=!AU.muted;AU.A&&AU.master.gain.setTargetAtTime(AU.muted?0:.62,AU.A.currentTime,.05);return}
 if(S.mode=='idle'){if(e.code=='KeyD'){S.keys={};start('demo');return}begin()}S.keys[e.code]=true});
addEventListener('keyup',e=>S.keys[e.code]=false);addEventListener('blur',()=>S.keys={});
function begin(){if(S.t<3.4){const t=S.t;start('play');S.t=t}else start('play')}
cv.addEventListener('click',()=>{if(S.mode=='demo')return;try{const p=cv.requestPointerLock();p?.catch?.(()=>{})}catch{}if(S.mode=='idle')begin()});
addEventListener('mousemove',e=>{if(document.pointerLockElement!==cv||S.mode!='play'||S.board)return;S.yaw-=clamp(e.movementX,-160,160)*.0021;S.pitch=clamp(S.pitch-clamp(e.movementY,-160,160)*.0019,-1.2,1.2)});
let last=0,late=0;const win_=[];function loop(n){requestAnimationFrame(loop);if(S.manual)return;const raw=(n-last)/1000;last=n;if(raw>1){return}if(S.hold)return;frame(Math.min(raw,.05));
 if(!params.has('res')&&win_.push(raw)==60){const m=win_.sort((a,b)=>a-b)[30];win_.length=0;late=m>.021?late+1:0;if(late>=(S.mode=='idle'?2:3)&&scaleI<SC.length-1){scaleI++;late=0;resize()}}}
window.__lt={parts:()=>parts.head,S,AU,start,R,scene,cam,hAt,ground,near,blds,cols,PATH,walkS,resizeTo(i){scaleI=i;resize()},seek(t){S.manual=true;if(S.mode!='demo')start('demo');S.hold=false;S.t=t;frame(0)},resume(){S.manual=false},frame,collide,size:()=>SG_.size};
start('idle');{const o=[];scene.traverse(m=>{if(m.frustumCulled){m.frustumCulled=false;o.push(m)}});frame(0);S.t=36;frame(0);o.forEach(m=>m.frustumCulled=true);S.t=0;frame(0)}document.body.classList.add('ready');requestAnimationFrame(n=>{last=n;S.t=0;loop(n)});
