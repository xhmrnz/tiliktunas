@echo off
setlocal
title TilikTunas
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Pasang Node.js 22.13 atau lebih baru terlebih dahulu.
 pause
 exit /b 1
)
set "PERLU_INSTAL="
if not exist "node_modules\three\build\three.module.js" set "PERLU_INSTAL=1"
if not exist "node_modules\@techstark\opencv-js\dist\opencv.js" set "PERLU_INSTAL=1"
if defined PERLU_INSTAL call npm install --no-fund --no-audit --fetch-retries=1
echo Buka alamat yang muncul di bawah ini di browser. Tekan Ctrl+C untuk berhenti.
node server.js
pause
