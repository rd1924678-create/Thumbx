$ErrorActionPreference = "Stop"
$RepoUrl = "https://github.com/rd1924678-create/Thumbx.git"
$TargetDir = Join-Path ([Environment]::GetFolderPath("Desktop")) "Thumbx"

Write-Host "Installing ThumbX into $TargetDir..." -ForegroundColor Cyan

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Git is required. Install from https://git-scm.com/" -ForegroundColor Red
    exit 1
}

if (Test-Path $TargetDir) {
    Write-Host "Updating existing Thumbx folder..." -ForegroundColor Yellow
    Set-Location $TargetDir
    git pull
} else {
    git clone $RepoUrl $TargetDir
    Set-Location $TargetDir
}

Write-Host "Launching ThumbX (auto-installing any missing dependencies)..." -ForegroundColor Green
Start-Process -FilePath "cmd.exe" -ArgumentList "/c start.bat" -WorkingDirectory $TargetDir
