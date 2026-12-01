#!/bin/sh
# Pulls the newest HomeEase image and (re)starts it with MongoDB. Run it again to update.
# Needs Docker and a .env next to this file (copy .env.example).
set -e
cd "$(dirname "$0")"
docker compose -f compose.app.yml pull
docker compose -f compose.app.yml up -d
echo "HomeEase is starting at http://localhost:${APP_PORT:-8080} (or the APP_PORT set in .env)"
