#!/bin/sh
# Bouwt de hele app naar dist/.
set -e
cd "$(dirname "$0")"
[ -d bron/voortgang/node_modules ] || (cd bron/voortgang && npm ci)
(cd bron/voortgang && npm run build)
rm -rf dist && cp -r app dist && cp -r bron/voortgang/dist dist/voortgang && touch dist/.nojekyll
cd dist
LIJST=$(find . -type f ! -name sw.js ! -name .nojekyll ! -name OFL.txt | sort)
V=$(cat $LIJST sw.js | sha256sum | cut -c1-10)
B=$(echo "$LIJST" | sed "s/.*/'&'/" | paste -sd, -)
sed -i.bak "s/__VERSIE__/$V/; s#/\*BESTANDEN\*/#'./',$B#" sw.js && rm sw.js.bak
