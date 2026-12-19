@echo off
setlocal

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 24+ not found.
  echo Install Node.js 24+ and add it to PATH, then run this file again.
  pause
  exit /b 1
)

node "%~dp0scripts\start.mjs"
set "EXIT_CODE=%errorlevel%"
pause
exit /b %EXIT_CODE%
