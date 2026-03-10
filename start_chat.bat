@echo off
setlocal ENABLEDELAYEDEXPANSION
chcp 65001 >nul

set "ROOT=%~dp0"
set "PORT=8080"
set "WEBUI_PORT=7860"
set "PY_MODE="
set "PY_EXEC="

call "%ROOT%wake_model_server.bat" %*
if errorlevel 1 (
  echo.
  echo [ERROR] Failed to start model server.
  pause
  exit /b 1
)

python --version >nul 2>nul
if not errorlevel 1 (
  set "PY_MODE=python"
  for /f "delims=" %%P in ('where python') do (
    if "%PY_EXEC%"=="" set "PY_EXEC=%%P"
  )
)
if "%PY_MODE%"=="" (
  py -3 -V >nul 2>nul
  if not errorlevel 1 (
    set "PY_MODE=py"
    for /f "delims=" %%P in ('where py') do (
      if "%PY_EXEC%"=="" set "PY_EXEC=%%P"
    )
  )
)

if "%PY_MODE%"=="" (
  echo [ERROR] Python runtime not found.
  echo Please install Python or run: winget install Python.Python.3.12
  pause
  exit /b 1
)

call :kill_webui_proxy
call :start_webui %WEBUI_PORT%
call :wait_webui %WEBUI_PORT%

if not "%WEBUI_OK%"=="1" (
  set "WEBUI_PORT=7861"
  call :kill_webui_proxy
  call :start_webui %WEBUI_PORT%
  call :wait_webui %WEBUI_PORT%
)

if "%WEBUI_OK%"=="1" (
  echo [OK] Web UI ready: http://127.0.0.1:%WEBUI_PORT%
  start "" "http://127.0.0.1:%WEBUI_PORT%"
  exit /b 0
)

echo [ERROR] Web UI failed to start.
echo Manual run:
if "%PY_MODE%"=="python" (
  echo python "%ROOT%webui_proxy.py" --port %WEBUI_PORT% --llama-port %PORT%
) else (
  echo py -3 "%ROOT%webui_proxy.py" --port %WEBUI_PORT% --llama-port %PORT%
)
pause
exit /b 1

:kill_webui_proxy
taskkill /FI "WINDOWTITLE eq LLM_WEBUI_PROXY" /F >nul 2>nul
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name='python.exe'\" | Where-Object { $_.CommandLine -like '*webui_proxy.py*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" >nul 2>nul
exit /b 0

:start_webui
if "%PY_MODE%"=="python" (
  start "LLM_WEBUI_PROXY" /MIN "%PY_EXEC%" "%ROOT%webui_proxy.py" --port %1 --llama-port %PORT%
) else (
  start "LLM_WEBUI_PROXY" /MIN "%PY_EXEC%" -3 "%ROOT%webui_proxy.py" --port %1 --llama-port %PORT%
)
exit /b 0

:wait_webui
set "WEBUI_OK=0"
for /l %%I in (1,1,25) do (
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:%1/api/health; exit 0 } catch { exit 1 }" >nul 2>nul
  if not errorlevel 1 (
    set "WEBUI_OK=1"
    goto :eof
  )
  timeout /t 1 /nobreak >nul
)
exit /b 0
