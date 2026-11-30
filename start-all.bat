@echo off
echo ===================================================
echo Launching Boli - Multilingual Voice Smart Khata
echo ===================================================
start "Boli Backend (Spring Boot)" cmd /k "%~dp0run-backend.bat"
timeout /t 6 /nobreak
start "Boli Frontend (React Vite)" cmd /k "%~dp0run-frontend.bat"
timeout /t 3 /nobreak
start http://localhost:5173
echo ===================================================
echo Boli application has been launched!
echo Backend:  http://localhost:8080
echo Frontend: http://localhost:5173
echo ===================================================
