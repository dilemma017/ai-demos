// Mean absolute luma change at 256 x 144, consecutive decoded frames.
const fs=require('node:fs'),path=require('node:path');
const a=fs.readFileSync(path.join(__dirname,'motion.gray')),K=256*144;
if(a.length!==780*K)throw Error('Unexpected length '+a.length);
const values=[];
for(let i=1;i<780;i++){
 let sum=0;for(let j=i*K;j<(i+1)*K;j++)sum+=Math.abs(a[j]-a[j-K]);
 values.push({frame:i,sec:i/60,mad:sum/K});
}
const sorted=values.slice().sort((a,b)=>a.mad-b.mad);
console.log('Consecutive frame distances', sorted[0],sorted[389],sorted.at(-1));
console.log('Identical pairs',values.filter(v=>!v.mad).length);
fs.writeFileSync(path.join(__dirname,'motion.csv'),'frame,sec,meanAbsLumaChange\n'+values.map(v=>[v.frame,v.sec.toFixed(5),v.mad.toFixed(6)].join(',')).join('\n'));
if(!sorted[0].mad)throw Error('Repeated frame detected');
