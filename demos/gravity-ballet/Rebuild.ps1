param([ValidateSet('Preview','Score','Film','Check')][string]$Mode='Preview')
$ErrorActionPreference='Stop'
$src=Join-Path $PSScriptRoot 'src'
$out=Join-Path $PSScriptRoot 'out'
$movie=Join-Path $out 'Gravity-Ballet.mp4'
function Invoke-BalletCommand([string]$App,[string[]]$Params) {
    & $App @Params
    if ($LASTEXITCODE -ne 0) { throw "$App failed with exit code $LASTEXITCODE" }
}
if ($Mode -eq 'Check') {
    $target=Join-Path $PSScriptRoot 'gravity-ballet.mp4'
    Invoke-BalletCommand 'ffprobe' @('-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,sample_rate,channels','-of','json',$target)
    Get-FileHash -LiteralPath $target -Algorithm SHA256
    return
}
if ($Mode -eq 'Film' -and (Test-Path -LiteralPath $movie)) { throw 'Preserve the previous out/Gravity-Ballet.mp4 before rendering again.' }
New-Item -ItemType Directory -Force -Path $out | Out-Null
if ($Mode -ne 'Score') {
    $exe=Join-Path $out 'Ballet.exe'
    $compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    $options=@('/nologo','/optimize+','/platform:x64',"/out:$exe")
    foreach ($file in 'Ballet.cs','Silk.cs','Stage.cs','Film.cs') { $options+=Join-Path $src $file }
    Invoke-BalletCommand $compiler $options
    if ($Mode -eq 'Preview') {
        Invoke-BalletCommand $exe @('960','0','151','257','300','395','521','652','719')
        return
    }
}
Invoke-BalletCommand 'node' @((Join-Path $src 'Score.cjs'))
if ($Mode -eq 'Film') { Invoke-BalletCommand $exe @('film') }
