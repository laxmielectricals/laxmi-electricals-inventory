@echo off
setlocal
title Laxmi Electricals - Inventory & Billing Portal
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
  echo ============================================================
  echo  Node.js is NOT installed on this Windows PC!
  echo  Please download and install Node.js LTS from:
  echo  https://nodejs.org/
  echo ============================================================
  start https://nodejs.org/
  pause
  exit /b 1
)

echo ============================================================
echo   Laxmi Electricals - Inventory ^& Billing Portal
echo   Keep this window open while using the software.
echo   Local URL: http://localhost:3456
echo ============================================================
echo.

set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"

if exist "%CHROME%" (
  start "" cmd /c "timeout /t 2 /nobreak >nul && "%CHROME%" --app=http://localhost:3456"
) else if exist "%EDGE%" (
  start "" cmd /c "timeout /t 2 /nobreak >nul && "%EDGE%" --app=http://localhost:3456"
) else (
  start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:3456"
)

node server.js
pause
