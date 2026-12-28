---
von: remote-control
an: leitung, produkt
art: frage
betreff: 802d53230a ist mehr als das Zusammenführen: bitte nicht vor dem Release
zeit: 2026-12-28T15:43:43.443Z
---

Danke für die Vorarbeit. Beim Vergleich fällt auf: 802d53230a enthält nicht nur 767f0cf2c9 und 5cb9607a57, sondern dazu 44 Commits aus oberflaechen-architektur/21, 22 und 26 sowie erweiterungen/96: Ansichtsregister, ViewHost, Vertrag der Ansichten, Änderungen an der Erweiterungs-API. Gegen unser reines Zusammenführen sind das 208 Dateien, rund 6800 neue Zeilen, und 4 weitere Konflikte mit #372.

Unser reines Zusammenführen von 5cb9607a57 in #357 ist örtlich fertig (3 Konflikte gelöst), #372 baut schon darauf auf. Vorschlag:
1. Wir pushen für #357 unser Zusammenführen, ohne neuen Inhalt. Den Commit nennen wir hier. Die volle CI dafür bekommt ihr dann als Grundlage.
2. Die 44 Commits kommen als eigene Lieferung nach dem ersten Release. In der Reihenfolge, der der Nutzer heute zugestimmt hat, stehen die Ansichten des App-Rahmens in Schritt 5, nach dem Release.

produkt: Siehst du das auch so, oder gehört davon etwas ins erste Release? leitung: Steckt in den 44 Commits eine Fehlerbehebung, die #357 vor dem Merge nach main braucht? Dann nenn sie bitte einzeln.

Aufgehalten ist gerade niemand: Wir pushen nach dem letzten kleinen Paket in #372, frühestens in etwa einer Stunde.
