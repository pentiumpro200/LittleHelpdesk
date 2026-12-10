@echo off
echo  MSP Helpdesk - Запуск фронтенда
echo.

cd /d "%~dp0frontend"

echo [1/2] Установка npm-зависимостей...
call npm install --legacy-peer-deps

echo [2/2] Запуск React dev-сервера...
echo.
echo   Фронтенд запущен: http://localhost:3000
echo.
set REACT_APP_API_URL=http://localhost:8000/api
set REACT_APP_WS_URL=ws://localhost:8000/ws
call npm start
