// Local verification. All inspection material is derived from the muxed movie.
const fs=require('fs'),cp=require('child_process'),crypto=require('crypto'),assert=require('assert');
const path = require('node:path');
const out = path.resolve(__dirname, '../out');
fs.mkdirSync(out, { recursive: true });
process.chdir(out);
const movie='The Last Umbrella.mp4';
const run=(exe,args)=>{let r=cp.spawnSync(process.env[exe.toUpperCase() + '_PATH'] || exe,args,{maxBuffer:98*1024*1024});if(r.status!==0)throw Error(r.error||r.stderr.toString());return r};
let report=JSON.parse(run("ffprobe",['-v','error','-show_entries','format=duration,size,bit_rate:stream=index,codec_name,width,height,pix_fmt,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,nb_frames,duration,bit_rate,sample_rate,channels','-of','json',movie]).stdout);
let v=report.streams[0],audio=report.streams[1];
assert(v.width===3840&&v.height===2160&&v.nb_frames==='840'&&v.avg_frame_rate==='60/1'&&v.codec_name==='h264'&&v.pix_fmt==='yuv420p'&&v.color_space==='bt709'&&v.color_transfer==='bt709'&&v.color_primaries==='bt709'&&audio.channels===2);
report.sha256=crypto.createHash('sha256').update(fs.readFileSync(movie)).digest('hex');
const ff=(...args)=>run('ffmpeg',['-hide_banner','-nostats','-threads','2','-i',movie,'-filter_threads','1',...args]);
let meter=ff('-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-').stderr.toString().split('Summary:').at(-1);
report.meter=meter.split('[out#')[0].trim();
let e=fs.readFileSync('contacts.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(Number)).sort((a,b)=>a[2]-b[2]),reached=new Set([0]);
assert.strictEqual(e.length,571);
for(let [receiver,source,f,col,x,d,r] of e){assert(reached.has(source)&&!reached.has(receiver)&&d<r*1.065);reached.add(receiver)}
report.contacts={total:e.length,connected:reached.size,firstFrame:e[0][2],lastFrame:e.at(-1)[2],maxDistanceRatio:Math.max(...e.map(row=>row[5]/row[6]))};
const pixels=ff('-an','-vf','scale=320:180:flags=area,format=gray','-threads','1','-f','rawvideo','-').stdout;
const n=320*180;assert(pixels.length===n*840);
let changes=[],hashes=new Set();
for(let k=0;k<840;k++){
 const image=pixels.subarray(k*n,(k+1)*n);
 hashes.add(crypto.createHash('sha256').update(image).digest('hex'));
 if(k===0)continue;
 let diff=0;for(let i=0;i<n;i++)diff+=Math.abs(image[i]-pixels[(k-1)*n+i]);
 changes.push(diff/n);
}
report.motion={uniqueGrayFrames:hashes.size,minMeanDelta:Math.min(...changes),maxMeanDelta:Math.max(...changes),largestChangeAt:1+changes.indexOf(Math.max(...changes))};
assert(hashes.size===840);
let ids=[0,56,68,147,332,424,512,546,600,666,747,839];
ff('-an','-vf','select='+ids.map(n=>'eq(n\\,'+n+')').join('+')+',scale=640:360,tile=3x4','-frames:v','1','-threads','1','-y','proof.png');
run('ffmpeg',['-v','error','-ss','0.816667','-threads','2','-i',movie,'-vf','crop=1360:1010:1140:676','-an','-frames:v','1','-threads','1','-y','detail.png']);
ff('-vn','-ar','24000','-ac','1','-b:a','56k','-y','listen.mp3');
fs.writeFileSync('measurements.json',JSON.stringify(report,null,2));console.log(report);
