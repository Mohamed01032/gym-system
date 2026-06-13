@echo off
title GitHub Deployment Automator
echo ===================================================
echo   Deploying Gym Management System to GitHub
echo ===================================================

:: Check if git is initialized
if not exist .git (
    echo [1/4] Initializing Local Git Repository...
    git init
    git branch -M main
) else (
    echo [1/4] Git repository already initialized.
)

:: Create basic .gitignore if not exists
if not exist .gitignore (
    echo node_modules/ > .gitignore
    echo backend/database.sqlite >> .gitignore
    echo backend/node_modules/ >> .gitignore
    echo frontend/node_modules/ >> .gitignore
    echo .env >> .gitignore
)

:: Add and commit files
echo [2/4] Staging and Committing files...
git add .
git commit -m "Deploy GMS with browser localstorage database fallback"

echo.
echo ===================================================
echo   Please create a new repository on your GitHub account
echo   (e.g., named "gym-system") and copy its URL.
echo ===================================================
echo.

set /p REPO_URL="Enter your GitHub Repository URL (e.g. https://github.com/username/gym-system.git): "

:: Bind remote origin
git remote remove origin >nul 2>&1
git remote add origin %REPO_URL%

echo [3/4] Pushing source code to 'main' branch...
git push -u origin main --force

echo [4/4] Deploying compiled frontend to 'gh-pages' branch...
git subtree push --prefix frontend/dist origin gh-pages

echo ===================================================
echo   DEPLOYNMENT SUCCESSFUL!
echo   
echo   Last Step:
echo   1. Go to your repository on GitHub.com
echo   2. Go to Settings -> Pages
echo   3. Under "Build and deployment" -> Source: Deploy from a branch
echo   4. Select Branch: "gh-pages" and Folder: "/ (root)"
echo   5. Click Save.
echo.
echo   Your live site will be ready at:
echo   https://<your-username>.github.io/<repo-name>/
echo ===================================================
pause
