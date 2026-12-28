@echo off
setlocal enabledelayedexpansion
title ThumbX - Desktop Thumbnail Editor Launcher
cd /d "%~dp0"

echo ============================================
echo   ThumbX Desktop Thumbnail Editor Launcher
echo ============================================

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 3 is not installed or not in PATH.
    echo Download Python from https://www.python.org/downloads/
    pause
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js / npm is not installed or not in PATH.
    echo Download Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/3] Checking Python dependencies...
python -c "import fastapi, uvicorn, multipart, PIL, numpy, rembg, onnxruntime" >nul 2>&1
if errorlevel 1 (
    echo Installing missing Python packages...
    python -m pip install -r backend\requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies.
        pause
        exit /b 1
    )
) else (
    echo Python dependencies OK.
)

echo [2/3] Checking Frontend dependencies...
if not exist "frontend\node_modules" (
    echo Installing npm packages...
    pushd frontend
    call npm install
    popd
    if errorlevel 1 (
        echo [ERROR] Failed to install npm dependencies.
        pause
        exit /b 1
    )
) else (
    echo Frontend dependencies OK.
)

echo [3/3] Starting ThumbX Backend and Desktop UI...
start "ThumbX Backend" cmd /k "cd /d "%~dp0backend" && python -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "ThumbX Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --port 5173"

timeout /t 3 /nobreak >nul

:: Launch as a standalone desktop app window using Edge or Chrome if available
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5173
) else if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:5173
) else (
    start http://localhost:5173
)
