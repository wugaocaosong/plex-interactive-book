@echo off
setlocal
cd /d "%~dp0"
if not exist "web\.vitepress\dist\index.html" (
  setlocal
  set "PATH=%CD%\.venv\Scripts;%PATH%"
  set "PYTHONUTF8=1"
  call npm run build
  if errorlevel 1 goto failed
  endlocal
)
echo http://127.0.0.1:5194/
node scripts\pid-local\start.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
echo Failed to start. See scripts\pid-local\README.md
pause
exit /b 1
