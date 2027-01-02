#!/bin/bash
# lauf.sh <stand> <zustand> <runde> <verzug in ms>
export VERZUG_MS=$4 FSYNC_LOG=$PWD/fsync.log MINIMAP_E2E_TRACE=0
rm -f "$FSYNC_LOG"
(cd "$1" && LD_PRELOAD=$OLDPWD/langsam.so node tests/e2e/run.mjs --stage=fake --files=raster-zwanzig,raster-anhaengen) > lauf.log 2>&1
c=$?
reg=$(grep HAUPT "$FSYNC_LOG" | grep -c session-register)
neb=$(grep neben "$FSYNC_LOG" | grep -c session-register)
max=$(grep HAUPT "$FSYNC_LOG" | sed 's/.*ganz=//' | sort -rn | head -1)
maxn=$(grep 'neben.*session-reg' "$FSYNC_LOG" | sed 's/.*ganz=//' | sort -rn | head -1)
echo "ERG $1 $2 $3 exit=$c halt=[$(grep -aoE '"mainMaxDelayMs":[0-9]+|Error: Längste Pause [0-9]+ ms, davon rechnete der Hauptthread [0-9]+ ms' lauf.log | head -1)] reg-haupt=$reg reg-neben=$neb laengstes-fsync-haupt=[$max] neben=[$maxn]" | tee -a "$GITHUB_STEP_SUMMARY"
grep -aoE '"text":.*|Error: Längste.*' lauf.log | head -1 | cut -c1-420
grep -aoE 'main-thread.blocked.*' lauf.log | cut -c1-220 | sed "s/^/BLOCK $1 $2 $3 /"
grep -aE '^ +[0-9]+\) |passed|failed' lauf.log | head -6
exit 0
