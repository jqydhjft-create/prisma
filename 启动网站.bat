@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title Lvsi - XR Portfolio
where node.exe >nul 2>&1
if errorlevel 1 if exist "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe" set "PATH=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin;%PATH%"
where node.exe >nul 2>&1
if errorlevel 1 goto install
if not exist "node_modules\three\package.json" goto deps
if not exist "node_modules\@fontsource-variable\manrope\package.json" goto deps
if exist "node_modules\vite\bin\vite.js" goto run
:deps
where npm.cmd >nul 2>&1
if errorlevel 1 goto install
call npm.cmd ci
if errorlevel 1 goto fail
:run
node "node_modules\vite\bin\vite.js" --port 3001 --open
if errorlevel 1 goto fail
exit /b 0
:install
echo 请安装附带 npm 的 Node.js 22.12 或更高版本后重试。
:fail
pause
exit /b 1
