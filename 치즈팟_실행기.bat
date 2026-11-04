@echo off
chcp 65001 > nul
title 🧀 치즈팟 (CheesePot) 방송 스튜디오 실행기
cd /d "%~dp0"

echo ======================================================================
echo    🧀 치즈팟 (CheesePot) 실시간 방송 스튜디오 실행기
echo    네이버 치지직 스트리머 & 시청자 인터랙티브 플랫폼
echo ======================================================================
echo.

:: 1. Node.js 환경 경로 자동 연결
set "PATH=%LOCALAPPDATA%\nodejs;%PATH%"

echo [1/3] 서버 환경을 확인하고 있습니다...
echo [2/3] 잠시 후 인터넷 브라우저가 자동으로 열립니다!
echo [3/3] 개발 서버를 시작합니다... (주소: http://localhost:5173/)
echo.
echo ----------------------------------------------------------------------
echo  * 서버를 끄려면 이 창을 그냥 닫으시거나 키보드 Ctrl + C 를 누르세요.
echo ----------------------------------------------------------------------
echo.

:: 2. 2.5초 뒤 브라우저를 자동으로 띄워주는 백그라운드 명령어
start "" powershell -NoProfile -Command "Start-Sleep -Seconds 2.5; Start-Process 'http://localhost:5173/'"

:: 3. Vite 개발 서버 실행
npm run dev

pause
