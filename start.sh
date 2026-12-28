#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

echo "============================================"
echo "  ThumbX Desktop Thumbnail Editor Launcher"
echo "============================================"

command -v python3 >/dev/null 2>&1 || { echo "[ERROR] python3 is required."; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "[ERROR] Node.js / npm is required."; exit 1; }

echo "[1/3] Checking Python dependencies..."
if ! python3 -c "import fastapi, uvicorn, multipart, PIL, numpy, rembg, onnxruntime" >/dev/null 2>&1; then
  echo "Installing missing Python packages..."
  python3 -m pip install -r backend/requirements.txt
fi

echo "[2/3] Checking Frontend dependencies..."
if [ ! -d "frontend/node_modules" ]; then
  (cd frontend && npm install)
fi

echo "[3/3] Starting ThumbX..."
(cd backend && python3 -m uvicorn main:app --host 127.0.0.1 --port 8000) &
BACK_PID=$!
(cd frontend && npm run dev -- --port 5173) &
FRONT_PID=$!

trap "kill $BACK_PID $FRONT_PID 2>/dev/null || true" EXIT

sleep 3
if command -v open >/dev/null 2>&1; then
  open "http://localhost:5173"
elif command -v xdg-open >/dev/null 2>&1; then
  xdg-open "http://localhost:5173"
fi

wait
