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

echo [wechat-ui] Running ESLint...
"%NODE_HOME%\node.exe" "%NPM_CLI%" run lint
if errorlevel 1 goto fail

echo [wechat-ui] Running Stylelint...
"%NODE_HOME%\node.exe" "%NPM_CLI%" run lint:style
if errorlevel 1 goto fail

echo.
echo [OK] Lint passed.
pause
exit /b 0

:fail
echo.
echo [ERROR] Lint failed.
pause
exit /b 1