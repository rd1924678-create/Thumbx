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

function Ensure-WingetPackage {
    param(
        [string]$CmdName,
        [string]$WingetId,
        [string]$DisplayName
    )
    if (Get-Command $CmdName -ErrorAction SilentlyContinue) {
        Write-Host "[OK] $DisplayName is already installed." -ForegroundColor Green
        return
    }
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
        Write-Host "[ERROR] $DisplayName is missing and winget is unavailable. Please install $DisplayName manually." -ForegroundColor Red
        exit 1
    }
    Write-Host "[INSTALLING] $DisplayName via winget..." -ForegroundColor Yellow
    winget install --id $WingetId -e --source winget --accept-package-agreements --accept-source-agreements --silent
    Refresh-EnvPath
    if (-not (Get-Command $CmdName -ErrorAction SilentlyContinue)) {
        Write-Host "[WARN] $DisplayName installed. If not detected yet, reopen PowerShell and re-run." -ForegroundColor Yellow
    }
}

# 1. Ensure Git, Python 3, and Node.js LTS are installed
Ensure-WingetPackage -CmdName "git" -WingetId "Git.Git" -DisplayName "Git"
Ensure-WingetPackage -CmdName "python" -WingetId "Python.Python.3.12" -DisplayName "Python 3.12"
Ensure-WingetPackage -CmdName "npm" -WingetId "OpenJS.NodeJS.LTS" -DisplayName "Node.js LTS"

# 2. Clone or update ThumbX on Desktop
if (Test-Path $TargetDir) {
    Write-Host "Updating existing ThumbX folder at $TargetDir..." -ForegroundColor Yellow
    Set-Location $TargetDir
    git pull
} else {
    Write-Host "Cloning ThumbX into $TargetDir..." -ForegroundColor Cyan
    git clone $RepoUrl $TargetDir
    Set-Location $TargetDir
}

# 3. Install Python & Frontend dependencies
Write-Host "Installing Python dependencies..." -ForegroundColor Cyan
python -m pip install -r backend\requirements.txt

Write-Host "Installing Frontend dependencies..." -ForegroundColor Cyan
Push-Location frontend
npm install
Pop-Location

# 4. Launch ThumbX Desktop App
Write-Host "Launching ThumbX..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/c start.bat" -WorkingDirectory $TargetDir
