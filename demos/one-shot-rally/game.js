const finder=document.querySelector('#finder'),out=finder.getContext('2d',{alpha:false}),clean=sheet(),ctx=clean.getContext('2d',{alpha:false});
const back=landscape(),fore=foreground(),nav=document.querySelector('nav'),save=document.querySelector('#save'),soundButton=document.querySelector('#sound');
const flakes=Array.from({length:94},((r)=>()=>[r()*W,r()*H,.35+r()*1.8,r()*7])(random(536)));
let previous=null, resultPhase='live';
let t=0,start=performance.now(),photo=null,shot=null,attempt=1,events=[],review=false,hasSound=false;
const manual=new URLSearchParams(location.search).has('capture');
function glow(g,x,y,rad,color){const a=g.createRadialGradient(x,y,0,x,y,rad);a.addColorStop(0,color);a.addColorStop(1,'rgba(255,215,164,0)');g.fillStyle=a;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
// Persistent tyre stripes end precisely at the contact patches of this pass.
const trackLines=[[],[],[],[]];
for(let k=0;k<=920;k++){const m=motion(k/50);let index=0;for(const z of [-1.19,1.18])for(const s of [-1,1]){
 const p=contact(m,s,z);trackLines[index++].push([screen(p.clone().add(v3(-.065,0,0))),screen(p.clone().add(v3(.065,0,0)))])}}
function tracks(g,time){const n=Math.min(920,Math.floor(time*50));for(const ll of trackLines){g.fillStyle='#627f9554';g.beginPath();for(let i=0;i<=n;i++){const p=ll[i][0];i?g.lineTo(...p):g.moveTo(...p)}for(let i=n;i>=0;i--)g.lineTo(...ll[i][1]);g.fill()}}
const sweepLayer=sheet(),sg=sweepLayer.getContext('2d');
// Fixed body position, small follow-through of the lens. Cached shutter drag is applied only to the scenery.
const streak=sheet(),streakCtx=streak.getContext('2d');const sourcePixels=back.getContext('2d').getImageData(0,0,W,H).data;
const blurred=streakCtx.createImageData(W,H),radius=20;
for(let y=0;y<H;y++){
 const base=4*y*W, sums=[0,0,0];
 for(let k=-radius;k<=radius;k++)for(let c=0;c<3;c++)sums[c]+=sourcePixels[base+4*Math.max(0,k)+c];
 for(let x=0;x<W;x++){let offset=base+4*x;
  const left=base+4*Math.max(0,x-radius),right=base+4*Math.min(W-1,x+radius+1);
  for(let c=0;c<3;c++){blurred.data[offset+c]=sums[c]/(2*radius+1);sums[c]+=sourcePixels[right+c]-sourcePixels[left+c]}
  blurred.data[offset+3]=255;
 }
}
streakCtx.putImageData(blurred,0,0);
const bough=sheet(500,200),bg=bough.getContext('2d'),twigRandom=random(881);
for(let n=0;n<3;n++){const py=62+n*16;line(bg,[[0,py+20],[134,py-2],[280,py+12],[421,py+43]],'#24363b',8-n*2);
 for(let i=0;i<130;i++){const x=twigRandom()*420,y=py+.00053*(x-140)**2,sg=twigRandom()>.45?1:-1,len=8+twigRandom()*29;
 line(bg,[[x,y],[x+len,y+sg*(12+twigRandom()*13)]],['#182d32','#385154','#586a68'][i%3],1+twigRandom()*2)}
}
for(let n=0;n<60;n++){const x=twigRandom()*378;ellipse(bg,x,58+.00049*(x-150)**2,9+twigRandom()*23,3+twigRandom()*6,'#a8bfc7')}
const crumbs=Array.from({length:82},()=>[twigRandom()*315,twigRandom()*60,twigRandom(),twigRandom()]);
function frontBranch(time){
 const age=time-apexTime-.14,jolt=age<0?0:Math.exp(-age*4)*Math.sin(age*24);
 ctx.save();ctx.translate(38,124);ctx.rotate(jolt*.047);ctx.drawImage(bough,0,0);ctx.restore();
 if(age>0&&age<1.6){ctx.save();ctx.globalAlpha=1-smooth(.6,1.6,age);for(const [x,y,a,b] of crumbs){let dt=age-a*.21;if(dt<0)continue;const xx=48+x+dt*(140+b*270),yy=175+y+dt*dt*450+dt*(b-.5)*99;ellipse(ctx,xx,yy,1+b*4,1+a*3,'#e3eaeb')}ctx.restore()}
}
function renderScene(time){
 ctx.save();const follow=smooth(3.83,4.52,time),shake=time>4.33?Math.exp(-(time-4.33)*8)*Math.sin((time-4.33)*60):0;
 ctx.translate(960+42-84*follow+shake*6,540+shake*2);const zoom=1.075+.13*bell(time,apexTime,.34);ctx.scale(zoom,zoom);ctx.translate(-960,-540);
 const m=pose(time);ctx.drawImage(back,0,0);ctx.globalAlpha=bell(time,apexTime,.29)*.96;ctx.drawImage(streak,0,0);ctx.globalAlpha=1;tracks(ctx,time);
 const foot=screen(m.p),unit=screen(m.p.clone().add(v3(1,0,0)))[0]-foot[0];
 ctx.save();ctx.translate(...foot);ctx.scale(unit*1.52,unit*.22);const shadow=ctx.createRadialGradient(0,0,0,0,0,1.0);shadow.addColorStop(0,'#283e4eb8');shadow.addColorStop(.58,'#31495d77');shadow.addColorStop(1,'#36516b00');ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
 for(const s of [-1,1])for(const z of [-1.19,1.18]){const p=screen(contact(m,s,z));ctx.save();ctx.translate(...p);ctx.scale(unit*.29,unit*.073);
 const oc=ctx.createRadialGradient(0,0,0,0,0,1);oc.addColorStop(0,'#273b4ce8');oc.addColorStop(.51,'#33485fb3');oc.addColorStop(1,'#49647e00');ctx.fillStyle=oc;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 const direction=v3(Math.sin(m.yaw),-.06,Math.cos(m.yaw));
 for(const s of [-1,1]){const source=body.localToWorld(v3(s*.57,.79,1.98));
  const end=source.clone().addScaledVector(direction,2.6);end.y=0;const pt=screen(end);if(end.z<7.7)glow(ctx,...pt,unit*.90,'rgba(255,227,170,.26)')}
 snow.clock.value=time;snow.heading.value.copy(direction);snow.beam.value.copy(contact(m,0,1.92));snow.beam.value.y=.77;
 renderer.render(scene,camera);ctx.drawImage(renderer.domElement,0,0);
 for(const s of [-1,1]){const p=body.localToWorld(v3(s*.57,.79,1.98));const visible=clamp(Math.cos(m.yaw)*1.3);if(visible>.02)glow(ctx,...screen(p),unit*.18,'rgba(255,221,157,'+visible*.58+')')}
 for(const [x,y,a,k] of flakes){const px=(x+time*(7+2*a)+Math.sin(time*.49+k)*11)%W,py=(y+time*(9+6*a))%H;ellipse(ctx,px,py,a,a*1.32,'#eaf1f481')}
 ctx.drawImage(fore,0,0);
 const intensity=bell(time,3.55,.47)*.83;
 if(intensity>.002){sg.clearRect(0,0,W,H);sg.drawImage(fore,0,0);sg.globalCompositeOperation='source-atop';glow(sg,115+time*29,1050-time*165,285,'rgba(255,195,112,'+intensity+')');sg.globalCompositeOperation='source-over';ctx.drawImage(sweepLayer,0,0)}
 frontBranch(time);ctx.restore();const v=ctx.createRadialGradient(960,530,360,960,530,1140);v.addColorStop(0,'#10233100');v.addColorStop(1,'#13233142');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
}
function label(g,str,x,y,size,color='#eee9da',weight=500,align='left',face='Arial'){g.font=weight+' '+size+'px '+face;g.textAlign=align;g.fillStyle=color;g.fillText(str,x,y)}
const paper='#efece1',ink='#101c22',gold='#ffd276',mint='#a1e2c1',orange='#ff9774';
const gateLabel=()=>gateKmh+' KM/H';
function timing(s){const ms=Math.round((s-apexTime)*1000);return {ms,hit:Math.abs(ms)<=65,word:Math.abs(ms)<=65?'APEX SHOT':ms<0?'TOO EARLY':'TOO LATE'}}
function delta(s){const ms=timing(s).ms;return (ms>0?'+':ms<0?'−':'')+Math.abs(ms)+' ms'}
function edgeShade(g){g.fillStyle=grad(g,0,170,[[0,'#08151fde'],[1,'#0e202900']]);g.fillRect(0,0,W,170);
 g.fillStyle=grad(g,823,H,[[0,'#10232d00'],[1,'#101e27ec']]);g.fillRect(0,823,W,257)}
function corner(g,x,y,w,h,col){for(const sx of [-1,1])for(const sy of [-1,1]){const xx=x+sx*w/2,yy=y+sy*h/2;line(g,[[xx-sx*22,yy],[xx,yy],[xx,yy-sy*17]],col,3)}}
function liveHud(){const g=out;g.save();edgeShade(g);
 g.fillStyle=orange;g.fillRect(54,48,7,48);label(g,'ONE SHOT RALLY',79,83,37,paper,750);label(g,'KALLEN PASS',80,122,25,'#d7e4e6',600);
 label(g,'RUN  '+String(attempt).padStart(2,'0'),1862,85,40,paper,750,'right','Consolas');
 label(g,shot===null?'1 EXPOSURE':'SHUTTER CLOSED',1862,123,24,'#dfebe8',600,'right');
 const focus=bell(t,apexTime,.37);corner(g,960,575,252-focus*54,163-focus*34,focus>.78?'#b8f5ce':'#f0ece0bc');
 g.fillStyle=paper;g.fillRect(955,574,10,2);g.fillRect(959,570,2,10);
 label(g,'ENTRY TRAP',57,934,27,'#dae9e9',650);
 label(g,t>=trapTime?String(gateKmh):'–––',53,1027,94,gold,750,'left','Arial');
 label(g,'KM/H',237,1024,31,paper,700);
 label(g,shot===null?'SPACE  /  TAP TO SHOOT':'EXPOSURE SAVED',1861,1015,30,paper,650,'right');
 if(shot!==null){const dt=t-shot;if(dt<.092){g.fillStyle='rgba(8,15,20,'+(.82*(1-dt/.092))+')';g.fillRect(0,0,W,H)}}g.restore()}
function printImage(im,x,y,w,h){out.fillStyle=paper;out.fillRect(x-6,y-6,w+12,h+12);out.drawImage(im,x,y,w,h)}
function reviewFrame(){
 const result=timing(shot),age=t-shot;out.fillStyle='#13242d';out.fillRect(0,0,W,H);
 label(out,'ONE SHOT RALLY',54,72,35,paper,730);label(out,'KALLEN PASS  /  17',1861,70,29,'#bfd0d1',600,'right','Consolas');
 if(result.hit&&previous&&age>=3.10){resultPhase='pair';
 const h=469,w=h*16/9;for(const [i,take] of [[0,previous],[1,{im:photo,at:shot}]]){const x=i===0?78:1007,y=300;const a=timing(take.at);
 label(out,'EXPOSURE  0'+(i+1),x,262,34,'#c7d7d9',600,'left','Consolas');printImage(take.im,x,y,w,h);
 label(out,a.word,x,862,65,a.hit?mint:orange,750);label(out,delta(take.at),x+w,862,42,paper,650,'right','Consolas')}
 label(out,'SAME CORNER   /   '+Math.abs(Math.round((previous.at-shot)*1000))+' ms APART',960,986,38,paper,650,'center');return}
 if(result.hit&&age>=1.97&&age<3.10){resultPhase='replay';const playTime=apexTime-.10+(age-1.97)/4;renderScene(playTime);out.drawImage(clean,0,0);edgeShade(out);
 label(out,'REPLAY   /   ¼ SPEED',55,90,39,gold,750);label(out,'SHUTTER STUDY',55,1011,34,paper,650);
 const ms=Math.round(1000*(playTime-shot));label(out,(ms>0?'+':'')+ms+' ms',1861,1011,38,paper,650,'right','Consolas');return}
 resultPhase='photo';printImage(photo,188,121,1544,868.5);
 label(out,result.word,188,1051,46,result.hit?mint:orange,750);label(out,delta(shot),1732,1051,42,paper,650,'right','Consolas');
}
function display(time){t=Math.max(0,time);
 const was=review;review=shot!==null&&t>=shot+.58;
 if(review)reviewFrame();else{resultPhase='live';renderScene(t);out.drawImage(clean,0,0);liveHud()}
 nav.hidden=!(review||t>=6.8);const mobileHint=document.querySelector('.mobileAction');mobileHint.hidden=!nav.hidden;const hint=shot===null?'Tap the viewfinder to shoot.<br>1 exposure per run':'Exposure saved';if(mobileHint.innerHTML!==hint)mobileHint.innerHTML=hint;save.hidden=!photo;soundButton.hidden=hasSound||!nav.hidden||manual;
 if(review&&!was)finder.setAttribute('aria-label','Photograph saved. Retry with R or the Retry corner button.');
 if(!photo&&t>=6.8)label(out,'CORNER MISSED',960,450,49,paper,700,'center')
}
function fire(input){if(shot!==null||t>=6.8)return;
 photo=sheet();photo.getContext('2d',{alpha:false}).drawImage(clean,0,0);
 shot=t;events.push({attempt,input,t,kind:'exposure'});save.href=photo.toDataURL('image/png');
 if(!manual){rallySound.fire(t);hasSound=true}display(t);
}
function retry(){if(photo)previous={im:photo,at:shot};attempt++;events.push({attempt,t,kind:'retry'});shot=null;photo=null;review=false;start=performance.now();save.removeAttribute('href');
 finder.setAttribute('aria-label','Take your one photograph. Click, tap or press Space.');if(!manual)rallySound.reset();display(0);finder.focus({preventScroll:true})}
finder.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)fire(e.pointerType)});
addEventListener('keydown',e=>{if(e.code==='Space'&&(e.target===document.body||e.target===finder||e.target===document.documentElement)){e.preventDefault();if(!e.repeat)fire('space')}if(e.code==='KeyR'&&!e.repeat)retry()});
document.querySelector('#retry').onclick=retry;soundButton.onclick=()=>{rallySound.enable(t);hasSound=true;soundButton.hidden=true;finder.focus()};
start=performance.now();display(0);if(!manual){const tick=now=>{display((now-start)/1000);requestAnimationFrame(tick)};requestAnimationFrame(tick)}
if(manual)window.proof={step:display,get photo(){return photo},get scene(){return clean},get shot(){return shot},get events(){return events},get review(){return review}};