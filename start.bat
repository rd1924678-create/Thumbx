@echo off
setlocal enabledelayedexpansion
title ThumbX - Desktop Thumbnail Editor Launcher
cd /d "%~dp0"

echo ============================================
echo   ThumbX Desktop Thumbnail Editor Launcher
echo ============================================

set "PYTHON_CMD="
call :FindPython

:: 1. Check / Auto-Install Python 3 via winget (ignores fake Windows Store alias)
if "%PYTHON_CMD%"=="" (
    echo [MISSING] Real Python 3 not found. Installing Python 3.12 via winget...
    where winget >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] winget not available. Install Python 3 from https://www.python.org/downloads/
        pause
        exit /b 1
    )
    winget install --id Python.Python.3.12 -e --source winget --accept-package-agreements --accept-source-agreements
    call :RefreshPath
    call :FindPython
    if "%PYTHON_CMD%"=="" (
        echo [INFO] Python was installed. Please close and double-click start.bat again.
        pause
        exit /b 0
    )
)
echo [OK] Using Python: %PYTHON_CMD%

:: 2. Check / Auto-Install Node.js LTS via winget
where npm >nul 2>&1
if errorlevel 1 (
    echo [MISSING] Node.js / npm not found. Installing Node.js LTS via winget...
    where winget >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] winget not available. Install Node.js from https://nodejs.org/
        pause
        exit /b 1
    )
    winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    call :RefreshPath
    where npm >nul 2>&1
    if errorlevel 1 (
        echo [INFO] Node.js was installed. Please close and double-click start.bat again.
        pause
        exit /b 0
    )
)
echo [OK] Node.js / npm found.

:: 3. Check / Auto-Install Python dependencies
echo [1/3] Checking Python dependencies...
%PYTHON_CMD% -c "import fastapi, uvicorn, multipart, PIL, numpy, rembg, onnxruntime" >nul 2>&1
if errorlevel 1 (
    echo Installing Python dependencies...
    %PYTHON_CMD% -m pip install -r backend\requirements.txt
    if errorlevel 1 (
        echo [ERROR] Failed to install Python dependencies.
        pause
        exit /b 1
    )
) else (
    echo Python dependencies OK.
)

:: 4. Check / Auto-Install Frontend dependencies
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

:: 5. Start Backend & Frontend and open Desktop App Window
echo [3/3] Starting ThumbX Backend and Desktop UI...
start "ThumbX Backend" cmd /k "cd /d "%~dp0backend" && %PYTHON_CMD% -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "ThumbX Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev -- --port 5173"

timeout /t 3 /nobreak >nul

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:5173
) else if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:5173
) else (
    start http://localhost:5173
)
goto :eof

:FindPython
python -c "import sys" >nul 2>&1
if not errorlevel 1 (
    set "PYTHON_CMD=python"
    goto :eof
)
py -3 -c "import sys" >nul 2>&1
if not errorlevel 1 (
    set "PYTHON_CMD=py -3"
    goto :eof
)
if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" (
    "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" -c "import sys" >nul 2>&1
    if not errorlevel 1 (
        set "PYTHON_CMD=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
        goto :eof
    )
)
if exist "%ProgramFiles%\Python312\python.exe" (
    "%ProgramFiles%\Python312\python.exe" -c "import sys" >nul 2>&1
    if not errorlevel 1 (
        set "PYTHON_CMD=%ProgramFiles%\Python312\python.exe"
        goto :eof
    )
)
goto :eof

:RefreshPath
for /f "usebackq tokens=*" %%P in (`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"`) do set "PATH=%%P"
goto :eof
