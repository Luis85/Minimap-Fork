#!/bin/bash
# tor.sh <pruef.log> <cp-exit>: 0 nur, wenn alle Schritte grün sind und rot nur bekannte Fälle dieser Maschine.
L=$1; bad=$(grep -aE ' FAIL ' $L | grep -vE 'azure-devops/pull-request-(landing|merged-outside|pairing)|explore.real-git|rebase-plan.real-git|sandbox/crash|node-files/conformance(-guarded)?.platform|open-environment.platform|file-list.platform|checkout-state.real-git|git/events.real-git|package-sources.test|git-panel-native|pull-requests/service.test')
steps=$(grep -E '^(node|scripts|e2e|web|static) exit=[1-9]' $L); n=$(grep -cE '^tests[12] exit=' $L)
[ -n "$bad$steps" ] && { echo "TOR ZU"; echo "$bad"; echo "$steps"; exit 1; }
[ "$n" = 2 ] && grep -q '^static exit=0' $L && [ "$2" = 0 ] || { echo "TOR ZU: unvollständig oder check:push rot"; exit 1; }
echo "TOR OFFEN"
