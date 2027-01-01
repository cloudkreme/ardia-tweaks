@echo off
setlocal
set "cli=%LOCALAPPDATA%\Ardia\bin\ardia.exe"
set "src=%~dp0tweaks-for-ardia"
set "prev=%USERPROFILE%\.config\ardia\plugins\tweaks-for-ardia"
set "backup=%USERPROFILE%\.config\ardia\ink-backups\tweaks-plugin-%RANDOM%-%RANDOM%"
if not exist "%cli%" goto error
if not exist "%src%\settings.js" goto error
if not exist "%src%\model.js" goto error
"%cli%" plugins check "%src%"
if errorlevel 1 goto error
if not exist "%prev%" goto first
if exist "%backup%" goto error
echo Backing up the old plugin to "%backup%"
xcopy "%prev%\*" "%backup%\" /E /I /H /Y >nul
if errorlevel 1 goto error
"%cli%" plugins install "%src%" --force
if errorlevel 1 goto error
goto installed
:first
"%cli%" plugins install "%src%"
if errorlevel 1 goto error
:installed
echo Open Settings - Plugins and enable Tweaks for Ardia if needed.
echo Then paste this address into Ardia:
echo ardia://plugin/tweaks-for-ardia/settings
"%cli%" plugins enable tweaks-for-ardia
pause
exit /b 0
:error
echo Installation stopped. Extract the entire ZIP, enable Ardia Command Line and retry.
pause
exit /b 1
