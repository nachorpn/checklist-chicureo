#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[[ "$(git branch --show-current)" == "optimizacion-segura-gestark-diseno-lab-20261210" ]] || { echo "Rama incorrecta"; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo "Repositorio con cambios locales"; exit 1; }
command -v firebase >/dev/null
command -v python3 >/dev/null
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/src" "$work/public"
git archive HEAD | tar -x -C "$work/src"
curl --fail --silent --show-error 'https://gestark-lab.web.app/__/firebase/init.json' -o "$work/lab-config.json"
curl --fail --silent --show-error 'https://gestark-lab.web.app/gestark-push-config.json' -o "$work/lab-push.json"
git show 2f0d942ae039dddb18ae27c127db61e79c239b6e:gestark-push-config.json > "$work/prod-push.json"
python3 scripts/preparar-diseno-lab.py "$work"
# Preview in the Lab project; leave stable hosting, rules and Functions untouched.
firebase hosting:channel:deploy diseno-premium --project gestark-lab --config "$work/firebase-design-lab.json" --expires 7d
