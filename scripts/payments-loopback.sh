#!/usr/bin/env bash
set -eu
unset GOOGLE_APPLICATION_CREDENTIALS FIREBASE_TOKEN HTTP_PROXY HTTPS_PROXY ALL_PROXY
export NO_PROXY=localhost,127.0.0.1 FIRESTORE_EMULATOR_HOST=127.0.0.1:8189 FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9198 GCLOUD_PROJECT=demo-inbox
: "${FIRESTORE_JAR:?Local Firestore emulator jar required}"
: "${AGCH_BASE:?Clean base checkout required}"
for port in 8189 9198; do
 if (echo >/dev/tcp/127.0.0.1/$port) 2>/dev/null; then echo "Port already in use"; exit 1; fi
done
tmp=$(mktemp -d)
java -jar "$FIRESTORE_JAR" --host 127.0.0.1 --port 8189 --project_id demo-inbox --rules rules/gestark-v45.txt >"$tmp/firestore" 2>&1 &
fire=$!
node -e "require('./node_modules/firebase-tools/lib/emulator/auth/server.js').createApp('demo-inbox',2).then(a=>a.listen(9198,'127.0.0.1'))" >"$tmp/auth" 2>&1 &
auth=$!
trap 'kill "$fire" "$auth" 2>/dev/null || true; rm -rf "$tmp"' EXIT
for port in 8189 9198; do
 for i in {1..50}; do
  if ! kill -0 "$fire" "$auth" 2>/dev/null; then tail "$tmp/"*; exit 1; fi
  if curl --silent --max-time 1 "http://127.0.0.1:$port/" >/dev/null; then break; fi
  sleep .25
 done
 curl --silent --max-time 1 "http://127.0.0.1:$port/" >/dev/null || exit 1
done
node "${1:-scripts/payments-lab.cjs}"
