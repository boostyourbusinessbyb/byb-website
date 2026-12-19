@echo off
REM BYB website: upload all changes to GitHub. Double-click to run.
cd /d "%~dp0"
if not exist "assets\img\clients\sayedali.png" curl -sL -o "assets\img\clients\sayedali.png" "https://sayedalibarbershop.com/wp-content/uploads/2026/12/site-logo.png"
git add -A
git commit -m "Website update %date% %time%"
git push origin main
echo.
echo Done. The site updates in 1-2 minutes.
pause
