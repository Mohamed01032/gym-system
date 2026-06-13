@echo off
title Gym Management System Launcher
echo ===================================================
echo   Starting Gym Management System (GMS)
echo ===================================================

:: Start Backend server in a separate minimized window
echo [1/2] Starting Backend Server (SQLite & Express)...
start "GMS Backend Server" /min cmd /k "cd backend && npm start"

:: Start Frontend dev server in the current window
echo [2/2] Starting Frontend Client (React & Vite)...
cd frontend
npm run dev

pause
