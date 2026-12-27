import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');import fs from 'fs';
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const pg=await br.newPage({viewport:{width:1280,height:720}});pg.on('pageerror',e=>console.log('ERR',e.message));
await pg.goto('file://'+process.cwd()+'/out/the-rectangle-final.html#film');await pg.evaluate(()=>window.boot);
const d=await pg.evaluate(()=>{setBoard(4,4,0);drawHud({});const S=towelScene(1.22,-1);S.exp=.82;const x=-4.2;S.cam=camera([x+1.5,1.9,BENZ+9.0],[x-.62,1.78,BENZ],31);S.foc={d:8.95,s:170,m:18,r:.9};opts.dofTaps=60;render(S);return document.getElementById('c').toDataURL('image/png')});
fs.writeFileSync('out/cover-1920x1080.png',Buffer.from(d.split(',')[1],'base64'));await br.close();
// live test: real loop, real keys, mouse, touch phone profile
const b2=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const phone of[false,true]){const ctx=await b2.newContext(phone?{viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2}:{viewport:{width:1280,height:720}});const p=await ctx.newPage();const err=[],net=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))net.push(r.url())});
 await p.goto('file://'+process.cwd()+'/out/the-rectangle-final.html');await p.evaluate(()=>window.boot);const z=()=>p.evaluate(()=>[+G_.m.p[0].z.toFixed(2),G_.state,G_.pts.join('-'),document.getElementById('c').width,snd.ctx?Object.keys(snd.b).length:0,G_.n,+G_.m.t.toFixed(2)]);
 const a=await z();if(!phone){await p.keyboard.down('ArrowDown');await p.waitForTimeout(3500);const b=await z();await p.keyboard.up('ArrowDown');await p.keyboard.down('KeyW');await p.waitForTimeout(3500);const c=await z();await p.keyboard.up('KeyW');await p.mouse.move(400,520);await p.waitForTimeout(3000);const d=await z();await p.keyboard.press('KeyR');await p.waitForTimeout(700);console.log('keys',JSON.stringify([a,b,c,d,await z()]))}
 else{await p.touchscreen.tap(400,300);await p.waitForTimeout(3000);const b=await z();await p.touchscreen.tap(400,150);await p.waitForTimeout(3000);console.log('phone',JSON.stringify([a,b,await z()]))}
 console.log('errors',err,'net',net.length);await ctx.close()}
await b2.close();
