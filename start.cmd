@echo off
setlocal
pushd "%~dp0" || exit /b 1
echo Project Genesis - http://127.0.0.1:43127/
echo Keep this window open during preview. Press Ctrl+C to stop.
node server.cjs
if errorlevel 1 pause
popd
endlocal
