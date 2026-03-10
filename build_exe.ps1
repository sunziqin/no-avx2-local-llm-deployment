python -m pip install --upgrade pyinstaller
pyinstaller --onefile --name Launcher launcher.py
Write-Host ""
Write-Host "Build complete: dist\\Launcher.exe"
