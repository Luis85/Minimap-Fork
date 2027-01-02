# 45: Eine Subfactory mit allem Nötigen ausstatten

**What to build:** Eine frische Cloud-Session kann nach dem Startprompt ein Minimap-Ticket bauen, prüfen und liefern, ohne dass der Nutzer etwas nachreicht.

**Type:** task

**Status:** needs-triage

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

**Anforderungen:** A10

Zuerst feststellen, woran eine frische Session heute scheitert, dann nur diese Lücken schließen. Dazu gehören Regeln und Skills ([07](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/07-pr-skills-ohne-npm-install.md), [08](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/08-pruefbefehle-aus-dem-projekt.md), [09](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/09-projekt-kit-im-eigenen-repo.md), [10](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/issues/10-einrichten-und-aktualisieren-ohne-app.md)), Installation, Prüfbefehle, der Kanal und die Angabe, was nur ein lokaler Rechner prüfen kann.

Zugänge richtet der Nutzer je Konto selbst ein. Hier entsteht nur die Liste, welche nötig sind und wofür.

## Abnahmekriterien

- [ ] In jedem der beiden Cloud-Konten baut eine frische Session ein kleines echtes Ticket und liefert es mit Belegen.
  - Prüfung: critical · Zwei Läufe mit Protokoll · manual
- [ ] Der Nutzer fügt dafür genau einen Startprompt ein.
  - Prüfung: review · Nutzer · manual
- [ ] Was in der Cloud nicht prüfbar ist, steht in der Lieferung als offen und nicht als bestanden.
  - Prüfung: critical · Lieferung durchsehen
- [ ] Fehlt ein Zugang oder Werkzeug, nennt die Session es vor dem ersten Ticket.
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
