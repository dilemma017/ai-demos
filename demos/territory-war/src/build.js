const fs=require('fs'),p=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
let h=p('shell.html');for(const[k,f]of[['/*SAMPLE*/','../sample-entry.js'],['/*ENGINE_JS*/','engine.js'],['/*RENDER_JS*/','render.js'],['/*APP_JS*/','app.js']])h=h.replace(k,()=>p(f).trim());
fs.writeFileSync(__dirname+'/../arena.html',h);console.log(h.length);
