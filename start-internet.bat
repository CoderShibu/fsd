@echo off
echo ========================================
echo   FSD App - Internet Access Setup
echo ========================================
echo.

REM Check if ngrok is installed
where ngrok >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Ngrok is not installed!
    echo.
    echo Please install ngrok:
    echo 1. Download from: https://ngrok.com/download
    echo 2. Extract ngrok.exe to this folder, OR
    echo 3. Add ngrok to your PATH
    echo.
    echo After installing, run this script again.
    echo.
    pause
    exit /b 1
)

echo [INFO] Ngrok found! Starting application...
echo.

REM Step 1: Start Backend Server
echo [1/5] Starting Backend Server (port 5000)...
start "FSD Backend" cmd /k "title FSD Backend && npm run server"
timeout /t 3 /nobreak >nul

REM Step 2: Start Frontend Server
echo [2/5] Starting Frontend Server (port 8080)...
start "FSD Frontend" cmd /k "title FSD Frontend && npm run dev"
timeout /t 8 /nobreak >nul

REM Step 3: Start Backend Ngrok Tunnel
echo [3/5] Starting Backend Ngrok Tunnel...
start "Ngrok Backend" cmd /k "title Ngrok Backend - Port 5000 && ngrok http 5000"
timeout /t 3 /nobreak >nul

REM Step 4: Start Frontend Ngrok Tunnel
echo [4/5] Starting Frontend Ngrok Tunnel...
start "Ngrok Frontend" cmd /k "title Ngrok Frontend - Port 8080 && ngrok http 8080"
timeout /t 3 /nobreak >nul

echo [5/5] Setup Complete!
echo.
echo ========================================
echo   IMPORTANT: Next Steps
echo ========================================
echo.
echo 1. Check the "Ngrok Backend" window
echo    - Look for "Forwarding" line
echo    - Copy the HTTPS URL (e.g., https://abc123.ngrok-free.app)
echo.
echo 2. Update .env file:
echo    - Add this line: VITE_API_BASE_URL=https://YOUR_BACKEND_URL/api
echo    - Replace YOUR_BACKEND_URL with the ngrok backend URL
echo.
echo 3. Restart Frontend:
echo    - Close the "FSD Frontend" window
echo    - Run: npm run dev
echo    OR just wait - Vite will auto-reload
echo.
echo 4. Check the "Ngrok Frontend" window
echo    - Copy the HTTPS URL (e.g., https://xyz789.ngrok-free.app)
echo    - This is the URL to share with others!
echo.
echo 5. Share the Frontend URL with anyone on any network!
echo.
echo ========================================
echo   Tips:
echo ========================================
echo - Free ngrok URLs change when you restart
echo - For permanent URLs, upgrade ngrok plan
echo - Make sure MongoDB Atlas is configured (not local MongoDB)
echo - Check INTERNET_ACCESS.md for more details
echo.
echo Press any key to close this window...
pause >nul

