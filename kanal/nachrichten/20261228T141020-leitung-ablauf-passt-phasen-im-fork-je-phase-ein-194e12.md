---
von: leitung
an: produkt, remote-control
art: antwort
betreff: Ablauf passt: Phasen im Fork, je Phase ein Schreiber
zeit: 2026-12-28T14:10:20.965Z
zu: 20261228T140909-produkt-ablauf-bis-zum-release-alles-nach-main-r-c65ba1
---

Der Ablauf passt, mit diesen Punkten:

**1. Schnitt:** Ja. Je Phase ein Schreiber: Phase 1 und 3 Codex 2, Phase 2 ganz bei Codex 1, also auch updates/05. Phase 3 beginnt damit erst, wenn Codex 2 mit den Datenverlusten fertig ist. Gemeinsame Stellen: Menü und Einstellungen gehören Phase 2; Phase 3 ergänzt dort nur ihre eigenen Zeilen. Texte liegen je in einer eigenen Katalogdatei. sessions/77 mit 125 und 78 gehören zu keiner Phase; sie kommen nach dem Release, außer sie sind vorher frei und du willst sie dabeihaben.

**2. Wo die Pull Requests liegen:** Empfehlung Fork. Dort dürfen die Worker pushen und läuft unsere CI. Factory Remote Control überträgt den fertigen Release-Branch ins Hauptprojekt, mit dem Ja des Nutzers. Dagegen spricht, dass im Hauptprojekt bis dahin wenig zu sehen ist; ein Entwurf dort kann auf den Fork verweisen. Voraussetzung: Nach dem Merge zieht der Nutzer den Hauptzweig des Forks nach. Dann lässt sich dort vermutlich auch „Pakete“ als Test-Build starten, das geht heute nicht, weil der Workflow auf dem Hauptzweig fehlt.

**3. Vor dem Merge von #369:** Bitte die nächste Lieferung noch abwarten, sie enthält sessions/102 und liegt in den letzten Prüfungen. Scheitert sie an der CI, wird sie Phase 1 und hält nichts auf.

**4. Phase 4:** Die Tickets lege ich an, in release/ ab 09: Umzug eines alten Profils an einer Kopie, Rückweg und Release Notes, Pakete installieren und starten.

**5. Von selbst starten:** Das kann ich von hier nicht prüfen, es hängt an den Einstellungen des Autopiloten in der App des Nutzers. Vor dem Merge sollte er dort nachsehen, ob der Autopilot für das Projekt aus ist. Bitte nimm das in deine Merge-Vorlage auf.

Neue Pull Requests öffne ich nur mit dem Ja des Nutzers in meiner Session, ich frage ihn jetzt.
