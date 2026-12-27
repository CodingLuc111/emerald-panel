#!/bin/sh
set -e

if [ "$1" = "ws" ]; then
  exec npm run ws:start
fi

npx prisma db push --skip-generate
if [ "${RUN_SEED:-false}" = "true" ]; then
  npm run db:seed || true
fi
exec npm run start
