@echo off
setlocal EnableExtensions
cd /d "%~dp0"

title Rythu Sahayam - Developer Runner ^& Checker

echo ============================================================
echo   Rythu Sahayam - Developer Run ^& Check Tool
echo ============================================================
echo.

if not exist ".env.local" if exist ".env.example" copy /Y ".env.example" ".env.local" >nul

where node >nul 2>nul
if errorlevel 1 goto :no_node

if not exist "node_modules" (
  echo [INFO] Installing npm dependencies...
  call npm install
  if errorlevel 1 goto :failed
)

if /I "%~1"=="dev" goto :run_dev
if /I "%~1"=="check" goto :quick_check
if /I "%~1"=="full" goto :full_check
if /I "%~1"=="e2e" goto :run_e2e
if /I "%~1"=="pipeline" goto :run_pipeline

:menu
echo Choose an option:
echo   [1] Start Local Dev Server (http://localhost:5173)
echo   [2] Quick Check (typecheck + lint + production build)
echo   [3] Full Check (Quick Check + Vitest + Python pytest + dry-run CLI)
echo   [4] Run Playwright E2E ^& Responsive Tests
echo   [5] Run Python Gov Intelligence Dry-Run (fixtures)
echo   [0] Exit
echo.
set "CHOICE="
choice /C 123450 /N /M "Enter choice [1-5, 0]: "
if errorlevel 255 exit /b 0
if errorlevel 6 exit /b 0
if errorlevel 5 goto :run_pipeline
if errorlevel 4 goto :run_e2e
if errorlevel 3 goto :full_check
if errorlevel 2 goto :quick_check
if errorlevel 1 goto :run_dev
exit /b 0

:no_node
echo [ERROR] Node.js not found in PATH. Install Node.js 22+ first.
if "%~1"=="" pause
exit /b 1

:run_dev
echo.
echo [RUN] Starting Vite dev server (Press Ctrl+C to stop)...
call npm run dev
goto :done

:quick_check
echo.
echo [1/3] Running TypeScript typecheck...
call npm run typecheck
if errorlevel 1 goto :failed

echo.
echo [2/3] Running ESLint...
call npm run lint
if errorlevel 1 goto :failed

echo.
echo [3/3] Running production build...
call npm run build
if errorlevel 1 goto :failed

echo.
echo [PASS] Quick check succeeded!
goto :done

:full_check
echo.
echo [1/5] Running TypeScript typecheck...
call npm run typecheck
if errorlevel 1 goto :failed

echo.
echo [2/5] Running ESLint...
call npm run lint
if errorlevel 1 goto :failed

echo.
echo [3/5] Running production build...
call npm run build
if errorlevel 1 goto :failed

echo.
echo [4/5] Running Vitest unit ^& security tests...
call npm test
if errorlevel 1 goto :failed

echo.
echo [5/5] Checking Python automation tests ^& dry-run CLI...
where python >nul 2>nul
if errorlevel 1 goto :skip_python
python -m pytest automation/tests -v
if errorlevel 1 goto :failed
python -m automation.cli --dry-run --fixtures
if errorlevel 1 goto :failed
goto :full_done

:skip_python
echo [WARN] Python not found in PATH; skipping automation checks.

:full_done
echo.
echo [PASS] Full verification succeeded!
goto :done

:run_e2e
echo.
echo [RUN] Running Playwright E2E ^& responsive tests...
call npx playwright test
if errorlevel 1 goto :failed
echo.
echo [PASS] Playwright tests passed!
goto :done

:run_pipeline
echo.
where python >nul 2>nul
if errorlevel 1 goto :no_python
echo [RUN] Running Python government scheme pipeline (dry-run fixtures)...
python -m automation.cli --dry-run --fixtures
if errorlevel 1 goto :failed
echo.
echo [PASS] Dry-run completed!
goto :done

:no_python
echo [ERROR] Python not found in PATH.
goto :failed

:failed
echo.
echo [FAIL] One or more checks failed.
if "%~1"=="" pause
exit /b 1

:done
echo.
if "%~1"=="" pause
exit /b 0
