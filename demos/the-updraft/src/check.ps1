$ErrorActionPreference='Stop'
$d=$PSScriptRoot
$file="$d/The-Updraft.mp4"
function Invoke-UpdraftCheck([string[]]$Items){
 [string[]]$ffArgs = (@('-hide_banner','-y','-loglevel','error','-xerror','-filter_threads','2','-threads','2')+$Items)
& ffmpeg.exe @ffArgs
if($LASTEXITCODE){throw 'FFmpeg failed'}
}
$info=& ffprobe.exe -v error -show_streams -show_format -of json "$file"
if($LASTEXITCODE){throw 'ffprobe failed'}
$info | Set-Content -Encoding utf8 "$d/probe.json"
$obj=$info|ConvertFrom-Json
$v=$obj.streams[0]
$a=$obj.streams[1]
$v|Select-Object codec_name,width,height,pix_fmt,color_space,color_transfer,color_primaries,r_frame_rate,avg_frame_rate,nb_frames,duration,bit_rate|Format-List
$a|Select-Object codec_name,channels,sample_rate,bit_rate,duration|Format-List
if($v.nb_frames -ne 720 -or $v.width -ne 3840 -or $v.height -ne 2160 -or $v.avg_frame_rate -ne '60/1' -or $v.codec_name -ne 'h264' -or $v.pix_fmt -ne 'yuv420p' -or $v.color_space -ne 'bt709' -or $v.color_transfer -ne 'bt709' -or $v.color_primaries -ne 'bt709' -or $a.codec_name -ne 'aac'){throw 'Stream mismatch'}
Invoke-UpdraftCheck @('-loglevel','info','-nostats','-i',$file,'-vn','-af','ebur128=peak=true:framelog=verbose','-f','null','-') 2>&1 | ForEach-Object {"$_"} | Set-Content -Encoding utf8 "$d/audio-check.txt"
Get-Content "$d/audio-check.txt" -Tail 16
Invoke-UpdraftCheck @('-i',$file,'-an','-vf','scale=384:216:flags=area','-fps_mode','passthrough','-threads','2','-f','framemd5',"$d/motion.txt")
$frames=@(Get-Content "$d/motion.txt" | Where-Object {$_ -match '^0,'})
$hashes= @($frames | ForEach-Object {($_ -split ',')[-1]} | Sort-Object -Unique)
"Decoded $($frames.Count) frames. Distinct 384x216 images $($hashes.Count)."
if($frames.Count -ne 720 -or $hashes.Count -ne 720){throw 'Review timing'}
for($i=0;$i -lt 720;$i++){if([int]($frames[$i] -split ',')[2] -ne $i){throw "Unexpected PTS at $i"}}
Invoke-UpdraftCheck @('-i',$file,'-an','-vf','select=eq(n\,0)+eq(n\,123)+eq(n\,229)+eq(n\,310)+eq(n\,356)+eq(n\,411)+eq(n\,469)+eq(n\,534)+eq(n\,620)+eq(n\,719),scale=768:432,tile=2x5','-frames:v','1','-threads','2','-q:v','2',"$d/story.jpg")
Invoke-UpdraftCheck @('-ss','7.3','-i',$file,'-an','-vf','select=not(mod(n\,3)),crop=850:620:1420:357,scale=510:372,tile=3x3','-frames:v','1','-threads','2','-q:v','2',"$d/motion.jpg")
Invoke-UpdraftCheck @('-ss','2.3','-i',$file,'-an','-vf','crop=1280:880:1040:120','-frames:v','1','-threads','2','-q:v','1',"$d/detail.jpg")
Invoke-UpdraftCheck @('-i',$file,'-vn','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','64k',"$d/listen.mp3")
Get-FileHash -LiteralPath $file | Select-Object -ExpandProperty Hash
(Get-Item -LiteralPath $file).Length
