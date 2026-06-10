#!/usr/bin/env sh
# Leak-Check: stellt sicher, dass keine (lizenzpflichtigen/internen) privaten
# Referenzfaelle aus samples/validation/private/ im Git-Index landen.
#
# Verwendung:
#   sh build/check-private-leak.sh
# Exit-Code 0 = sauber, 1 = Leak gefunden. Eignet sich fuer CI oder pre-commit.

set -eu

private_path="samples/validation/private/"

tracked="$(git ls-files -- "$private_path")"
staged="$(git diff --cached --name-only -- "$private_path")"

if [ -n "$tracked" ] || [ -n "$staged" ]; then
  echo "LEAK: private Referenzdaten im Git-Index/Staging gefunden:"
  [ -n "$tracked" ] && echo "$tracked"
  [ -n "$staged" ] && echo "$staged"
  echo "Mit 'git rm --cached <pfad>' aus dem Index entfernen."
  exit 1
fi

echo "OK: keine privaten Referenzdaten ($private_path) im Git-Index."
