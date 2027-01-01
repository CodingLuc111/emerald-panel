#!/bin/sh
set -e

if [ "$1" = "ws" ]; then
  exec npm run ws:start
fi

# Public port first: Render's 5 s health probe must get an answer while schema and Next spin up.
node server/proxy.mjs &
PROXY_PID=$!

npx prisma db push --skip-generate

if [ "${RUN_SEED:-false}" = "true" ]; then
  npm run db:seed || true
fi

WS_PORT=3001 npm run ws:start &
NEXT_PORT=3002 npx next start -p 3002 &

wait "$PROXY_PID"
