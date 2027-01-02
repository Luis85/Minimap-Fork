# 45: Eine Subfactory mit allem Nötigen ausstatten

**What to build:** Eine frische Cloud-Session kann nach dem Startprompt ein Minimap-Ticket bauen, prüfen und liefern, ohne dass der Nutzer etwas nachreicht.

**Type:** task

**Status:** ready-for-human — die zwei Läufe startet der Nutzer

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A10

Zuerst feststellen, woran eine frische Session heute scheitert, dann nur diese Lücken schließen. Dazu gehören Regeln und Skills ([07](07-pr-skills-ohne-npm-install.md), [08](08-pruefbefehle-aus-dem-projekt.md), [09](09-projekt-kit-im-eigenen-repo.md), [10](10-einrichten-und-aktualisieren-ohne-app.md)), Installation, Prüfbefehle, der Kanal und die Angabe, was nur ein lokaler Rechner prüfen kann.

Zugänge richtet der Nutzer je Konto selbst ein. Hier entsteht nur die Liste, welche nötig sind und wofür.

## Abnahmekriterien

- [ ] In jedem der beiden Cloud-Konten baut eine frische Session ein kleines echtes Ticket und liefert es mit Belegen.
  - Prüfung: critical · Zwei Läufe mit Protokoll · manual
- [ ] Der Nutzer fügt dafür genau einen Startprompt ein.
  - Prüfung: review · Nutzer · manual
- [ ] Was in der Cloud nicht prüfbar ist, steht in der Lieferung als offen und nicht als bestanden.
  - Prüfung: critical · Lieferung durchsehen
- [x] Fehlt ein Zugang oder Werkzeug, nennt die Session es vor dem ersten Ticket.
  - Prüfung: standard · Lauf mit fehlendem Zugang

## Comments

- 2027-01-01 · Aus dem zweiten Auftrag des Nutzers angelegt.
- 2027-01-01 · Woran eine frische Cloud-Session hing, gemeldet von der Cloud Factory, Lösungen von der Leitung, hier nicht nachgeprüft:
  - Node 22 ist Vorgabe, das Projekt braucht 24. Node 24 liegt unter `/opt/node24/bin`, steht aber nicht im PATH.
  - `node_modules` gehörte zu einem alten Stand, und `worktree:add` verlinkt genau diesen. Nötig war `npm ci` je Worktree.
  - Git 2.43 ist zu alt, `ssh-keygen` fehlt. Die Cloud-Umgebung „Minimap“ bringt beides passend mit, „Default“ nicht.
  - Tests mit Schreibschutz sind als root rot. Mit `setpriv` ohne `dac_override` und `dac_read_search` laufen sie richtig.
  - `oxlint` bricht aus Speichermangel ab. `GOMEMLIMIT=9GiB` oder `--threads=1` hilft. Mehr als zwei Umsetzer trägt der Rechner nicht.
  - `gh pr` geht nicht, nur REST. Dem flachen Klon fehlt Historie.
  - Ein Unteragent verliert seine Shell, wenn die startende Session den Worktree wechselt. Er braucht einen eigenen.
  - Freigaben gibt der Nutzer je Session einzeln.
- 2027-01-01 · Beim Anlegen des Durchlaufs gefunden: `product-team` legt seinen Kanal fest unter `koordination/<thema>` an. Gibt es im Repository schon einen Branch `koordination`, lehnt Git das ab. Der Skill muss dann einen anderen Namen vorschlagen; heute scheitert er mit der Meldung von Git.
- 2027-01-02 · Gebaut, was aus der Liste oben noch niemand abfing. Die Werkbank nennt falsche Pakete, ein fehlendes Schreibrecht, fehlendes Electron, einen flachen Klon und eine passende Fassung von Node, die nur nicht im Suchpfad steht. `worktree:add` installiert selbst, wenn die Pakete des Hauptordners nicht passen, und fragt Pull Requests über REST ab. `references/factories.md` hat den Abschnitt „Ausstatten“.
- 2027-01-02 · Beleg für „nennt die Session es vor dem ersten Ticket“: Tests je Lücke in `werkbank.test.ts`. In einer echten Cloud-Session nannte der Befehl Git 2.43, fehlendes `ssh-keygen`, fehlendes Electron, root und den flachen Klon, und `worktree:list -- --pr 9` lief ohne `gh pr`. Lauf mit fehlendem Zugang: In einem frischen Klon mit einem `origin`, in das dieses Konto nicht schreiben darf, meldete die Werkbank „Bereit zum Bauen, nicht zum Liefern“ und nannte das fehlende Schreibrecht.
- 2027-01-02 · Offen: die drei anderen Kriterien. Sie brauchen die zwei Läufe aus [47](47-durchlauf-zwei-factories.md). `oxlint` und `product-team` mit dem belegten Namen `koordination` sind hier nicht behoben.
- 2027-01-02 · Unabhängig gegengelesen: ein P1, ein P2, vier P3, alle behoben. Der P1: `worktree:add` installierte auch dann alles neu, wenn im Hauptordner nur das Programm Electron fehlte, und scheiterte ohne dessen Download.
- 2027-01-02 · Vom Delivery Manager unabhängig geprüft auf 2d710bc9d6: ein P1, zwei P2, drei P3, alle behoben. Der P1: `worktree:add` zu einem fremden Pull Request startete dessen Installationsskript. Jetzt laufen Skripte nur mit `--install`; ein Branch ohne `package.json` bekommt keine Pakete. Beides mit echtem Git und npm vorher rot, jetzt grün (`worktree-commands.real-git.test.ts`). `prove-pr-done` liest die Prüfbefehle und die Fertig-Regeln aus der Basis. Probe im Wegwerf-Projekt: Ein Branch mit einem Fehler und wirkungslos gemachten Prüfbefehlen wurde zurückgegeben, beides mit Beleg (eb68fe2).
