@echo off
setlocal

set "NODE_HOME=D:\applications\nodejs\20.19.0"
set "NPM_CLI=D:\applications\nodejs\node_modules\npm\bin\npm-cli.js"
set "PATH=%NODE_HOME%;%PATH%"

if not exist "%NODE_HOME%\node.exe" (
  echo [ERROR] Node 20 not found: %NODE_HOME%\node.exe
  pause
  exit /b 1
)

cd /d "%~dp0"

if not exist "node_modules" (
  echo [ERROR] node_modules not found. Run install.bat first.
  pause
  exit /b 1
)

echo [wechat-ui] Formatting with Prettier...
"%NODE_HOME%\node.exe" "%NPM_CLI%" run format

if errorlevel 1 (
  echo.
  echo [ERROR] Format failed.
  pause
  exit /b 1
)

echo.
echo [OK] Format finished.
pause