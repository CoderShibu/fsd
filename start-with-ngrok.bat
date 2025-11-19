@echo off
echo ========================================
echo   FSD App - Start with Ngrok Tunnel
echo ========================================
echo.

REM Check if ngrok is installed
where ngrok >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Ngrok is not installed or not in PATH
    echo.
    echo Please install ngrok:
    echo 1. Download from: https://ngrok.com/download
    echo 2. Extract ngrok.exe to a folder
    echo 3. Add that folder to your PATH, or
    echo 4. Place ngrok.exe in this directory
    echo.
    pause
    exit /b 1
)

echo [1/4] Starting Backend Server...
start "FSD Backend" cmd /k "npm run server"

echo [2/4] Waiting for backend to start...
timeout /t 5 /nobreak >nul

echo [3/4] Starting Frontend Server...
start "FSD Frontend" cmd /k "npm run dev"

echo [4/4] Waiting for frontend to start...
timeout /t 10 /nobreak >nul

echo.
echo ========================================
echo   Starting Ngrok Tunnels
echo ========================================
echo.
echo Backend tunnel (port 5000)...
start "Ngrok Backend" cmd /k "ngrok http 5000"

echo Frontend tunnel (port 8080)...
start "Ngrok Frontend" cmd /k "ngrok http 8080"

echo.
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Check the ngrok windows for your public URLs
echo 2. Copy the backend URL (e.g., https://abc123.ngrok-free.app)
echo 3. Update .env file: VITE_API_BASE_URL=https://abc123.ngrok-free.app/api
echo 4. Restart frontend (or it will auto-reload)
echo 5. Share the frontend ngrok URL with others!
echo.
echo Press any key to exit...
pause >nul

