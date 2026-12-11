// The browser and the film both mix this one score. Noise is seeded per take.
const rallySound=(()=>{
 let ac,bed,click;
 function synth(seconds,shutter=false){
  const hz=48000,n=Math.ceil(seconds*hz),left=new Float32Array(n),right=new Float32Array(n);
  const r=random(shutter?551:961);let phase=0,low=0,air=0,grit=0,rumble=0;
  for(let i=0;i<n;i++){
   const t=i/hz,white=r()*2-1;low+=(white-low)*.042;air+=(white-air)*.0019;grit+=(white-grit)*.31;
   if(shutter){const env=Math.exp(-t*136)+.31*Math.exp(-Math.abs(t-.034)*260);left[i]=right[i]=.092*(grit+Math.sin(2*PI*(680*t-1450*t*t))*.46)*env;continue}
   const near=bell(t,4.2,.56),tail=bell(t,4.79,.65);
   const rev=90+48*smooth(.0,.68,t)-22*smooth(.68,1.3,t)+23*bell(t,2.51,.10)+30*bell(t,3.46,.12)+21*bell(t,3.97,.11)-32*smooth(4.18,4.43,t)+18*smooth(4.53,5.08,t);
   phase+=2*PI*(rev+1.4*Math.sin(t*7.4))/hz;
   const motor=Math.sin(phase)*.34+Math.sin(phase*2+.23*Math.sin(t*8))*.30+Math.sin(phase*3)*.17+Math.sin(phase*4.5)*.09+Math.sin(phase*6)*.06;
   rumble+=(motor-rumble)*(.024+.13*near);
   const vol=(.004+.18*near+.039*tail+.028*smooth(.2,3.96,t)*(1-smooth(4.2,4.8,t)))*(1-smooth(5.2,7,t)),pan=.77*(smooth(4.0,4.54,t)*2-1);
   const tire=(grit-low)*(.078*bell(t,4.3,.28)+.021*tail)*(1+.18*Math.sin(t*36));
   const wind=air*(.062+.035*Math.sin(t*.73)**2)+low*(.003+.10*bell(t,4.47,.26));
   left[i]=(rumble*vol+tire)*(1-pan*.44)+wind;
   right[i]=(rumble*vol+tire)*(1+pan*.44)+wind*.87;
  }return [left,right];
 }
 let tracks;
 function prepare(){return tracks??=( {bed:synth(21),click:synth(.13,true)} )}
 function play(data,when,offset=0){const buffer=ac.createBuffer(2,data[0].length,48000);data.forEach((v,k)=>buffer.copyToChannel(v,k));const src=ac.createBufferSource();src.buffer=buffer;src.connect(ac.destination);src.start(when,Math.min(offset,buffer.duration));return src}
 function enable(t){ac??=new AudioContext();ac.resume();if(!bed&&t<21){bed=play(prepare().bed,0,t)}}
 function reset(){if(bed){try{bed.stop()}catch{}bed=null}if(ac)enable(0)}
 return {enable,reset,fire(t){enable(t);click=play(prepare().click,0)},prepare};
})();