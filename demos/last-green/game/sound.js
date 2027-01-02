(function(G){
'use strict';
// The same gain curve and one-shots are used by the local replay mix.
function levels(c,b){
 const age=c.stroke?c.age:0,depth=1-G.smooth(2,62,b.y);
 const air=c.stroke&&!c.landing&&!c.finish?G.smooth(.08,1.5,age)*G.smooth(2,30,b.y):0;
 const wind=G.wind(c.time,b.x,b.z,b.y);
 return {surf:.39+.395*depth,wind:.37+.183*G.clamp(Math.abs(wind.x)/5)+.277*air};
}
function voice(e){
 return {volume:Math.min(1,e.volume)*(e.name==='roll'?.63:.9),rate:e.name==='bounce'?.93+.12*(1-e.volume):1};
}
async function decode(ctx){
 const entries=Object.entries(G.sounds||{});
 const decoded={};
 await Promise.all(entries.map(async([k,data])=>{
   const bin=atob(data),raw=new Uint8Array(bin.length);
   for(let i=0;i<raw.length;i++)raw[i]=bin.charCodeAt(i);
   const full=await ctx.decodeAudioData(raw.buffer);
   // Remove encoder/decoder padding from packaged MP3s so impact is on the crossing.
   const trim=Math.round(1105/44100*full.sampleRate);
   let cut=Math.max(2,full.length-trim-Math.round(.014*full.sampleRate));
   let sample=ctx.createBuffer(full.numberOfChannels,cut,full.sampleRate);
   for(let c=0;c<full.numberOfChannels;c++){
     let channel=sample.getChannelData(c);
     channel.set(full.getChannelData(c).subarray(trim,trim+cut));
   }
   decoded[k]=sample;
 }));
 return decoded;
}
G.levels=levels;G.voice=voice;G.decode=decode;
G.createSound=function(){
 let ctx,master,muted=false,opened=false,fx=new Set(),bed={},audio=null,pending,whipped=false;
 try{muted=localStorage.getItem('lastgreen.mute.v1')==='yes'}catch{}
 function masterGain(){
   if(master)master.gain.setTargetAtTime(muted||document.hidden?0:.65,ctx.currentTime,.032);
 }
 function play(key,volume,rate,loop=false){
   if(!audio?.[key]||!ctx)return;
   const node=ctx.createBufferSource(),amp=ctx.createGain();node.buffer=audio[key];
   node.loop=loop;node.playbackRate.value=rate;amp.gain.value=volume;
   node.connect(amp);amp.connect(master);
   if(!loop){fx.add(node);node.onended=()=>{fx.delete(node);node.disconnect();amp.disconnect()}}
   node.start();return amp;
 }
 async function open(){
   if(!window.AudioContext||muted)return;
   try{
    if(!ctx){
      ctx=new AudioContext({latencyHint:'interactive'});master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
      pending=decode(ctx);
    }
    await ctx.resume();
    if(opened)return;
    const bank=await pending;
    if(opened)return;
    opened=true;audio=bank;masterGain();
    for(const k of ['surf','wind'])bed[k]=play(k,0,1,true);
   }catch{opened=false}
 }
 function toggle(){muted=!muted;try{localStorage.setItem('lastgreen.mute.v1',muted?'yes':'no')}catch{}if(!muted)open();masterGain()}
 return {
  open,toggle,get muted(){return muted},
  move(c,b,s){
    if(!audio)return;
    const layer=levels(c,b);
    for(const k of ['surf','wind'])if(bed[k])bed[k].gain.setTargetAtTime(layer[k],ctx.currentTime,.18);
    if(!s.active)whipped=false;
    else if(!whipped && s.deep>.1 && s.draw<s.deep/.208*.59){
      whipped=true;play('swing',.60,1);
    }
  },
  pause(hidden){masterGain();if(hidden)ctx?.suspend().catch(()=>{});else if(!muted)ctx?.resume().catch(()=>{})},
  event(e){const {volume,rate}=voice(e);if(!muted)play(e.name,volume,rate)},
  reset(){for(const node of fx){try{node.stop()}catch{}}fx.clear();whipped=false}
 };
};
})(Green);
