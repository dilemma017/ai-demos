const cp=require("child_process"),fs=require("fs");
const path = require('node:path');
const out = path.resolve(__dirname, '../out');
fs.mkdirSync(out, { recursive: true });
process.chdir(out);

const output="The Last Umbrella.mp4";
if(fs.existsSync(output))throw Error("Preserve the previous movie. Choose an empty output folder.");
const ff=cp.spawn(process.env.FFMPEG_PATH || "ffmpeg",[
 "-hide_banner","-nostats","-loglevel","warning","-threads","1","-f","rawvideo","-pix_fmt","bgra","-video_size","3840x2160","-framerate","60","-i","pipe:0",
 "-f","f32le","-ar","48000","-ac","2","-i","score.f32",
 "-filter_threads","1","-vf","scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+bilinear,format=yuv420p",
 "-c:v","libx264","-preset","veryfast","-crf","16","-threads","3","-maxrate","68M","-bufsize","104M","-g","120","-profile:v","high","-level:v","5.2",
 "-colorspace","bt709","-color_trc","bt709","-color_primaries","bt709","-color_range","tv",
 "-af","volume=-6.7dB","-c:a","aac","-b:a","224k","-movflags","+faststart","-n",output
],{stdio:['pipe','inherit','inherit']});
const scene=cp.spawn(path.join(out,'Film.exe'),['film'],{stdio:['ignore','pipe','inherit']});
scene.stdout.pipe(ff.stdin);
scene.on('exit',c=>{if(c!==0){console.error("Animation failed",c);process.exitCode=1}});
ff.stdin.on('error',e=>{console.error(e);scene.kill();process.exitCode=1});
ff.on('close',c=>{if(c!==0){scene.kill();process.exitCode=1}else {require("./colour.cjs");console.log(output,fs.statSync(output).size)}});
