@echo off
echo Installing Python dependencies...
pip install -r "%~dp0requirements.txt"
echo.
echo Starting instagrapi server on http://localhost:8000
echo Press Ctrl+C to stop.
echo.
cd /d "%~dp0.."
uvicorn python-server.main:app --host 127.0.0.1 --port 8000 --reload
