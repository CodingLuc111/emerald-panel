@echo off
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  echo Karten-Ordner hierher ziehen oder Pfad eingeben:
  set /p ZIEL=
) else (
  set "ZIEL=%~1"
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cardkit.ps1" -Path "%ZIEL%"
echo.
pause
