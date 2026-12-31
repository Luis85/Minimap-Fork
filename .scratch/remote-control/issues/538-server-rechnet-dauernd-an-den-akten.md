---
stage: verify
---

# 538: Der Server liest ununterbrochen die Akten der Pull Requests in allen Arbeitskopien

**What to build:** Der Server rechnet nur, wenn sich etwas ändert. In Ruhe braucht er höchstens 5 % eines Kerns, auch mit 40 Arbeitskopien und offener Handyseite.

**Type:** bug

**Blocked by:** –

**Status:** ready-for-agent

Verwandt: performance/18 (#448, half hier nicht), 399 (Prüfung gesperrter Pfade), 363

## Befund

**Gemessen** am laufenden Server auf `c192afbe31`, 31.12.2026:

- 15:11 bis 15:31 Uhr: 66 bis 114 % eines Kerns im Mittel, einzelne Proben der Umsetzung bis 180 %. Vorher, auf `11c809e3e1`: 98 %.
- In 30 Sekunden rund 327.000 Leseaufrufe, 280 MB aus dem Speicher, nichts von der Platte. Offen waren dabei die Ordner `.minimap` quer über die Arbeitskopien.
- Bestand: rund 5.550 Akten in allen Arbeitskopien zusammen.
- Aufzeichnung des Servers über 60 Sekunden: 37,0 s Rechenzeit im Hauptthread, davon nur 0,15 s einem benannten Vorgang zugeordnet. Ein Halt mit 686 ms zu Beginn der Aufzeichnung. `git.listWorktrees` lief 90-mal.

| Stelle im Hauptthread | Zeit samt Aufgerufenem (überschneidet sich) |
| --- | --- |
| `idOf`, `placeAt`, `existing`, `heldPlace` (Ort und Kennung jedes Ordners über dem Pfad, je ein `stat`) | bis 9,3 s |
| `stat` allein | 7,3 s |
| `closed`, `credentials`, `isListed`, `compiled` (Liste gesperrter Dateien) | bis 4,0 s |
| `knownAt`, `parseRecord` (Akte lesen und parsen) | je 1,1 s |

**Folgerung:** `knownAt` und `parseRecord` dürften bei unveränderten Dateien gar nicht laufen. Das Gedächtnis aus performance/18 greift am Server also nicht oder verfällt ständig.

**Vermutet, zuerst prüfen:** `checkCredentials` in `record-memory.ts` verwirft alles, sobald `credentialsNow()` ein anderes Objekt liefert. Entsteht die Liste öfter neu, obwohl ihr Inhalt gleich ist, wird jedes Mal alles neu gelesen. Dass `compiled` so viel Zeit braucht, passt dazu. Andere Möglichkeiten: Der Wächter meldet dauernd etwas, `stamp` fehlt, oder das Lesen geht an `held` vorbei.

## Abnahmekriterien

- [x] Die Ursache ist nachgestellt: ein Test mit mehreren Arbeitskopien, ohne Änderung an Dateien, zählt die Leseaufrufe je Durchgang. Vor der Korrektur rot.
  - Prüfung: critical · Test
- [x] Ohne Änderung liest ein weiterer Durchgang keine Akte und parst keine. Ändert sich eine, wird nur diese gelesen.
  - Prüfung: critical · Test
- [x] Ändert sich die Liste der Zugangsdaten wirklich, gilt weiter nichts Gelesenes. Kein heute gesperrter Pfad wird lesbar.
  - Prüfung: critical · vorhandene Tests unverändert grün, unabhängig gegengelesen
  - Beleg: `tests/unit/main/project-map/closed-records.platform.test.ts`; zweimal unabhängig gegengelesen (31.12.2026), auch der Löschschutz
- [x] Dauernd laufende Arbeit dieser Art trägt in der Aufzeichnung einen Namen, damit so ein Fall künftig sofort auffällt.
  - Prüfung: standard · Unit-Test
- [ ] Am Server des Nutzers nach dem Einspielen: höchstens 5 % eines Kerns in Ruhe, gemessen über eine Minute; höchstens 15 %, während Sessions in Arbeitskopien schreiben.
  - Prüfung: critical · Messung der Projektleitung

## Comments

- 31.12.2026, 15:33 Uhr, Projektleitung: Angelegt, dringend. 399 (die Prüfung selbst billiger machen) bleibt in 0.1.1; hier geht es darum, dass sie nicht dauernd läuft.
- 31.12.2026, Umsetzung: Kriterien 1, 2 und 4 belegt. Bei 3 fehlt noch das unabhängige Gegenlesen, bei 5 die Messung am Server.
  - **Ursache, nachgestellt:** `projectPullRequests` (`src/main/pull-requests/files.ts`) legte je Aufruf ein neues Gedächtnis an. Die Projektkarte (`src/main/project-map/index.ts`) las damit bei jeder Meldung alle Akten aller Arbeitskopien neu. Zweite Stelle: Ein gefiltertes Lesen in `record-memory.ts` verwarf die übrigen Akten des Ordners; das trifft die Features der Pull Requests bei mehreren offenen Umgebungen.
  - **Widerlegt:** `credentialsNow()` liefert dasselbe Objekt, solange der Inhalt gleich ist (`src/main/data-folder/credentials.ts`).
  - **Gemessen** an diesem Repository mit 58 Ordnern, Lesen der Akten allein: vorher je Durchgang 5.551 Akten, 5,1 bis 7,2 s; danach ab dem zweiten 0 Akten, rund 0,12 s.
  - Dass die Projektkarte die Last am Server war, hat sich nicht bestätigt; siehe den nächsten Eintrag. Die Aufzeichnung nennt jetzt `project-map.read`, `pull-requests.records` und `pull-requests.features`.
  - Kriterium 1 und 2: `tests/unit/main/project-map/unchanged-records.test.ts`, vorher rot mit 12 statt 0 Akten je Durchgang. Kriterium 3: `tests/unit/main/project-map/closed-records.platform.test.ts`, vorhandene Tests unverändert grün; das Gegenlesen steht aus, darum offen. Kriterium 4: dazu `tests/unit/main/ipc/plugins/pull-requests/recording.test.ts`.
- 31.12.2026, Umsetzung, zweiter Teil: Der Fehler der Projektkarte war echt, aber voraussichtlich nicht die Last am Server. **Sehr wahrscheinlich** kommt sie vom Löschschutz im Takt der Workflow-Läufe; am Server selbst gemessen ist auch das noch nicht.
  - **Ursache, nachgestellt:** Alle 5 s versucht `releaseCommits` (`src/main/workflows/git/commit-workspace.ts`), die Worktrees beendeter Läufe zu entfernen. Der Löschschutz (`src/main/app/pr-removal.ts`) legte je Versuch einen neuen Dienst an und las alle Akten aller Arbeitskopien. Hält er einen Worktree, wiederholte sich das in jedem Takt.
  - **Korrektur:** Der Löschschutz merkt sich Gelesenes, aber nur ein Ja gilt daraus. Frei gibt allein ein vollständiges frisches Lesen wie bisher. Vergebliche Versuche kommen nach dem nächsten Takt immer seltener, höchstens alle fünf Minuten; ein neuer Stand des Laufs oder ein Neustart versucht es sofort.
  - Belege: `tests/unit/main/app/protected-release.real-git.test.ts` (vorher rot, 90 statt 0 Akten je Takt), `tests/unit/main/app/pr-removal-remembered.test.ts`, für die Namen im Zusammenbau `tests/unit/main/app/compose-record-names.test.ts`.
  - Offen: Kriterium 3 (Gegenlesen, auch des Löschschutzes) und Kriterium 5 (Messung). Die Aufzeichnung nennt den Löschschutz `worktrees.protect-removal`.
- 31.12.2026, Umsetzung: Zweite Gegenlesung ohne Fund, der vor dem Merge zu beheben wäre; kein Weg entfernt jetzt etwas, das vorher stehen blieb. Ergänzt: ein Test, in dem ein Terminal erst während der Prüfung aufgeht.
  - Bekannter Rest: Gibt der Schutz frei und scheitert Git danach, liest jeder Versuch alles neu. Bei sechs solchen Worktrees sind das gerechnet 10 bis 14 % der Zeit, als Schub alle fünf Minuten.
  - Kriterium 5 misst die Projektleitung nach dem Einspielen. Vergleichswert vorher: 106 % eines Kerns, 538.000 Leseaufrufe in 30 s.
