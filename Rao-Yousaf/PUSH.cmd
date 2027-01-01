@echo off
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0publish.ps1"
pause
