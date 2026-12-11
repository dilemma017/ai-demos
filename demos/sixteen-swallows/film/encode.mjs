import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const dir=path.dirname(fileURLToPath(import.meta.url));
const ff=process.env.FFMPEG_BIN || 'ffmpeg';
const ffmpeg=args=>{const r=spawnSync(ff,['-hide_banner','-nostats','-y',...args],{cwd:dir,maxBuffer:40*1024*1024,windowsHide:true});if(r.status!==0)throw Error(r.stderr.toString().slice(-1800));return r.stdout;};
const font='C\\:/Windows/Fonts/segoeui.ttf',bold='C\\:/Windows/Fonts/segoeuib.ttf';
const text=(label,x,y,size,color,face)=>"drawtext=fontfile='"+face+"':text='"+label+"':x="+x+":y="+y+":fontsize="+size+":fontcolor="+color;
const tally={elapsedSeconds:1438, estimate:8.98, revisions:5};
const seconds=Math.round(tally.elapsedSeconds);
const header=[
 'drawbox=x=20:y=16:w=692:h=155:color=0x142323@0.90:t=fill',
 'drawbox=x=20:y=169:w=692:h=2:color=0x927c54@0.7:t=fill',
 text('GPT 6.2 Astra',39,22,50,'0xffffff',bold),text('≈ $'+tally.estimate.toFixed(2)+'*',438,24,48,'0xA1E2B1',bold),
 text(Math.floor(seconds/60)+'m '+seconds%60+'s   ·   '+tally.revisions+' revisions',39,80,40,'0xDFE3DA',font),
 text('* Original two cuts · measured model tokens',40,134,25,'0xE2E6DC',font)].join(',');
const graph='scale=in_range=auto:out_range=tv:out_color_matrix=bt709,'+header;
ffmpeg(['-i','corrected-picture.mp4','-i','soundtrack.m4a','-vf',graph,'-map','0:v','-map','1:a','-c:a','copy','-c:v','libx264','-preset','medium','-b:v','7000k','-maxrate','8000k','-bufsize','12000k','-g','120','-r','60','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p','-movflags','+faststart','gallery-rebuilt.mp4']);
