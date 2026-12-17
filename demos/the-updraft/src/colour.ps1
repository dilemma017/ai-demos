# Signal the BT.709 matrix, transfer and primaries in both H.264 VUI and MP4.
$ErrorActionPreference='Stop'
$base=$PSScriptRoot
$file="$base/The-Updraft.mp4"
$temp="$base/colour.tmp.mp4"
[string[]]$ffArgs = @('-n','-loglevel','error','-i',$file,'-map','0','-c','copy','-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1','-color_primaries:v','bt709','-color_trc:v','bt709','-colorspace:v','bt709','-movflags','+faststart+write_colr',$temp)
& ffmpeg.exe @ffArgs
if($LASTEXITCODE){throw 'FFmpeg failed'}
$metadata=(& ffprobe.exe -v error -show_streams -of json $temp|ConvertFrom-Json).streams
if($metadata[0].color_transfer -ne 'bt709' -or $metadata[0].color_primaries -ne 'bt709' -or $metadata[0].color_space -ne 'bt709' -or $metadata[0].nb_frames -ne 720 -or [double]$metadata[1].duration -ne 12){throw 'Unexpected remux'}
[System.IO.File]::Move((Resolve-Path $temp).Path,(Resolve-Path $file).Path,$true)
