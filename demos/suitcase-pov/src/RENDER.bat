@echo off
setlocal EnableExtensions EnableDelayedExpansion
title Suitcase POV - render
cd /d "%~dp0"
echo.
echo  SUITCASE POV  -  1920x1080, 30 fps, 630 frames
echo  You can close this window any time. Start it again and it continues where it stopped.
echo.

rem ---------- 1. find Blender 4.1 or newer
set "BLENDER="
if defined BLENDER_EXE if exist "%BLENDER_EXE%" set "BLENDER=%BLENDER_EXE%"
if not defined BLENDER for %%V in (5.3 5.2 5.1 5.0 4.5 4.4 4.3 4.2 4.1) do (
  if not defined BLENDER if exist "%ProgramFiles%\Blender Foundation\Blender %%V\blender.exe" set "BLENDER=%ProgramFiles%\Blender Foundation\Blender %%V\blender.exe"
)
if not defined BLENDER for %%D in (C D E F G) do (
  if not defined BLENDER if exist "%%D:\SteamLibrary\steamapps\common\Blender\blender.exe" set "BLENDER=%%D:\SteamLibrary\steamapps\common\Blender\blender.exe"
)
if not defined BLENDER if exist "%ProgramFiles(x86)%\Steam\steamapps\common\Blender\blender.exe" set "BLENDER=%ProgramFiles(x86)%\Steam\steamapps\common\Blender\blender.exe"
if not defined BLENDER for /f "delims=" %%P in ('where blender.exe 2^>nul') do if not defined BLENDER set "BLENDER=%%P"
if not defined BLENDER (
  echo  Blender was not found in the usual places.
  echo  Drag blender.exe into this window, then press Enter:
  set /p "BLENDER= > "
  set "BLENDER=!BLENDER:"=!"
)
if not exist "!BLENDER!" (
  echo.
  echo  ERROR: blender.exe not found. Install Blender 4.1 or newer and start this file again.
  goto fail
)
echo  Blender: !BLENDER!

rem ---------- 2. find ffmpeg
set "FF="
for /f "delims=" %%P in ('where ffmpeg.exe 2^>nul') do if not defined FF set "FF=%%P"
if defined FF (echo  ffmpeg:  !FF!) else (echo  ffmpeg:  NOT FOUND - the frames will still be rendered, the MP4 comes later.)
echo.

rem ---------- 3. render (finished frames are skipped)
"!BLENDER!" -b --factory-startup --python-exit-code 3 -P "%~dp0scene\render.py" -- --w 1920 --spp 192 --limit 15 --out "%~dp0frames"
if errorlevel 1 (
  echo.
  echo  The render stopped before the end. Start RENDER.bat again to continue.
  goto fail
)
if not exist "%~dp0frames\0629.jpg" (
  echo.
  echo  Some frames are missing. Start RENDER.bat again to continue.
  goto fail
)

rem ---------- 4. frames + sound = MP4
if not defined FF (
  echo  All frames are ready, but ffmpeg is missing. Put ffmpeg on PATH and start this file again.
  goto fail
)
"!FF!" -hide_banner -loglevel warning -stats -y -framerate 30 -start_number 0 -i "%~dp0frames\%%04d.jpg" -i "%~dp0suitcase_sound.wav" -vf "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:v libx264 -preset slow -crf 16 -c:a aac -b:a 192k -shortest -movflags +faststart "%~dp0suitcase_pov.tmp.mp4"
if errorlevel 1 (
  echo  ERROR: ffmpeg could not make the video.
  goto fail
)
move /y "%~dp0suitcase_pov.tmp.mp4" "%~dp0suitcase_pov.mp4" >nul
echo.
echo  DONE:  %~dp0suitcase_pov.mp4
echo.
pause
exit /b 0

:fail
echo.
pause
exit /b 1
