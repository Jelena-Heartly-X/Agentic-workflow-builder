@echo off
REM Quick Start Script for Agentic Workflow Builder (Windows)

setlocal enabledelayedexpansion

echo ==================================
echo Agentic Workflow Builder Setup
echo ==================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python is not installed. Please install Python 3.8 or higher.
    pause
    exit /b 1
)

REM Check if Node is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js 16 or higher.
    pause
    exit /b 1
)

echo ✅ Python and Node.js found
echo.

REM Setup Backend
echo 📦 Setting up backend...
cd backend\app

REM Create virtual environment if it doesn't exist
if not exist "venv" (
    python -m venv venv
    echo ✅ Virtual environment created
)

REM Activate virtual environment
call venv\Scripts\activate.bat

REM Install Python dependencies
pip install -r requirements.txt
echo ✅ Backend dependencies installed

REM Set API key
set UNBOUND_API_KEY=c87829d8a0dd941e60fa2a2e265728f039534d4061b36f6a572159678eab3bca8829550ada87bc4f496d150dc4d0420a

echo.
echo 🚀 Starting backend server...
echo Backend will be available at: http://localhost:8000
echo.

REM Run backend in a new window
start cmd /k python main.py

REM Wait for backend to start
timeout /t 3 /nobreak

REM Setup Frontend
echo.
echo 📦 Setting up frontend...
cd ..\..\frontend

REM Install Node dependencies
call npm install
echo ✅ Frontend dependencies installed

echo.
echo 🚀 Starting frontend development server...
echo Frontend will be available at: http://localhost:5173
echo.
echo ==================================
echo ✅ Both servers are starting!
echo ==================================
echo.
echo Frontend:  http://localhost:5173
echo Backend:   http://localhost:8000
echo.
echo Start creating workflows!
echo.

REM Run frontend
call npm run dev

pause
