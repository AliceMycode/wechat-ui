@echo off
setlocal

set "NODE_HOME=D:\applications\nodejs\18.18.0"
set "NPM_CLI=D:\applications\nodejs\node_modules\npm\bin\npm-cli.js"
set "PATH=%NODE_HOME%;%PATH%"

if not exist "%NODE_HOME%\node.exe" (
  echo [ERROR] Node 18 not found: %NODE_HOME%\node.exe
  pause
  exit /b 1
)

cd /d "%~dp0"

echo [wechat-ui] Node version:
"%NODE_HOME%\node.exe" -v
echo [wechat-ui] Installing dependencies...
"%NODE_HOME%\node.exe" "%NPM_CLI%" install

if errorlevel 1 (
  echo.
  echo [ERROR] Dependency installation failed.
  pause
  exit /b 1
)

echo.
echo [OK] Dependencies installed. Run start.bat to launch.
pause
