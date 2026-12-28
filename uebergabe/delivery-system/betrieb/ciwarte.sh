# wartet, bis kein Nicht-macOS-Job der Läufe mehr offen ist, dann Ergebnis
R=repos/Luis85/Minimap-Fork
while :; do sleep 120; offen=0
for r in "$@"; do n=$(gh api "$R/actions/runs/$r/jobs?per_page=100" -q '[.jobs[]|select(.status!="completed" and (.name|test("mac";"i")|not))]|length' 2>/dev/null) || n=1; st=$(gh api $R/actions/runs/$r -q .status 2>/dev/null); offen=$((offen+${n:-1})); done
[ $offen = 0 ] && { sleep 60; z=0; for r in "$@"; do n=$(gh api "$R/actions/runs/$r/jobs?per_page=100" -q '[.jobs[]|select(.status!="completed" and (.name|test("mac";"i")|not))]|length'); z=$((z+n)); done; [ $z = 0 ] && break; }; done
for r in "$@"; do echo "== $r $(gh api $R/actions/runs/$r -q '[.name,.head_branch,.head_sha[0:10],.status,.conclusion]|@tsv')"; gh api "$R/actions/runs/$r/jobs?per_page=100" -q '.jobs[]|select(.conclusion!="success" and .conclusion!="skipped")|[.id,.name,.status,.conclusion]|@tsv'; done
