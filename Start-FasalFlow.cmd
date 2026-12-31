@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 22.13 or newer to run FasalFlow.
  pause
  exit /b 1
)
if not exist "node_modules\next\dist\bin\next" (
  echo FasalFlow dependencies are missing. Restore node_modules before starting.
  pause
  exit /b 1
)
echo Starting FasalFlow at http://localhost:3000
set "FASALFLOW_VERIFY_BUILD="
set "FASALFLOW_LOCAL_DEV=1"
node "node_modules\next\dist\bin\next" dev --hostname localhost --port 3000
if errorlevel 1 pause
