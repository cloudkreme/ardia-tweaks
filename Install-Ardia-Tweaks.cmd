@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "cli=%LOCALAPPDATA%\Ardia\bin\ardia.exe"
set "root=%USERPROFILE%\.config\ardia"
if defined ARDIA_DATA_DIR set "root=%ARDIA_DATA_DIR%\config"
set "src=%~dp0tweaks-for-ardia"
set "prev=%root%\plugins\tweaks-for-ardia"
set "backup=%root%\tweaks-backups\%RANDOM%-%RANDOM%"
set "theme=%root%\themes\graphite-night.json"
if not exist "%cli%" goto error
if not exist "%src%\settings.js" goto error
if not exist "%src%\updates.js" goto error
if not exist "%~dp0graphite-night.json" goto error
"%cli%" plugins check "%src%" || goto error
"%cli%" theme check "%~dp0graphite-night.json" || goto error
if exist "%backup%" goto error
mkdir "%backup%" || goto error
echo Backup folder: "%backup%"
if exist "%root%\config.json" (
  copy /b "%root%\config.json" "%backup%\config.json" >nul || goto error
)
if not exist "%root%\themes" mkdir "%root%\themes"
if not exist "%theme%" (
  copy /b /-y "%~dp0graphite-night.json" "%theme%" >nul || goto error
)
"%cli%" theme check "%theme%" || goto error
if exist "%prev%" (
  xcopy "%prev%\*" "%backup%\tweaks-for-ardia\" /E /I /H /Y >nul || goto error
  "%cli%" plugins install "%src%" --force || goto error
) else (
  "%cli%" plugins install "%src%" || goto error
)
if not exist "%root%\config.json" echo {}>"%root%\config.json"
"%cli%" theme use graphite-night || goto error
"%cli%" config set appearance dark || goto error
"%cli%" config get sidebarTextSize >nul 2>&1
if errorlevel 1 "%cli%" config set sidebarTextSize 12 || goto error
echo Graphite Night selected. Approve Tweaks for Ardia in Settings - Plugins.
echo Open Settings - Appearance - Tweaks.
"%cli%" plugins enable tweaks-for-ardia
if errorlevel 1 echo Enable the plugin manually in Ardia.
pause
exit /b 0
:error
echo Installation stopped. Extract all files and enable Ardia Command Line.
echo If needed, restore your saved files from "%backup%".
pause
exit /b 1
