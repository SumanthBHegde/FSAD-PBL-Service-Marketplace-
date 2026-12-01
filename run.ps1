# Pulls the newest HomeEase image and (re)starts it with MongoDB. Run it again to update.
# Needs Docker and a .env next to this file (copy .env.example).
Set-Location $PSScriptRoot
docker compose -f compose.app.yml pull
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
docker compose -f compose.app.yml up -d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Output "HomeEase is starting at http://localhost:8080 (or the APP_PORT set in .env)"
