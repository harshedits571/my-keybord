@echo off
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":8787 " ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
echo Starting HIVE 75 HE RGB Studio on http://localhost:8787 ...
start "" "http://localhost:8787"
if exist "C:\Python314\python.exe" (
  "C:\Python314\python.exe" "%~dp0server.py"
) else (
  python "%~dp0server.py"
)
