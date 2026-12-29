#!/bin/sh
set -e

if [ "$1" = "ws" ]; then
  exec npm run ws:start
fi

# Schema first, then bring up both internal processes and the single public proxy.
npx prisma db push --skip-generate
if [ "${RUN_SEED:-false}" = "true" ]; then
  npm run db:seed || true
fi

WS_PORT=3001 npm run ws:start &
NEXT_PORT=3002 npx next start -p 3002 &
node server/proxy.mjs
