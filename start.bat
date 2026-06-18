@echo off
echo Starting Barber Application...
echo.

echo Starting backend server on port 3000...
start "Backend Server" cmd /k "cd C:\Users\almo7\PhpstormProjects\barber && node server/app.js"

echo Waiting for backend to start...
timeout /t 3 /nobreak >nul

echo Starting frontend server on port 5173...
start "Frontend Server" cmd /k "cd C:\Users\almo7\PhpstormProjects\barber\frontend && npm run dev"

echo.
echo Application started successfully!
echo.
echo Backend: http://localhost:3000
echo Frontend: http://localhost:5173
echo Login: admin@barber.local / admin123
echo.
echo Press any key to close this window...
pause >nul
