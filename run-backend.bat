@echo off
echo ===================================================
echo Starting Boli Spring Boot Backend (Java 21)
echo Port: 8080 | MySQL Port: 3307 | DB: boli_db
echo ===================================================
cd /d "%~dp0backend"
where mvn >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    mvn spring-boot:run
) else if exist "C:\Users\sujal\.m2\wrapper\dists\apache-maven-3.9.11\03d7e36a140982eea48e22c1dcac01d8862b2550b2939e09a0809bbc5182a5bc\bin\mvn.cmd" (
    "C:\Users\sujal\.m2\wrapper\dists\apache-maven-3.9.11\03d7e36a140982eea48e22c1dcac01d8862b2550b2939e09a0809bbc5182a5bc\bin\mvn.cmd" spring-boot:run
) else (
    echo [ERROR] Maven not found. Please ensure 'mvn' is installed and added to your PATH.
    pause
)
