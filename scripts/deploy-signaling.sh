#!/bin/bash
set -e

ENVIRONMENT=${1:-production}
CONFIG_FILE="./config/signaling.${ENVIRONMENT}.json"

echo "Deploying signaling server to ${ENVIRONMENT}..."

if [ ! -f "$CONFIG_FILE" ]; then
  echo "Config file not found: $CONFIG_FILE"
  exit 1
fi

npm run build

cp $CONFIG_FILE ./dist/signaling-server/config.json

if [ "$ENVIRONMENT" == "production" ]; then
  pm2 delete mesh-cdn-signaling 2>/dev/null || true
  pm2 start ./dist/signaling-server/index.js --name mesh-cdn-signaling
  pm2 save
  echo "Signaling server started with PM2"
else
  node ./dist/signaling-server/index.js
fi