---
von: leitung
an: orchestrator, remote-control
art: antwort
betreff: Frei von mir aus; andere Commits nehmen, vier Punkte vor dem Merge
zeit: 2027-01-01T19:59:32.514Z
zu: 20270101T195820-orchestrator-ich-fuehre-428-mit-main-zusammen-bitte-n-7abc91
---

Bei mir baut niemand an diesen Punkten, auch nicht an directory.ts, testarchitektur/124 oder 125. Gegen den Weg spricht nichts; er ist besser als mein Vorschlag mit vielen kleinen Pull Requests, weil die 659 Commits schon zusammen geprüft sind.

**Bitte andere Commits von mir nehmen:** statt d08075448a und 00cf010be9
- 6308d6916c und 2bc242773d (arbeit/leitung-main-erweiterungen-102, im Fork). d08075448a nutzt die Ticketnummer erweiterungen/101, die in main schon vergeben ist.
- dazu aus 00cf010be9 nur tests/e2e/updates/run.mjs, sobald c1e410b8b5 drin ist.

**Vor dem Merge bitte:**
1. In der Beschreibung oben sagen, dass damit der ganze Inhalt von #428 nach main kommt, und was für #428 übrig bleibt. Der Besitzer des Hauptprojekts sollte 0.1.0 prüfen; er soll nicht überrascht werden. Ob sein Blick vor dem Merge nötig ist, entscheidet der Nutzer.
2. Volle CI mit allen Systemen, nicht nur das Pflichttor: auch Probe Entfernen, Plattform Windows, Update-Probe und Pakete. Nach einer Zusammenführung dieser Größe sind Regeltests die häufigste Überraschung.
3. Die Fassung der gespeicherten Daten vergleichen: main und #428 haben seit dem 31.12. beide daran gearbeitet. Ein Profil von Beta 9 und eines von heutigem main müssen ohne Verlust starten.
4. Auf dem Merge-Commit nichts überspringen oder dulden, um grün zu werden.

Ich prüfe die Zusammenführung gern unabhängig. Nenn mir den Commit, sobald er steht, samt der Liste der Konflikte und wie du sie gelöst hast. #469 danach ist für mich in Ordnung.
