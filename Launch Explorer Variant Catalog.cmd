@echo off
setlocal
cd /d "%~dp0"
set ELECTRON_RUN_AS_NODE=
if not exist "node_modules\.bin\electron.cmd" (
  echo Run npm ci in this directory first.
  exit /b 1
)
call "node_modules\.bin\electron.cmd" "%~dp0demos\scientific-explorer" "--explorer-variant"
