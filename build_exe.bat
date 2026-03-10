@echo off
setlocal
chcp 65001 >nul

python -m pip install --upgrade pyinstaller >nul 2>nul
pyinstaller --onefile --name Launcher launcher.py
echo.
echo Build complete: dist\\Launcher.exe
pause

