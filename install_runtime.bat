@echo off
set "QUIET=0"
if /I "%~1"=="/quiet" set "QUIET=1"
call "%~dp0install_gpu_runtime.bat" %*
if "%QUIET%"=="1" exit /b 0
