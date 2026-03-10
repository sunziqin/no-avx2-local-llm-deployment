@echo off
setlocal
set "QUIET=0"
if /I "%~1"=="/quiet" set "QUIET=1"
chcp 65001 >nul

set "ROOT=%~dp0"
set "CUDA_ZIP=%ROOT%llama_bin\llama-b8182-bin-win-cuda-13.1-x64.zip"
set "CUDART_ZIP=%ROOT%llama_bin\llama-win-cuda-13.1-x64.zip"
set "CUDA_OUT=%ROOT%llama_bin\cuda"
set "CPU_ZIP=%ROOT%llama_bin\llama-win-cpu-x64.zip"
set "CPU_OUT=%ROOT%llama_bin\cpu"
set "CUDA_URL=https://github.com/ggml-org/llama.cpp/releases/download/b8182/llama-b8182-bin-win-cuda-13.1-x64.zip"
set "CUDART_URL=https://github.com/ggml-org/llama.cpp/releases/download/b8182/cudart-llama-bin-win-cuda-13.1-x64.zip"
set "CPU_URL=https://github.com/ggml-org/llama.cpp/releases/download/b8182/llama-b8182-bin-win-cpu-x64.zip"

if not exist "%ROOT%llama_bin" mkdir "%ROOT%llama_bin"
if not exist "%CUDA_OUT%\llama-server.exe" (
  echo Downloading llama.cpp CUDA build...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '%CUDA_URL%' -OutFile '%CUDA_ZIP%'"
  if errorlevel 1 (
    echo [ERROR] CUDA build download failed.
    if "%QUIET%"=="0" pause
    exit /b 1
  )

  echo Downloading CUDA runtime bundle...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '%CUDART_URL%' -OutFile '%CUDART_ZIP%'"
  if errorlevel 1 (
    echo [ERROR] CUDA runtime download failed.
    if "%QUIET%"=="0" pause
    exit /b 1
  )

  echo Extracting CUDA build...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%CUDA_ZIP%' -DestinationPath '%CUDA_OUT%' -Force"
  if errorlevel 1 (
    echo [ERROR] CUDA build extract failed.
    if "%QUIET%"=="0" pause
    exit /b 1
  )

  echo Extracting CUDA runtime bundle...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%CUDART_ZIP%' -DestinationPath '%CUDA_OUT%' -Force"
  if errorlevel 1 (
    echo [ERROR] CUDA runtime extract failed.
    if "%QUIET%"=="0" pause
    exit /b 1
  )
) else (
  echo CUDA runtime already installed:
  echo %CUDA_OUT%\llama-server.exe
)

if not exist "%CPU_OUT%\llama-server.exe" (
  echo Downloading CPU fallback build...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '%CPU_URL%' -OutFile '%CPU_ZIP%'"
  if not errorlevel 1 (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%CPU_ZIP%' -DestinationPath '%CPU_OUT%' -Force"
  )
)

echo.
echo CUDA check:
"%CUDA_OUT%\llama-cli.exe" --version
echo.
echo Done. Start with: start_chat.bat
if "%QUIET%"=="0" pause
