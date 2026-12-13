@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
cd /d "%~dp0"
title 一室烟火 · 花园 — 局域网服务
echo.
echo   一室烟火 · 花园   局域网服务
echo   ============================================
set "NODE_EXE="
for /f "delims=" %%i in ('where node 2^>nul') do (
  if not defined NODE_EXE set "NODE_EXE=%%i"
)
if not defined NODE_EXE (
  if exist "%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe" (
    set "NODE_EXE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
  )
)
if not defined NODE_EXE (
  echo   没有找到 Node.js。
  echo.
  echo   两个办法：
  echo     1. 装一个 Node.js（nodejs.org），再双击本文件；
  echo     2. 直接双击 index.html，用「本机模式」先玩。
  echo.
  pause
  exit /b 1
)
echo   运行时：!NODE_EXE!
echo.
echo   浏览器马上打开；关掉这个黑窗口就停止服务。
echo.
start "" http://127.0.0.1:8787
"!NODE_EXE!" server.js
pause
