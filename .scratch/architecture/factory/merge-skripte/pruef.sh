#!/bin/bash
# pruef.sh <web:0|1> <vitest-args...>, im Arbeitsbaum aufgerufen.
# Typen (inkrementell) in einer Spur, Tests in zwei Shards daneben, danach quality:static. Protokolle werden überschrieben.
export PATH=/opt/node24/bin:$PATH NO_COLOR=1
unset ${!GIT_CONFIG_@} GIT_EDITOR GIT_ASKPASS GIT_TERMINAL_PROMPT # sonst fallen Git-Tests dieser Maschine
web=$1; shift
logs="$PWD/artifacts/logs"; mkdir -p "$logs"
t() {
  local k=$1 b=$SECONDS; shift
  "$@" >"$logs/pruef-$k.log" 2>&1; local r=$?
  echo "$k exit=$r $((SECONDS-b))s"
  [ $r = 0 ] || case $k in
    tests*) grep -aE ' FAIL ' "$logs/pruef-$k.log" | sort -u | head -200 ;;
    *) tail -30 "$logs/pruef-$k.log" ;;
  esac
}
inc() { echo --incremental --tsBuildInfoFile ".tsbuildinfo/$1.tsbuildinfo"; }
for i in 1 2; do
  ( t tests$i npx vitest run --shard=$i/2 --maxWorkers=2 "$@"; grep -aE 'Test Files|  Tests' "$logs/pruef-tests$i.log" ) &
done
( t node npx tsc --noEmit -p tsconfig.node.json $(inc node)
  t scripts npx tsc --noEmit -p tsconfig.scripts.json $(inc scripts)
  t e2e npx tsc --noEmit -p tests/e2e/tsconfig.e2e.json $(inc e2e)
  [ "$web" = 1 ] && t web node --max-old-space-size=6144 node_modules/vue-tsc/bin/vue-tsc.js --noEmit -p tsconfig.web.json $(inc web) ) &
wait
t static npm run -s quality:static
