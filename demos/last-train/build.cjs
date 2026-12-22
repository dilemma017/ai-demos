const fs=require('node:fs'),p=require('node:path'),r=(f,e='utf8')=>fs.readFileSync(p.join(__dirname,f),e);
const src=['core','town','life','main'].map(n=>r('src/'+n+'.js')).join('\n');
const h=r('src/shell.html').replace('/*THREE*/',()=>r('vendor/three.module.min.js','base64')).replace('/*GAME*/',()=>src).replace('/*LICENSE*/',()=>r('vendor/LICENSE'));
fs.writeFileSync(p.join(__dirname,'Last Train.html'),h);console.log(h.length);
