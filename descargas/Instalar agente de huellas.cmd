@echo off
rem Sistema VB ONG - Instala el agente del lector de huellas (VINCULAR BUSINESS - (387) 4484132)
rem Copia el agente a la carpeta del usuario y lo deja iniciando con Windows. No pide administrador.
cd /d "%~dp0"
set EXE=vbong-huellas.exe
if "%PROCESSOR_ARCHITECTURE%"=="x86" if not defined PROCESSOR_ARCHITEW6432 set EXE=vbong-huellas-32bits.exe
if not exist "vbong-huellas.exe" if exist "vbong-huellas-32bits.exe" set EXE=vbong-huellas-32bits.exe
if not exist "%EXE%" (
  echo No encuentro %EXE% en esta carpeta. Descargalo del sistema: Perifericos - Lector de huellas.
  pause
  exit /b 1
)
rem Si hay una version anterior abierta, se cierra para poder reemplazarla (las huellas guardadas no se tocan).
taskkill /IM vbong-huellas.exe /F >nul 2>&1
taskkill /IM vbong-huellas-32bits.exe /F >nul 2>&1
timeout /t 2 >nul
start "" "%EXE%" -instalar
echo Listo. Si aparece un aviso de Windows SmartScreen, elegi "Mas informacion" y "Ejecutar de todas formas".
timeout /t 6 >nul
