@echo off
setlocal

echo Starting Dungeon Master backend and frontend...

start "Dungeon Master Backend" /D "%~dp0backend" cmd /k "mvnw.cmd spring-boot:run"

set /a attempts=0
:wait-for-backend
powershell -NoProfile -Command "try { Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8080/hello' -TimeoutSec 1 | Out-Null; exit 0 } catch { exit 1 }"
if not errorlevel 1 goto backend-ready
set /a attempts+=1
if %attempts% GEQ 30 goto backend-timeout
timeout /t 1 /nobreak >nul
goto wait-for-backend

:backend-ready
start "Dungeon Master Frontend" /D "%~dp0frontend" cmd /k "npm run dev"

echo.
echo Backend:  http://localhost:8080
echo Frontend: http://localhost:5173
echo.
echo Two terminal windows were opened. Keep them running while using the app.
goto end

:backend-timeout
echo Backend did not become available within 30 seconds.
echo Check the backend terminal for startup errors before opening the frontend.

:end

endlocal
