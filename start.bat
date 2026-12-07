@echo off
cd /d "%~dp0"
echo Starting HIVE 75 HE RGB Studio on http://localhost:8787 ...
start "" "http://localhost:8787"
python server.py
