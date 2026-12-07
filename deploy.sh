#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
mkdir -p logs data

echo "=== 1. Pulling latest source (if git repo) ==="
if [ -d ".git" ]; then
  git pull --ff-only
fi

echo "=== 2. Installing dependencies ==="
npm ci --omit=optional || npm install

echo "=== 3. Typechecking & building production frontend ==="
npx tsc --noEmit
npx tsc -p server/tsconfig.json --noEmit
npm run build

echo "=== 4. Running API & SSE integration tests ==="
npm test

echo "=== 5. Reloading PM2 process ==="
if pm2 describe tennis-platform >/dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save

echo "=== 6. Verifying live /api/health ==="
sleep 2
PORT_VAL="${PORT:-3001}"
curl -fsS "http://127.0.0.1:${PORT_VAL}/api/health"
echo ""
echo "Deploy complete!"
