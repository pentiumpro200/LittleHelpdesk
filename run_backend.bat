@echo off
echo.

cd /d "%~dp0backend"

echo [1/4] Установка Python-зависимостей...
pip install django==4.2.16 djangorestframework==3.15.2 djangorestframework-simplejwt==5.3.1 django-cors-headers==4.4.0 django-channels==4.1.0 django-filter==24.3 channels-redis==4.2.0 daphne==4.1.2 drf-spectacular==0.27.2 >nul 2>&1

echo [2/4] Миграции базы данных...
set DATABASE_URL=sqlite:///db.sqlite3
python manage.py migrate --run-syncdb

echo [3/4] Начальные данные (суперадмин, демо-компании)...
python manage.py init_data

echo [4/4] Запуск сервера...
echo.
echo   Бэкенд запущен: http://localhost:8000
echo   API-документация: http://localhost:8000/api/docs/
echo.
echo   Учётные записи:
echo   Суперадмин: admin / Admin123!
echo   Сотрудник:  ivanov / Emp123!
echo   Компания 1: alfa / Comp123!
echo   Компания 2: beta / Comp123!
echo.
python manage.py runserver 0.0.0.0:8000
