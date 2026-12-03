@echo off
setlocal

set "NODE_HOME=D:\applications\nodejs\18.18.0"
set "NPM_CLI=D:\applications\nodejs\node_modules\npm\bin\npm-cli.js"
set "PATH=%NODE_HOME%;%PATH%"

cd /d "%~dp0"

if not exist "node_modules" (
  echo [ERROR] node_modules not found. Run install.bat first.
  pause
  exit /b 1
)

echo [wechat-ui] Building and packaging Windows installer...
echo First run may take a few minutes (electron-builder downloads NSIS tooling).
"%NODE_HOME%\node.exe" "%NPM_CLI%" run dist

if errorlevel 1 (
  echo.
  echo [ERROR] Packaging failed.
  pause
  exit /b 1
)

echo.
echo [OK] Installer generated in release\ folder.
pause
