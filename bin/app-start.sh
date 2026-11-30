#!/bin/sh
# Entrypoint for every Next.js service. Source is bind-mounted read-only at /src so
# that node_modules and .next never appear on the host; the build runs at start time
# because `next build` renders pages that read from the data source.
set -eu
: "${APP_NAME:?APP_NAME is required}"
# Build markers for the replicas (app-replica.sh): START records this start before the old READY goes, READY carries the
# BUILD_ID once the shared copy is complete; a replica takes a build only when READY is newer than START.
if [ -d /build ]; then date +%s > /build/START; rm -f /build/READY; fi
mkdir -p /app /out
cd /app
find . -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
cp -r /src/. /app/
if [ ! -d node_modules/next ]; then
  npm ci --no-audit --no-fund
fi
log="/out/build-${APP_NAME}.txt"
npm run build >"$log" 2>&1 || { cat "$log"; exit 1; }
cat "$log"
if [ -d /build ]; then
  rm -rf /build/.next
  cp -r .next /build/.next
  cat .next/BUILD_ID > /build/READY
fi
exec npm start
