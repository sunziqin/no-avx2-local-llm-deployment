@echo off
setlocal ENABLEDELAYEDEXPANSION
chcp 65001 >nul

set "ROOT=%~dp0"
set "PORT=8080"
set "CTX=4096"
set "THREADS=8"
set "PREFER_GPU=1"
if "%FORCE_CPU%"=="1" set "PREFER_GPU=0"

set "CPU_BIN_DIR=%ROOT%llama_bin\cpu"
set "CUDA_BIN_DIR=%ROOT%llama_bin\cuda"
set "MODEL_RECORD=%ROOT%.last_model.txt"
set "LOG_DIR=%ROOT%logs"
set "LOG_FILE=%LOG_DIR%\llama-server.log"
set "MODEL_FROM_ARG=0"
if not "%~1"=="" set "MODEL_FROM_ARG=1"

if exist "%CUDA_BIN_DIR%\llama-server.exe" if "%PREFER_GPU%"=="1" (
  set "BIN_DIR=%CUDA_BIN_DIR%"
  set "NGL=999"
  set "BACKEND=CUDA_GPU"
) else (
  set "BIN_DIR=%CPU_BIN_DIR%"
  set "NGL=0"
  set "BACKEND=CPU"
)

if not defined BIN_DIR (
  if exist "%CPU_BIN_DIR%\llama-server.exe" (
    set "BIN_DIR=%CPU_BIN_DIR%"
    set "NGL=0"
    set "BACKEND=CPU"
  )
)

set "SERVER_EXE=%BIN_DIR%\llama-server.exe"
if not exist "%SERVER_EXE%" (
  echo [ERROR] llama-server.exe not found.
  echo Please run: .\install_gpu_runtime.bat
  exit /b 1
)

set "MODEL_PATH=%~1"
if "%MODEL_PATH%"=="" (
  if exist "%MODEL_RECORD%" set /p MODEL_PATH=<"%MODEL_RECORD%"
)

if "%MODEL_PATH%"=="" (
  for /f "usebackq delims=" %%I in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "Add-Type -AssemblyName System.Windows.Forms; $d=New-Object Windows.Forms.OpenFileDialog; $d.Filter='GGUF model (*.gguf)|*.gguf|All files (*.*)|*.*'; $d.Title='Select a GGUF model file'; if($d.ShowDialog() -eq 'OK'){ $d.FileName }"`) do set "MODEL_PATH=%%I"
)

if "%MODEL_PATH%"=="" (
  echo [INFO] No model selected. Canceled.
  exit /b 1
)

if not exist "%MODEL_PATH%" (
  echo [ERROR] Model file not found:
  echo %MODEL_PATH%
  exit /b 1
)

> "%MODEL_RECORD%" echo %MODEL_PATH%
if not exist "%LOG_DIR%" mkdir "%LOG_DIR%" >nul 2>nul

set "SHOULD_RESTART=1"
powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:%PORT%/health; if($r.StatusCode -eq 200){ exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
if not errorlevel 1 (
  if "%MODEL_FROM_ARG%"=="0" (
    set "SHOULD_RESTART=0"
  )
)

if "!SHOULD_RESTART!"=="0" (
  echo [INFO] 8080 already healthy.
  echo [INFO] Backend: !BACKEND!
  echo [INFO] Model: !MODEL_PATH!
  exit /b 0
)

taskkill /IM llama-server.exe /F >nul 2>nul
timeout /t 1 /nobreak >nul

echo [INFO] Starting model server...
echo [INFO] Backend: !BACKEND!
echo [INFO] Model: !MODEL_PATH!
echo [INFO] Log: !LOG_FILE!

start "LLM_SERVER" /MIN cmd /c ""%SERVER_EXE%" -m "%MODEL_PATH%" -c %CTX% -ngl %NGL% -t %THREADS% --host 127.0.0.1 --port %PORT% > "%LOG_FILE%" 2>&1"

set "READY=0"
for /l %%I in (1,1,120) do (
  powershell -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:%PORT%/health; if($r.StatusCode -eq 200){ exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>nul
  if not errorlevel 1 (
    set "READY=1"
    goto :ready
  )
  timeout /t 1 /nobreak >nul
)

:ready
if "%READY%"=="1" (
  echo [OK] Model server is ready on 8080.
  exit /b 0
)

echo [ERROR] 8080 failed to become ready.
echo [ERROR] Recent log:
powershell -NoProfile -Command "if (Test-Path '%LOG_FILE%') { Get-Content -Tail 80 '%LOG_FILE%' } else { 'No log file found.' }"
exit /b 1
