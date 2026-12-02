@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 24 and run this file again. & pause & exit /b 1)
start "" /min cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
node --env-file-if-exists=.env server/local.cjs
pause
