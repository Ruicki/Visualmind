@echo off
REM ============================================================
REM  Visualmind - servidor en esta PC (backend + tunel publico)
REM  Guia completa: SERVIDOR-PC.md
REM ============================================================
cd /d "%~dp0"

if not exist "backend\.env" (
  echo [X] Falta backend\.env
  echo     Copia backend\.env.example como backend\.env y rellena DATABASE_URL, JWT_SECRET,
  echo     ADMIN_EMAIL, ADMIN_PASSWORD, ALLOWED_ORIGINS y NODE_ENV=production. Ver SERVIDOR-PC.md
  pause
  exit /b 1
)

if not exist "backend\node_modules" (
  echo Instalando dependencias del backend...
  pushd backend
  call npm ci
  popd
)

echo Iniciando backend en http://localhost:5000 ...
start "Visualmind backend" cmd /k "cd /d %~dp0backend && npm start"

where cloudflared >nul 2>nul
if errorlevel 1 (
  echo.
  echo [!] cloudflared no esta instalado: el backend solo se ve en esta PC.
  echo     Instalalo con:  winget install --id Cloudflare.cloudflared
  echo     y vuelve a abrir este archivo.
) else (
  echo Abriendo tunel publico de Cloudflare...
  start "Visualmind tunel" cmd /k "cloudflared tunnel --url http://localhost:5000"
  echo.
  echo [!] En la ventana "Visualmind tunel" aparece una URL https://....trycloudflare.com
  echo     1. Pruebala:   https://....trycloudflare.com/api/health
  echo     2. En Vercel:  VITE_API_URL = https://....trycloudflare.com/api   y luego Redeploy
  echo     La URL cambia cada vez que se reinicia el tunel.
)
echo.
echo Deja las ventanas abiertas y la PC sin suspenderse mientras la tienda deba funcionar.
pause
