param([string]$mode='test',[string]$times='0,3.8,5.6,7,9,11.9',[int]$width=1280)
$ErrorActionPreference='Stop'
$refs=@('System.Drawing.Common','System.Drawing.Primitives','System.Private.Windows.Core','System.Private.Windows.GdiPlus','System.Windows.Extensions','System.Threading.Tasks.Parallel','System.Diagnostics.Process','System.ComponentModel.Primitives','System.Numerics.Vectors','System.Memory','System.Collections','System.Console','System.Linq','System.Runtime.InteropServices','System.Threading','System.IO.Pipes','System.ObjectModel')
Add-Type -Path "$PSScriptRoot/Film.cs" -ReferencedAssemblies $refs -CompilerOptions '/optimize','/unsafe','/nowarn:CA1416'
[Film]::Run($PSScriptRoot,$mode,$times,$width)

if($mode -eq "film"){& "$PSScriptRoot/colour.ps1"}
