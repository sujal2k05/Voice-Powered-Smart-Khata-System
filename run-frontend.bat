@echo off
echo ===================================================
echo Starting Boli React Frontend (Vite)
echo URL: http://localhost:5173
echo ===================================================
cd /d "%~dp0frontend"
npm run dev -- --host 0.0.0.0 --port 5173
pause
