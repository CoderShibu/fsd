#!/bin/bash

echo "========================================"
echo "  FSD App - Start with Ngrok Tunnel"
echo "========================================"
echo ""

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo "[ERROR] Ngrok is not installed"
    echo ""
    echo "Please install ngrok:"
    echo "  Mac: brew install ngrok"
    echo "  Linux: Download from https://ngrok.com/download"
    echo ""
    exit 1
fi

echo "[1/4] Starting Backend Server..."
npm run server &
BACKEND_PID=$!

echo "[2/4] Waiting for backend to start..."
sleep 5

echo "[3/4] Starting Frontend Server..."
npm run dev &
FRONTEND_PID=$!

echo "[4/4] Waiting for frontend to start..."
sleep 10

echo ""
echo "========================================"
echo "  Starting Ngrok Tunnels"
echo "========================================"
echo ""
echo "Backend tunnel (port 5000)..."
ngrok http 5000 &
NGROK_BACKEND_PID=$!

echo "Frontend tunnel (port 8080)..."
ngrok http 8080 &
NGROK_FRONTEND_PID=$!

echo ""
echo "========================================"
echo "  Setup Complete!"
echo "========================================"
echo ""
echo "Next steps:"
echo "1. Check ngrok dashboard: http://localhost:4040"
echo "2. Copy the backend URL (e.g., https://abc123.ngrok-free.app)"
echo "3. Update .env file: VITE_API_BASE_URL=https://abc123.ngrok-free.app/api"
echo "4. Restart frontend or it will auto-reload"
echo "5. Share the frontend ngrok URL with others!"
echo ""
echo "Press Ctrl+C to stop all services..."

# Wait for user interrupt
trap "kill $BACKEND_PID $FRONTEND_PID $NGROK_BACKEND_PID $NGROK_FRONTEND_PID 2>/dev/null; exit" INT
wait

