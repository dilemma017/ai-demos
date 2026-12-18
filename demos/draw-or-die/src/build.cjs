const fs=require('fs'),p=require('path'),file=n=>p.join(__dirname,n);
const read=n=>fs.readFileSync(file(n),'utf8').replaceAll('\r\n','\n');
const orig=read('original.html').split('\n');
let html=JSON.parse(read('visual.json')).flatMap(o=>typeof o==='string'?o.split('\n'):orig.slice(...o)).join('\n');
const start=html.indexOf('  let audioCtx ='), end=html.indexOf('  const startBtn =');
if(start<0||end<=start)throw Error('Missing audio bounds');
const previous=html.slice(html.indexOf('  const AUDIO_EVENTS'),html.indexOf('  function updateAudio')).trimEnd();
const score=read('score.js');
if(!score.includes(previous))throw Error('Effect list changed');
html=html.slice(0,start)+
'  let audioCtx=null;\n'+score+
'  function initAudio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx??=new AC();audioCtx.resume().catch(()=>{});startMusic()}catch{}}\n'
+html.slice(end).replace('    updateAudio(currentTime);','').replace('    lastAudioTime = -0.01;','');
fs.writeFileSync(file('Draw or Die.html'),html);
