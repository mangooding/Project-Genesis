@echo off
setlocal
pushd "%~dp0" || exit /b 1
where.exe node.exe >nul 2>&1 && node.exe launch.cjs
if errorlevel 1 (
  echo Opening Project Genesis offline.
  start "" "%~dp0index.html"
)
popd
endlocal
