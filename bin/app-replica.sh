#!/bin/sh
# Replica entrypoint: shares the build of the primary service so every instance
# runs the same BUILD_ID, but keeps its own writable copy of .next and with it its own cache.
# The primary writes START at its beginning and READY (the BUILD_ID) after the shared copy. A replica
# takes a build only when READY is newer than START and START and READY stayed unchanged while it copied;
# a failed copy or a build replaced in between starts a new attempt. While the server runs, the replica
# watches the pair: as soon as the primary starts another build, the replica ends and Docker starts it
# again (restart policy), so it never keeps serving a build of an earlier generation.
set -eu
: "${APP_NAME:?APP_NAME is required}"
: "${INSTANCE:?INSTANCE is required}"
BUILD=${BUILD:-/build}
mkdir -p /app
cd /app
find . -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
cp -r /src/. /app/
primary=${APP_NAME%"$INSTANCE"}

# Prints "<START mtime>|<READY>" only when READY exists and is newer than START.
current() {
  [ -f "$BUILD/READY" ] && [ "$BUILD/READY" -nt "$BUILD/START" ] || return 1
  echo "$(stat -c %Y "$BUILD/START" 2>/dev/null)|$(cat "$BUILD/READY" 2>/dev/null)"
}
echo "warte auf den Build von $primary (Log: out/build-$primary.txt)"
while :; do
  until pair=$(current); do sleep 1; done
  ready=${pair#*|}
  rm -rf .next
  if ! cp -r "$BUILD/.next" .next; then echo "Kopie des Builds fehlgeschlagen, neuer Versuch"; sleep 1; continue; fi
  if [ "$(current)" != "$pair" ]; then echo "Build wurde waehrend des Kopierens ersetzt, neuer Versuch"; sleep 1; continue; fi
  if [ "$(cat .next/BUILD_ID 2>/dev/null)" != "$ready" ]; then echo "BUILD_ID der Kopie passt nicht zu READY, neuer Versuch"; sleep 1; continue; fi
  break
done
node node_modules/next/dist/bin/next start -p 3000 -H 0.0.0.0 &
server=$!
trap 'kill -TERM "$server" 2>/dev/null; wait "$server" 2>/dev/null; exit 0' TERM INT
echo "Build $ready gestartet; beobachte den Build von $primary"
while kill -0 "$server" 2>/dev/null && [ "$(current)" = "$pair" ]; do sleep 1; done
if kill -0 "$server" 2>/dev/null; then
  echo "$primary baut einen neuen Build; Neustart, um ihn zu uebernehmen"
  kill -TERM "$server"; wait "$server" 2>/dev/null || true
else
  echo "Server beendet; Neustart"
fi
exit 1
