@echo off
setlocal
chcp 65001 >nul

taskkill /IM llama-server.exe /F >nul 2>nul
if errorlevel 1 (
  echo No running llama-server.exe process.
) else (
  echo llama-server.exe stopped.
)

taskkill /FI "WINDOWTITLE eq LLM_WEBUI_PROXY" /F >nul 2>nul
powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name='python.exe'\" | Where-Object { $_.CommandLine -like '*webui_proxy.py*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" >nul 2>nul
echo web ui proxy cleanup done.

exit /b 0

