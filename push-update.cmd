@echo off
rem Commits everything in this folder and pushes it to GitHub. Double-click after each update.
rem It runs itself a second time so the window always stays open, and saves what happened to push-log.txt.
if /i not "%~1"=="run" (
  cd /d "%~dp0"
  call "%~f0" run > "%~dp0push-log.txt" 2>&1
  type "%~dp0push-log.txt"
  echo.
  echo The window stays open so you can read it. Press any key to close.
  pause >nul
  exit /b
)
setlocal
cd /d "%~dp0"
set "PATH=%PATH%;%ProgramFiles%\Git\cmd;%ProgramFiles%\GitHub CLI;%LocalAppData%\Programs\Git\cmd"
echo Spire Run Advisor: pushing to GitHub...
echo Folder: %CD%
echo.
where git >nul 2>nul
if errorlevel 1 goto :nogit
git config --global --get-all safe.directory 2>nul | findstr /x /c:"%CD:\=/%" >nul || git config --global --add safe.directory "%CD:\=/%"
git config core.fileMode false
git config core.autocrlf false
rem Commits use your GitHub username and its no-reply email (never your own email).
git config user.name "fnooah"
git config user.email "fnooah@users.noreply.github.com"
set "VER=update"
powershell -NoProfile -Command "$m = Select-String -Path 'web\app.js' -Pattern 'APP_VERSION = .([0-9.]+).'; if ($m) { $m.Matches[0].Groups[1].Value }" > "%TEMP%\sra_ver.txt" 2>nul
set /p VER=<"%TEMP%\sra_ver.txt"
echo Version: %VER%
git add -A
if errorlevel 1 goto :addfail
git diff --cached --quiet
if not errorlevel 1 goto :nothing
git commit -q -m "Spire Run Advisor v%VER%"
if errorlevel 1 goto :commitfail
echo Committed v%VER%.
goto :push
:nothing
echo Nothing new to commit.
:push
git push origin main
if errorlevel 1 goto :pushfail
echo.
rem Put the ready-to-run zip on the repo's Releases page, so anyone can download the exe there.
set "ZIP=Spire Run Advisor v%VER%.zip"
set "GH_PROMPT_DISABLED=1"
echo Adding the download to the Releases page...
if not exist "%ZIP%" goto :noziprel
where gh >nul 2>nul
if errorlevel 1 goto :nogh
gh release view "v%VER%" >nul 2>nul <nul
if not errorlevel 1 goto :hasrel
powershell -NoProfile -Command "(Get-FileHash -Algorithm SHA256 -LiteralPath '%ZIP%').Hash.ToLower()" > "%TEMP%\sra_sha.txt" 2>nul <nul
echo Checksum done. Uploading...
set "SHA="
set /p SHA=<"%TEMP%\sra_sha.txt"
rem The release notes come from this version's section of CHANGELOG.md.
powershell -NoProfile -Command "$t = Get-Content -Raw -Encoding UTF8 'CHANGELOG.md'; $m = [regex]::Match($t, '(?ms)^## v%VER%\s*$(.*?)(?=^## |\z)'); $n = if ($m.Success) { $m.Groups[1].Value.Trim() } else { 'Download the zip below, unzip it, and run the exe.' }; ($n + [Environment]::NewLine + [Environment]::NewLine + 'Download the zip below, unzip it, and run Spire Run Advisor.exe (or press Update in the advisor).' + [Environment]::NewLine + [Environment]::NewLine + 'SHA256: %SHA%') | Set-Content -Encoding UTF8 '%TEMP%\sra_notes.txt'" <nul
gh release create "v%VER%" "%ZIP%" --title "Spire Run Advisor v%VER%" --notes-file "%TEMP%\sra_notes.txt" <nul
if errorlevel 1 goto :relfail
echo Release v%VER% published with the zip.
goto :done
:hasrel
echo Release v%VER% is already on GitHub. Updating its patch notes...
powershell -NoProfile -Command "$t = Get-Content -Raw -Encoding UTF8 'CHANGELOG.md'; $m = [regex]::Match($t, '(?ms)^## v%VER%\s*$(.*?)(?=^## |\z)'); if ($m.Success) { ($m.Groups[1].Value.Trim() + [Environment]::NewLine + [Environment]::NewLine + 'Download the zip below, unzip it, and run Spire Run Advisor.exe (or press Update in the advisor).') | Set-Content -Encoding UTF8 '%TEMP%\sra_notes.txt' }" <nul
if exist "%TEMP%\sra_notes.txt" gh release view "v%VER%" --json body -q ".body" <nul > "%TEMP%\sra_old.txt" 2>nul
if exist "%TEMP%\sra_notes.txt" findstr /r /c:"SHA256: [0-9a-f]" "%TEMP%\sra_old.txt" >> "%TEMP%\sra_notes.txt"
if exist "%TEMP%\sra_notes.txt" gh release edit "v%VER%" --notes-file "%TEMP%\sra_notes.txt" <nul
goto :done
:noziprel
echo Note: %ZIP% isn't in this folder, so no download was added to Releases.
goto :done
:nogh
echo Note: GitHub CLI isn't installed, so no download was added to Releases.
goto :done
:relfail
echo Note: couldn't publish the release. Open PowerShell, run:  gh auth login   then try again.
:done
rem Older zips go into "old versions" so only the newest sits next to this file.
if not exist "%ZIP%" goto :tidydone
for %%F in ("Spire Run Advisor v*.zip") do if /i not "%%~nxF"=="%ZIP%" (
  if not exist "old versions" mkdir "old versions"
  move /y "%%F" "old versions\" >nul && echo Moved %%~nxF to old versions.
)
:tidydone
echo.
echo ==========================================
echo  SUCCESS: pushed to GitHub
echo  https://github.com/fnooah/spire-run-advisor
echo ==========================================
exit /b 0
:nogit
echo FAILED: Git isn't installed. Ask Claude Code to install it.
exit /b 1
:addfail
echo FAILED: git add failed (see above).
exit /b 1
:commitfail
echo FAILED: the commit failed (see above).
exit /b 1
:pushfail
echo.
echo ==========================================
echo  FAILED: the push didn't go through.
echo  Open PowerShell, run:  gh auth login
echo  then double-click this file again.
echo ==========================================
exit /b 1
