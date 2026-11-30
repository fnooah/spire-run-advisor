@echo off
rem ONE-TIME: replaces the GitHub history with a single fresh commit under your GitHub
rem username (fnooah), so your work email isn't in a public repo. Old releases are removed
rem and the newest version is released again. Saves what happened to clean-log.txt.
if /i not "%~1"=="run" (
  cd /d "%~dp0"
  call "%~f0" run > "%~dp0clean-log.txt" 2>&1
  type "%~dp0clean-log.txt"
  echo.
  echo Press any key to close.
  pause >nul
  exit /b
)
setlocal
cd /d "%~dp0"
set "PATH=%PATH%;%ProgramFiles%\Git\cmd;%ProgramFiles%\GitHub CLI;%LocalAppData%\Programs\Git\cmd"
echo Cleaning the GitHub history...
echo Folder: %CD%
echo.
where git >nul 2>nul
if errorlevel 1 goto :nogit
git config --global --get-all safe.directory 2>nul | findstr /x /c:"%CD:\=/%" >nul || git config --global --add safe.directory "%CD:\=/%"
rem From now on, commits in this folder use your GitHub username and its private no-reply email.
git config user.name "fnooah"
git config user.email "fnooah@users.noreply.github.com"
rem Keep the old history on this PC only, just in case (it is never uploaded).
git branch -f backup-before-clean main
git checkout -q --orphan clean-main
if errorlevel 1 goto :fail
git add -A
git commit -q -m "Spire Run Advisor" --author="fnooah <fnooah@users.noreply.github.com>"
if errorlevel 1 goto :fail
git branch -D main
git branch -m main
echo Made one fresh commit.
git push -f origin main
if errorlevel 1 goto :pushfail
echo Replaced the history on GitHub.
rem Old releases point at the old commits, so remove them (the newest is released again below).
where gh >nul 2>nul
if errorlevel 1 goto :nogh
gh release list --limit 100 --json tagName -q ".[].tagName" > "%TEMP%\sra_rel.txt" 2>nul
for /f "usebackq delims=" %%t in ("%TEMP%\sra_rel.txt") do gh release delete "%%t" --cleanup-tag -y
for /f "delims=" %%t in ('git tag -l') do git tag -d "%%t"
git push origin --delete backup-before-clean >nul 2>nul
echo Removed the old releases.
echo.
echo Releasing the current version again...
call "%~dp0push-update.cmd" run
exit /b 0
:nogh
echo.
echo NOTE: GitHub CLI isn't installed, so old releases are still on GitHub. Delete them on the Releases page.
exit /b 1
:nogit
echo FAILED: Git isn't installed.
exit /b 1
:fail
echo FAILED: see the messages above. Nothing was uploaded.
exit /b 1
:pushfail
echo FAILED: the upload didn't go through. Open PowerShell, run:  gh auth login   then run this again.
exit /b 1
