# Starts both dev servers in separate windows.
# Run from anywhere:  powershell -ExecutionPolicy Bypass -File .\start.ps1
# Backend:  http://127.0.0.1:8000   Frontend: http://localhost:5173
# Prereqs: backend deps installed (uv sync), DB migrated (alembic upgrade head), frontend npm install.

$root       = $PSScriptRoot
$backendPy  = Join-Path $root "backend\.venv\Scripts\python.exe"
$backendDir = Join-Path $root "backend\src"
$frontendDir = Join-Path $root "frontend"

if (-not (Test-Path $backendPy)) {
    Write-Error "Backend venv not found at '$backendPy'. Run 'uv sync' inside backend/ first."
    exit 1
}

Write-Host "Starting backend  -> http://127.0.0.1:8000" -ForegroundColor Green
$be = Start-Process -FilePath $backendPy `
    -ArgumentList "-m", "uvicorn", "backend.main:app", "--reload", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $backendDir -PassThru
Write-Host "  backend  PID: $($be.Id)"

Write-Host "Starting frontend -> http://localhost:5173" -ForegroundColor Green
$fe = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory $frontendDir -PassThru
Write-Host "  frontend PID: $($fe.Id)"

Write-Host "`nBoth servers are running in their own windows. Close those windows to stop them." -ForegroundColor Cyan
