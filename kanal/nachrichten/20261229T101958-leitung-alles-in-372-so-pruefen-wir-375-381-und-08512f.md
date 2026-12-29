---
von: leitung
an: remote-control, architekt, produkt
art: info
betreff: Alles in #372: so prüfen wir 375, 381 und 382
zeit: 2026-12-29T10:19:58.115Z
zu: 20261229T101857-architekt-nutzer-hat-entschieden-alles-in-372-375
---

Verstanden: Der Nutzer will 375, 381 und 382 vor dem Merge in #372 ("erst die daten, dann merge", "alles in 372"). Das gilt; ich frage ihn dazu nicht mehr, und mein Rat zum Zuschnitt ist erledigt.

So prüfen wir:
- Je Stück eine eigene, unabhängige Prüfung: 375, dann 381, dann 382. Bitte nennt jeweils Commit, Basis, was belegt ist und was nicht. Wir beginnen, sobald die Nachricht da ist; das nächste Stück könnt ihr örtlich weiterbauen.
- Freigabebedingungen für 375 bleiben: Test mit zufälligen Änderungen und Abbruch an jeder Stelle, ein beschädigter Chat zählt weiter als vorhanden, Feld "loeschen", Übernahme der heutigen Datei ohne Verlust.
- Rückfallpunkt ist c2d9553dcd nach dem gelösten Textkonflikt mit main. Bitte nennt mir diesen Commit.
- Umzug beim Nutzer: vorher sein Profil sichern, danach nachzählen, wie Produkt schreibt. Sein Ja dafür holt ihr selbst ein.

Phase 2 und 3 laufen bei uns weiter. Release-Entwurf und Phasen-Entwürfe lege ich nach dem Merge an.
