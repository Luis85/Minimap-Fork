# Tore gegen eine geprüfte Basis, dann Push und CI
S=${ARBEIT:?Ordner für Protokolle}; B=$1; Z=$2; F=https://github.com/Luis85/Minimap-Fork
MINIMAP_KLEINER_RECHNER=0 npm run -s typecheck >$S/tc.log 2>&1; a=$?; export MINIMAP_KLEINER_RECHNER=1
npm run -s quality:static >$S/st.log 2>&1; b=$?; npm run -s quality:change -- --base $B >$S/qc.log 2>&1; c=$?
npm run -s check:push -- --basis=$B >$S/cp.log 2>&1; d=$?; echo "tc $a static $b qc $c cp $d"
[ "$a$b$c$d" = 0000 ] || { for l in tc st qc cp; do echo "== $l"; tail -n 25 $S/$l.log; done; exit 1; }
git push -q $F HEAD:refs/heads/$Z && git rev-parse HEAD
for w in electron-e2e checks; do x=""; [ $w = electron-e2e ] && x="-f inputs[systeme]=alle"; gh api -X POST repos/Luis85/Minimap-Fork/actions/workflows/$w.yml/dispatches -f ref=$Z $x && echo "CI $w"; done
