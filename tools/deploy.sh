#!/bin/sh
# Publish this folder to GitHub Pages on biyoun98-lab/hikaya-agentic-web.
#
# The token is read from a private vault file and never printed. The repository must
# already exist and be public; the token must allow Contents and Pages on it.
#
#   sh tools/deploy.sh /home/sandbox/.vault/<entry>/password
set -eu

TOKEN_FILE="${1:?give the path of the vault file that holds the token}"
OWNER="biyoun98-lab"
REPO="hikaya-agentic-web"

if [ ! -r "$TOKEN_FILE" ]; then
  echo "No token file at $TOKEN_FILE" >&2
  exit 1
fi

# The remote URL carries the token, so keep git from writing it to .git/config.
git remote remove origin 2>/dev/null || true
git remote add origin "https://${OWNER}:$(cat "$TOKEN_FILE")@github.com/${OWNER}/${REPO}.git"

git push -u origin HEAD:main

# Ask Pages to serve main from the repository root. Idempotent: a 409 means it is on.
curl -sS -o /tmp/pages.json -w "pages: %{http_code}\n" -X POST \
  -H "Authorization: Bearer $(cat "$TOKEN_FILE")" \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2022-11-28" \
  "https://api.github.com/repos/${OWNER}/${REPO}/pages" \
  -d '{"source":{"branch":"main","path":"/"}}'

head -c 400 /tmp/pages.json; echo

# The token is in the remote URL; take it out again.
git remote set-url origin "https://github.com/${OWNER}/${REPO}.git"
echo "Pushed. The site should answer at https://${OWNER}.github.io/${REPO}/ in a minute or two."
