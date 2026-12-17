@echo off
setlocal EnableDelayedExpansion
title AURA - Startup Launcher
color 0B

REM =====================================================================
REM  AURA - Autonomous Unified Recursive Assistant - Windows launcher v3
REM
REM  What was fixed in v3 (from a real failure report):
REM   * PostgreSQL WAS listening and connecting, but `drizzle-kit push`
REM     died while "Pulling schema from database..." and the launcher
REM     stopped the whole app ("Stopped. Fix the problem above").
REM     Causes found: drizzle.config.json HARD-CODED a database URL and
REM     ignored the working credentials in .env; push's schema-pull can
REM     also fail on very new PostgreSQL versions.
REM   * v3 therefore never runs drizzle-kit at startup and never stops
REM     on the schema step: scripts\ensure-db.mjs connects with the exact
REM     .env URL, creates tables with plain SQL, prints the REAL error
REM     (full log: logs\schema.log), and on any database problem AURA
REM     simply starts in LOCAL FILE MODE. The app also creates its own
REM     tables on first use, so the schema step is doubly non-critical.
REM   * Option B "CMD just flares and closes": every exit path now ends
REM     with a pause and a printed reason + the server's real exit code,
REM     dependencies are installed BEFORE anything that needs them, and
REM     a busy port is auto-skipped (3000-3010). This window cannot
REM     vanish without telling you why.
REM
REM  Usage:  startup.bat [prod|dev|install|check|help]
REM          (no argument = menu; just double-click this file)
REM  Port:   set AURA_PORT=3001  before running to prefer another port.
REM =====================================================================

cd /d "%~dp0"
if not exist "logs" mkdir "logs"
if not defined AURA_PORT set "AURA_PORT=3000"
set "NEXT_TELEMETRY_DISABLED=1"
set "PG_OK="
set "AURA_DB_MODE=local"

echo.
echo  ============================================================
echo    AURA - Autonomous Unified Recursive Assistant
echo    Your personal AI Operating System (Unity coding companion)
echo  ============================================================
echo    Folder : %CD%
echo    Stop AURA any time: press Ctrl+C in this window
echo  ============================================================
echo.

if /i "%~1"=="help" goto :help
if /i "%~1"=="prod" goto :start_prod
if /i "%~1"=="production" goto :start_prod
if /i "%~1"=="dev" goto :start_dev
if /i "%~1"=="install" goto :install_repair
if /i "%~1"=="repair" goto :install_repair
if /i "%~1"=="check" goto :check_only

echo  What would you like to do?
echo.
echo    [1] Start AURA  (recommended - normal use, opens your browser)
echo    [2] Start AURA for developers  (code changes reload automatically)
echo    [3] Install / repair AURA  (first run, or if something is broken)
echo    [4] Check this computer and try to fix the database connection
echo    [5] Exit
echo.
set "MENU_CHOICE="
set /p "MENU_CHOICE=  Type a number (1-5) and press Enter: "
if "%MENU_CHOICE%"=="1" goto :start_prod
if "%MENU_CHOICE%"=="2" goto :start_dev
if "%MENU_CHOICE%"=="3" goto :install_repair
if "%MENU_CHOICE%"=="4" goto :check_only
if "%MENU_CHOICE%"=="5" goto :bye_silent
echo  That was not 1-5, so nothing was started. Run startup.bat again and type a number.
pause
goto :bye

:help
echo  AURA startup help
echo.
echo    startup.bat           menu (double-click)
echo    startup.bat prod      normal start (Option 1, recommended)
echo    startup.bat dev       developer start (Option 2, hot reload)
echo    startup.bat install   install dependencies + database setup + build
echo    startup.bat check     check Node/files/port and try to reach PostgreSQL
echo.
echo  No PostgreSQL? AURA starts in Local File Mode instead - everything
echo  works, saved to aura-workspace\.aura-data.json. Nothing to fix.
echo  Port busy? AURA automatically tries 3000, then 3001, 3002 ... 3010.
echo  Logs: logs\schema.log (database/schema check, full real error), logs\postgres.log (local DB).
echo  More help: README.md, sections 2, 4 and 18.
echo.
pause
goto :bye

:check_only
call :preflight
echo.
if "%AURA_DB_MODE%"=="postgres" (
  echo  RESULT: PostgreSQL is ready. AURA will store data in the database.
) else (
  echo  RESULT: No PostgreSQL could be started. AURA will use LOCAL FILE MODE
  echo  ^(aura-workspace\.aura-data.json^) - everything still works.
)
echo  Start AURA with startup.bat and choose [1].
pause
goto :bye

:install_repair
call :check_system
if "%AURA_CHECK_FAILED%"=="1" goto :failed
echo.
echo  [Install] Installing the parts AURA needs (can take a few minutes)...
call npm install
if errorlevel 1 goto :npm_failed
call :setup_database
echo.
echo  [Install] Building AURA for fast startup...
call npm run build
if errorlevel 1 goto :build_failed
echo.
echo  ============================================================
echo    Install / repair finished successfully.
echo    Database mode for next start: %AURA_DB_MODE%
echo    Now run startup.bat again and choose [1] Start AURA.
echo  ============================================================
pause
goto :bye

:start_prod
call :preflight
if "%AURA_CHECK_FAILED%"=="1" goto :failed
if not exist "node_modules\" (
  echo  [First run] Installing the parts AURA needs (one time only)...
  call npm install
  if errorlevel 1 goto :npm_failed
)
if not exist ".next\BUILD_ID" (
  echo  [First run] Building AURA (one time only, please wait)...
  call npm run build
  if errorlevel 1 goto :build_failed
) else (
  echo  [OK] AURA is already built. To rebuild after code changes,
  echo       delete the .next folder or run: startup.bat install
)
call :open_browser
call :announce_start "Start AURA"
call npm run start -- -p %AURA_PORT%
set "SERVER_EXIT=%ERRORLEVEL%"
if not "%SERVER_EXIT%"=="0" goto :server_failed
goto :stopped

:start_dev
call :preflight
if "%AURA_CHECK_FAILED%"=="1" goto :failed
if not exist "node_modules\" (
  echo  [First run] Installing the parts AURA needs (one time only)...
  call npm install
  if errorlevel 1 goto :npm_failed
)
call :open_browser
call :announce_start "Start AURA for developers - code changes reload automatically"
call npm run dev -- -p %AURA_PORT%
set "SERVER_EXIT=%ERRORLEVEL%"
if not "%SERVER_EXIT%"=="0" goto :server_failed
goto :stopped

REM ---------------------------- helpers ----------------------------

:preflight
call :check_system
if "%AURA_CHECK_FAILED%"=="1" goto :eof
call :ensure_deps
if "%AURA_CHECK_FAILED%"=="1" goto :eof
call :setup_database
call :pick_port
goto :eof

:ensure_deps
REM Dependencies must exist BEFORE the schema script (it needs the pg library)
if exist "node_modules\pg\package.json" (
  echo  [OK] AURA's parts are installed
  goto :eof
)
echo  [First run] Installing the parts AURA needs (one time only, a few minutes)...
call npm install
if errorlevel 1 (
  echo  [PROBLEM] npm install failed - check your internet connection, then
  echo  run startup.bat and choose [3] Install / repair. Full output is above.
  set "AURA_CHECK_FAILED=1"
)
goto :eof

:announce_start
echo.
echo  ============================================================
echo    AURA is starting: %~1
echo    Address : %AURA_URL%  (your browser opens automatically)
echo    Storage : %AURA_DB_MODE%
echo    Keep THIS window open while you use AURA.
echo    To stop: press Ctrl+C in this window.
echo  ============================================================
echo.
goto :eof

:check_system
set "AURA_CHECK_FAILED="
echo  Checking your computer is ready for AURA...
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  [PROBLEM] Node.js was not found.
  echo  AURA needs Node.js 20 or newer: https://nodejs.org (LTS version).
  echo  Install it, close this window, and double-click startup.bat again.
  set "AURA_CHECK_FAILED=1"
  goto :eof
)
for /f "tokens=*" %%v in ('node --version') do echo  [OK] Node.js %%v
where npm >nul 2>nul
if errorlevel 1 (
  echo  [PROBLEM] npm was not found (it installs together with Node.js).
  echo  Please reinstall Node.js from https://nodejs.org
  set "AURA_CHECK_FAILED=1"
  goto :eof
)
for /f "tokens=*" %%v in ('npm --version') do echo  [OK] npm %%v
if not exist "package.json" (
  echo  [PROBLEM] package.json not found. Double-click startup.bat from
  echo  inside the AURA project folder (the folder containing README.md).
  set "AURA_CHECK_FAILED=1"
  goto :eof
)
echo  [OK] AURA project files found
call :setup_env
goto :eof

:setup_env
if exist ".env" (
  echo  [OK] Settings file .env found
) else if exist ".env.example" (
  copy ".env.example" ".env" >nul
  echo  [OK] Created your settings file .env from .env.example
  echo       Check DATABASE_URL in Notepad only if your database is unusual.
) else (
  > ".env" echo DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
  echo  [OK] Created a default settings file .env
)
REM Read DATABASE_URL so we know whether a remote database was configured
set "DATABASE_URL="
if exist ".env" for /f "usebackq tokens=1,* delims==" %%A in (".env") do if /i "%%A"=="DATABASE_URL" set "DATABASE_URL=%%B"
goto :eof

:pick_port
REM Pick the first free port from %AURA_PORT% upwards (fixes "port already
REM in use" exits that previously looked like "nothing happened").
for /L %%P in (%AURA_PORT%,1,3010) do (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, %%P); $l.Start(); $l.Stop(); exit 0 } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    set "AURA_PORT=%%P"
    set "AURA_URL=http://localhost:%%P"
    echo  [OK] Using port %%P - AURA will open at http://localhost:%%P
    goto :eof
  )
  echo  [Note] Port %%P is busy, trying the next one...
)
echo  [PROBLEM] Ports %AURA_PORT%-3010 are all busy.
echo  Close other AURA windows/programs using them, then run startup.bat again.
set "AURA_CHECK_FAILED=1"
goto :eof

:pg_reachable
set "PG_OK="
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $c = New-Object System.Net.Sockets.TcpClient; $iar = $c.BeginConnect('127.0.0.1', 5432, $null, $null); if (-not $iar.AsyncWaitHandle.WaitOne(1500)) { $c.Close(); exit 1 }; $c.EndConnect($iar); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 set "PG_OK=1"
goto :eof

:wait_for_pg
for /L %%I in (1,1,30) do (
  call :pg_reachable
  if defined PG_OK goto :eof
  timeout /t 1 /nobreak >nul
)
goto :eof

:setup_database
set "AURA_DB_MODE=local"
echo.
echo  [Database] Trying to give AURA its long-term database (PostgreSQL)...
REM Remote DATABASE_URL? Don't touch local services - just try the schema.
if defined DATABASE_URL (
  echo !DATABASE_URL! | findstr /i "127.0.0.1 localhost" >nul
  if errorlevel 1 goto :push_schema
)
echo  [Database] Step 1 of 4: Is PostgreSQL already running on this PC?
call :pg_reachable
if defined PG_OK goto :push_schema
echo  [Database] Not yet. Step 2 of 4: Trying Docker...
call :try_docker
if defined PG_OK goto :push_schema
echo  [Database] Step 3 of 4: Trying your installed PostgreSQL service/programs...
call :try_pg_service
if defined PG_OK goto :push_schema
call :try_pg_ctl
if defined PG_OK goto :push_schema
echo  [Database] Step 4 of 4: No PostgreSQL could be started on this PC.
echo.
echo  ============================================================
echo    RESULT: LOCAL FILE MODE - this is NOT a failure.
echo    AURA will work fully and save everything to:
echo       aura-workspace\.aura-data.json
echo    To use PostgreSQL later: install/start PostgreSQL or Docker
echo    Desktop, then restart AURA. AURA switches automatically.
echo  ============================================================
goto :eof

:try_docker
where docker >nul 2>nul
if errorlevel 1 (
  echo  [Database] Docker is not installed - skipping.
  goto :eof
)
docker info >nul 2>nul
if errorlevel 1 (
  echo  [Database] Docker is installed but Docker Desktop is not running.
  echo             Start Docker Desktop if you want database mode, or just
  echo             carry on - Local File Mode needs nothing.
  goto :eof
)
docker ps -a --filter "name=aura-postgres" --format "{{.Names}}" | findstr /x "aura-postgres" >nul 2>&1
if not errorlevel 1 (
  echo  [Database] Starting the existing AURA database container...
  docker start aura-postgres >nul 2>&1
) else (
  echo  [Database] Creating the AURA database container (first time only)...
  docker run -d --name aura-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=app_db -p 5432:5432 postgres:16-alpine > "logs\docker-postgres.log" 2>&1
  if errorlevel 1 (
    echo  [Database] Docker could not create the container. See logs\docker-postgres.log
    goto :eof
  )
)
call :wait_for_pg
if defined PG_OK echo  [Database] Docker PostgreSQL is up.
goto :eof

:try_pg_service
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s = Get-Service -ErrorAction SilentlyContinue | Where-Object { $_.Name -like 'postgresql*' } | Select-Object -First 1; if (-not $s) { exit 1 }; if ($s.Status -ne 'Running') { try { Start-Service $s.Name -ErrorAction Stop } catch { exit 2 } }; exit 0" >nul 2>&1
set "SVC_EXIT=%ERRORLEVEL%"
if "%SVC_EXIT%"=="2" echo  [Database] A PostgreSQL service exists but Windows would not start it. Tip: right-click startup.bat, "Run as administrator", or start it in Services.
if "%SVC_EXIT%"=="1" echo  [Database] No PostgreSQL Windows service found - skipping.
call :wait_for_pg
if defined PG_OK echo  [Database] Your PostgreSQL service is up.
goto :eof

:try_pg_ctl
if not exist "C:\Program Files\PostgreSQL" (
  echo  [Database] No PostgreSQL programs found in Program Files - skipping.
  goto :eof
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem 'C:\Program Files\PostgreSQL' -Recurse -Filter pg_ctl.exe -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName" > "logs\pgctl.txt" 2>nul
set "PGCTL="
set /p PGCTL=<"logs\pgctl.txt"
if not defined PGCTL (
  echo  [Database] PostgreSQL folder exists but pg_ctl.exe was not found.
  goto :eof
)
for %%I in ("%PGCTL%") do set "PGBIN=%%~dpI"
echo  [Database] Found PostgreSQL programs: !PGBIN!
if not exist ".aura-postgres-data\PG_VERSION" (
  echo  [Database] Preparing a private AURA database folder (first time)...
  "!PGBIN!initdb.exe" -D "%CD%\.aura-postgres-data" -U postgres --auth=trust > "logs\initdb.log" 2>&1
  if errorlevel 1 (
    echo  [Database] Could not prepare the database folder. See logs\initdb.log
    goto :eof
  )
)
"!PGCTL!" -D "%CD%\.aura-postgres-data" -o "-p 5432" -l "logs\postgres.log" start >nul 2>&1
call :wait_for_pg
if defined PG_OK (
  "!PGBIN!createdb.exe" -h 127.0.0.1 -p 5432 -U postgres app_db >nul 2>&1
  echo  [Database] PostgreSQL started from Program Files.
)
goto :eof

:push_schema
REM v3: drizzle-kit push is NO LONGER used at startup. It failed on real PCs
REM while "Pulling schema from database..." (hard-coded config URL ignored
REM .env; schema-pull issues on new PostgreSQL) and the old launcher then
REM stopped the whole app. AURA now creates its own tables: this script uses
REM the exact DATABASE_URL from .env, prints the REAL error, never prompts.
echo  [Database] Making sure AURA's tables exist (app-managed, no drizzle-kit)...
if not exist "scripts\ensure-db.mjs" (
  echo  [Database] scripts\ensure-db.mjs is missing from this copy of AURA.
  echo             Copy the ENTIRE updated AURA project (not just startup.bat),
  echo             then run startup.bat again. Starting in LOCAL FILE MODE now.
  set "AURA_DB_MODE=local"
  goto :eof
)
node "scripts\ensure-db.mjs" > "logs\schema.log" 2>&1
set "SCHEMA_EXIT=%ERRORLEVEL%"
type "logs\schema.log"
if "%SCHEMA_EXIT%"=="0" (
  set "AURA_DB_MODE=postgres"
  echo  [Database] RESULT: PostgreSQL ready - AURA will store data in the database.
  goto :eof
)
echo  [Database] The database could not be used - the REAL reason is in the
echo             [ERR] line above and in logs\schema.log (e.g. wrong password
echo             in .env). This does NOT stop AURA:
echo             starting in LOCAL FILE MODE - every feature still works,
echo             saved to aura-workspace\.aura-data.json
set "AURA_DB_MODE=local"
goto :eof

:open_browser
echo  Your browser will open automatically in a few seconds...
start "" /min cmd /c "timeout /t 6 /nobreak >nul & start %AURA_URL%"
goto :eof

REM ---------------------------- endings ----------------------------

:npm_failed
echo.
echo  [PROBLEM] Installing AURA's parts failed (npm install).
echo  Check your internet connection, then run: startup.bat install
pause
goto :bye

:build_failed
echo.
echo  [PROBLEM] Building AURA failed - the real error is printed above.
echo  See README.md section 18, then run: startup.bat install
pause
goto :bye

:server_failed
echo.
echo  ============================================================
echo    [PROBLEM] AURA's server stopped with error code %SERVER_EXIT%.
echo    (If you pressed Ctrl+C yourself to stop AURA, ignore this.)
echo.
echo    Most common causes, in order:
echo      1. The build is old/broken  -> run: startup.bat install
echo      2. Dependencies are damaged -> run: startup.bat install
echo      3. Scroll up: the first red/error line above this box is
echo         the real reason. Database detail: logs\schema.log
echo    Then run startup.bat again and choose the same option.
echo  ============================================================
pause
goto :bye

:failed
echo.
echo  AURA could not start yet - the [PROBLEM] line above says exactly why
echo  and what to do. Nothing was changed on your computer.
pause
goto :bye

:stopped
echo.
echo  AURA has stopped. Close this window, or double-click startup.bat to start again.
pause

:bye
REM Anti-flash: a double-clicked window must never close before you can read
REM why. (Set AURA_NO_PAUSE=1 before running to skip this from scripts.)
if not defined AURA_NO_PAUSE (
  echo.
  echo  ------------------------------------------------------------
  echo   This window stayed open on purpose so you can read what
  echo   happened above. Press any key to close it.
  echo  ------------------------------------------------------------
  pause >nul
)
endlocal
exit /b 0

:bye_silent
endlocal
exit /b 0
