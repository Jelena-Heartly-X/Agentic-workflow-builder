#!/bin/bash
# Quick Start Script for Agentic Workflow Builder

echo "=================================="
echo "Agentic Workflow Builder Setup"
echo "=================================="

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check if Node is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16 or higher."
    exit 1
fi

echo "✅ Python and Node.js found"
echo ""

# Setup Backend
echo "📦 Setting up backend..."
cd backend/app

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "✅ Virtual environment created"
fi

# Activate virtual environment
source venv/bin/activate || . venv/Scripts/activate

# Install Python dependencies
pip install -r requirements.txt
echo "✅ Backend dependencies installed"

# Export API key
export UNBOUND_API_KEY="c87829d8a0dd941e60fa2a2e265728f039534d4061b36f6a572159678eab3bca8829550ada87bc4f496d150dc4d0420a"

echo ""
echo "🚀 Starting backend server..."
echo "Backend will be available at: http://localhost:8000"
echo "Press Ctrl+C to stop the server"
echo ""

# Run backend in background
python main.py &
BACKEND_PID=$!

# Wait a bit for backend to start
sleep 3

# Setup Frontend
echo ""
echo "📦 Setting up frontend..."
cd ../../frontend

# Install Node dependencies
npm install
echo "✅ Frontend dependencies installed"

echo ""
echo "🚀 Starting frontend development server..."
echo "Frontend will be available at: http://localhost:5173"
echo ""
echo "=================================="
echo "✅ Both servers are running!"
echo "=================================="
echo ""
echo "Frontend:  http://localhost:5173"
echo "Backend:   http://localhost:8000"
echo ""
echo "Start creating workflows! Press Ctrl+C to stop."
echo ""

# Run frontend
npm run dev

# Cleanup
kill $BACKEND_PID
