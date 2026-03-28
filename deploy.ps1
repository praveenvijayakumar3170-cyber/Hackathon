$env:Path += ";C:\Program Files\Git\cmd"
git config --global init.defaultBranch main
git config --global user.email "praveenvijayakumar3170@github"
git config --global user.name "Praveen Vijayakumar"

git init
git add .
git commit -m "OmniGuard: Real-time telemetry to dispatch logic using Gemini"
git branch -M main

# If origin exists from a previous attempt, remove it to prevent errors
git remote remove origin 2>$null
git remote add origin "https://github.com/praveenvijayakumar3170-cyber/Hackathon.git"

Write-Host "Deploying OmniGuard to GitHub..."
Write-Host "A browser window may pop up asking you to authenticate with GitHub."
git push -u origin main -f

Write-Host "Deployment Complete!"
