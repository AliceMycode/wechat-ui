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

echo [wechat-ui] Building production bundle...
"%NODE_HOME%\node.exe" "%NPM_CLI%" run build

if errorlevel 1 (
  echo.
  echo [ERROR] Build failed.
  pause
  exit /b 1
)

echo.
echo [OK] Build finished. Run preview.bat to launch the production build.
pause
