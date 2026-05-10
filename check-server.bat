@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:5001/health
if errorlevel 1 (
  echo.
  echo Backend is not reachable on port 5001. Run start-login-server.bat or restart PM2.
  exit /b 1
)
echo.
echo Backend is reachable.
