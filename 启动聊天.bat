@echo off
call "%~dp0install_runtime.bat" /quiet
call "%~dp0start_chat.bat" %*
