# koord.sh <python-datei mit s=... Änderungen> "<Nachricht>": nur Leitung/oberer Teil
set -e; cd "${KOORD:?Worktree des Branches koordination}"
for i in 1 2 3; do git fetch -q fork koordination; git checkout -q --detach FETCH_HEAD; python3 "$1"; git add -A
git commit -qam "Koordination: Leitung, $2"
git push -q fork HEAD:refs/heads/koordination 2>/dev/null && { git log -1 --oneline; exit 0; }; done; echo GESCHEITERT; exit 1
