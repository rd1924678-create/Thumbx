$ErrorActionPreference = "Stop"
$RepoUrl = "https://github.com/rd1924678-create/Thumbx.git"
$TargetDir = Join-Path ([Environment]::GetFolderPath("Desktop")) "Thumbx"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ThumbX End-to-End Windows Installer" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

function Refresh-EnvPath {
    $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
}

function Get-RealPython {
    foreach ($candidate in @(
        "python",
        "py",
        "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe",
        "$env:ProgramFiles\Python312\python.exe"
    )) {
        try {
            if ($candidate -eq "py") {
                $out = & py -3 -c "import sys; print(sys.executable)" 2>$null
                if ($LASTEXITCODE -eq 0 -and $out) { return $out.Trim() }
            } else {
                $out = & $candidate -c "import sys; print(sys.executable)" 2>$null
                if ($LASTEXITCODE -eq 0 -and $out) { return $out.Trim() }
            }
        } catch {}
    }
    return $null
}

function Ensure-Winget {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-Host "[ERROR] winget is unavailable. Please install Git, Python 3.12, and Node.js manually." -ForegroundColor Red
        exit 1
    }
}

# 1. Ensure Git
if (Get-Command git -ErrorAction SilentlyContinue) {
    Write-Host "[OK] Git is already installed." -ForegroundColor Green
} else {
    Ensure-Winget
    Write-Host "[INSTALLING] Git via winget..." -ForegroundColor Yellow
    winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-EnvPath
}

# 2. Ensure Real Python (skips fake Windows Store alias)
$pyExe = Get-RealPython
if (-not $pyExe) {
    Ensure-Winget
    Write-Host "[INSTALLING] Python 3.12 via winget..." -ForegroundColor Yellow
    winget install --id Python.Python.3.12 -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-EnvPath
    $pyExe = Get-RealPython
    if (-not $pyExe) {
        Write-Host "[ERROR] Python 3.12 installed but not yet on PATH. Close PowerShell, open a new one, and re-run." -ForegroundColor Red
        exit 1
    }
}
Write-Host "[OK] Using Python: $pyExe" -ForegroundColor Green

# 3. Ensure Node.js
if (Get-Command npm -ErrorAction SilentlyContinue) {
    Write-Host "[OK] Node.js / npm is already installed." -ForegroundColor Green
} else {
    Ensure-Winget
    Write-Host "[INSTALLING] Node.js LTS via winget..." -ForegroundColor Yellow
    winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-EnvPath
}

# 4. Clone or update ThumbX on Desktop
if (Test-Path $TargetDir) {
    Write-Host "Updating existing ThumbX folder at $TargetDir..." -ForegroundColor Yellow
    Set-Location $TargetDir
    git pull
} else {
    Write-Host "Cloning ThumbX into $TargetDir..." -ForegroundColor Cyan
    git clone $RepoUrl $TargetDir
    Set-Location $TargetDir
}

# 5. Install Python & Frontend dependencies
Write-Host "Installing Python dependencies..." -ForegroundColor Cyan
& $pyExe -m pip install -r backend\requirements.txt

Write-Host "Installing Frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
npm install
Pop-Location

# 6. Launch ThumbX Desktop App
Write-Host "Launching ThumbX..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/c start.bat" -WorkingDirectory $TargetDir
