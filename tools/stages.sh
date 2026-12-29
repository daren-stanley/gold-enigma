#!/bin/sh
# Rebuilds data/city.* and data/pass.* from the Slideways game.  sh tools/stages.sh PATH_TO_SLIDEWAYS PATH_TO_SLIDEWAYSPOCKETGARAGE     (needs playwright and Chrome)
set -e; H=$(cd "$(dirname "$0")/.." && pwd); SW=$(cd "$1" && pwd); PG=$(cd "$2" && pwd); T=$(mktemp -d)
node "$H/tools/city-source.mjs" "$SW" "$T/sw"; mkdir "$T/b"; cp -r "$PG/tracks" "$T/b/"
sed "s#chromium.launch({ args: \['--use-gl=swiftshader'#chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader'#" "$PG/tools/bake_scenery.mjs" > "$T/b/bake.mjs"
(cd "$T/b" && PLAYWRIGHT=${PLAYWRIGHT:-/opt/npm-tools/node_modules/playwright} node bake.mjs ../sw akiba hr_down)
cd "$H"; node tools/tiles.mjs "$T/b/scenery/akiba.bin" data/city.bin n 1000; node tools/tiles.mjs "$T/b/scenery/hr_down.bin" data/pass.bin d 240
node -e "for (const [a, b] of [['akiba', 'city'], ['hr_down', 'pass']]) require('fs').writeFileSync('data/' + b + '.line.json', JSON.stringify(JSON.parse(require('fs').readFileSync('$PG/tracks/' + a + '.json')).line.map((p) => [p[0], p[1], p[2]])))"
node tools/ground.mjs city; node tools/ground.mjs pass; node tools/spots.mjs; rm -rf "$T"
