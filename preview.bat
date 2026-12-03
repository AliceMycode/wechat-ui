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

if not exist "out\main\index.js" (
  echo [ERROR] Build output not found. Run build.bat first.
  pause
  exit /b 1
)

echo [wechat-ui] Launching production preview...
echo Press F12 in the app to open DevTools.
"%NODE_HOME%\node.exe" "%NPM_CLI%" run preview

if errorlevel 1 pause
