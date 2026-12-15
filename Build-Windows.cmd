@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || goto missing
where npm >nul 2>&1 || goto missing
node -e "if (!process.release.lts) process.exit(1)" || goto missing
call npm install --no-audit --no-fund
if errorlevel 1 goto failed
call npm run build
if errorlevel 1 goto failed
if not exist "dist\Radio Mistik Sound Setup 1.1.1.exe" goto failed
echo Kitul EXE a fost generat. Scanati-l inainte de instalare.
explorer "%~dp0dist"
pause
exit /b 0
:missing
echo Este necesar Node.js LTS cu npm pentru compilare.
echo Site oficial: https://nodejs.org/en/download
pause
exit /b 1
:failed
echo Compilarea a esuat. Verificati mesajele de mai sus.
pause
exit /b 1
