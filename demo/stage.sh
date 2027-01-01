#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
node demo/rules.cjs
npm --prefix functions/import-of run prepare-model
mkdir -p demo/import-of
cp functions/import-of/{index.js,model.cjs,plan.cjs,service.js,package.json} demo/import-of/
ln -sfn ../../functions/import-of/node_modules demo/import-of/node_modules
cd demo
export HOME="$(pwd)/home"
mkdir -p "$HOME"
export CI=true FIREBASE_CLI_DISABLE_USAGE=1
export NO_PROXY=localhost,127.0.0.1 no_proxy=localhost,127.0.0.1
unset GOOGLE_APPLICATION_CREDENTIALS FIREBASE_TOKEN
exec node_modules/.bin/firebase emulators:start --config firebase.json --project demo-gestark --only auth,firestore
