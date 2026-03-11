@echo off
echo Starting PurePulse with Google Fit Integration...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Install frontend dependencies if needed
if not exist node_modules (
    echo Installing frontend dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo Error: Failed to install frontend dependencies
        pause
        exit /b 1
    )
)

REM Install backend dependencies if needed
if not exist backend\node_modules (
    echo Installing backend dependencies...
    cd backend
    npm install
    if %errorlevel% neq 0 (
        echo Error: Failed to install backend dependencies
        pause
        exit /b 1
    )
    cd ..
)

REM Check if backend .env file exists
if not exist backend\.env (
    echo Warning: Backend .env file not found
    echo Please copy backend\.env.example to backend\.env and configure it
    echo.
    echo Would you like to copy the example file now? (y/n)
    set /p choice=
    if /i "%choice%"=="y" (
        copy backend\.env.example backend\.env
        echo .env file created. Please edit backend\.env with your configuration.
        echo.
    )
)

echo.
echo Starting PurePulse application...
echo Frontend will be available at: http://localhost:5173
echo Backend will be available at: http://localhost:3001
echo.
echo Press Ctrl+C to stop all services
echo.

REM Start both frontend and backend
npm run full:dev