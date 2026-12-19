$ErrorActionPreference='Stop'
$d=$PSScriptRoot
$movie=Join-Path $d 'Blackwater-Bloom.mp4'
function Invoke-BloomCheck([string[]]$List){
 & ffmpeg @List
 if($LASTEXITCODE){throw "FFmpeg failed"}
}
$meta=& ffprobe -v error -show_entries 'format=duration,size,bit_rate:stream=index,codec_name,width,height,avg_frame_rate,r_frame_rate,nb_frames,duration,pix_fmt,color_range,color_space,color_transfer,color_primaries,sample_rate,channels,bit_rate' -of json $movie
$meta | Set-Content -Encoding utf8 "$d/probe.json"
$meta
$v=($meta | ConvertFrom-Json).streams[0]
if($v.nb_frames -ne 780 -or $v.width -ne 3840 -or $v.height -ne 2160 -or $v.avg_frame_rate -ne '60/1' -or $v.pix_fmt -ne 'yuv420p' -or $v.color_space -ne 'bt709' -or $v.color_transfer -ne 'bt709' -or $v.color_primaries -ne 'bt709' -or $v.codec_name -ne 'h264'){throw 'Video mismatch'}
Invoke-BloomCheck @('-hide_banner','-nostats','-i',$movie,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-')
Invoke-BloomCheck @('-loglevel','error','-y','-i',$movie,'-vn','-ac','1','-ar','24000','-c:a','pcm_s16le',"$d/listen.wav")
# A single decode checks all frames, with two close looks at the full native detail.
$filter="[0:v]split=4[wide][close][detail][motion];[wide]select='eq(n,0)+eq(n,60)+eq(n,155)+eq(n,228)+eq(n,302)+eq(n,370)+eq(n,442)+eq(n,510)+eq(n,574)+eq(n,640)+eq(n,707)+eq(n,779)',scale=640:360:flags=lanczos,tile=3x4[board];[close]select='eq(n,178)',crop=1152:762:1456:518[cap];[detail]select='eq(n,724)',crop=1152:762:1960:118[iris];[motion]scale=256:144:flags=area,format=gray[scan]"
Invoke-BloomCheck @('-hide_banner','-loglevel','error','-xerror','-y','-threads','2','-i',$movie,'-filter_complex_threads','1','-filter_complex',$filter,'-map','[board]','-threads','1','-frames:v','1',"$d/story.png",'-map','[cap]','-threads','1','-frames:v','1',"$d/cap.png",'-map','[iris]','-threads','1','-frames:v','1',"$d/iris.png",'-map','[scan]','-f','rawvideo',"$d/motion.gray")
& node "$d/scan.cjs"
if($LASTEXITCODE){throw "Motion check failed"}
Get-FileHash -Algorithm SHA256 $movie | Format-List
