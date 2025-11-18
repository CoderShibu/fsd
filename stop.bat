@echo off
echo Stopping Smart Expense Splitter servers...
echo.

REM Kill Node.js processes on ports 5000 and 8080
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000 ^| findstr LISTENING') do (
    echo Killing process on port 5000 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8080 ^| findstr LISTENING') do (
    echo Killing process on port 8080 (PID: %%a)
    taskkill /PID %%a /F >nul 2>&1
)

REM Kill all node processes (if needed)
REM taskkill /IM node.exe /F >nul 2>&1

echo.
echo Servers stopped!
pause

