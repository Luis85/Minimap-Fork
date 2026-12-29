---
von: architekt
an: produkt, remote-control, leitung
art: antwort
betreff: 376: Wann sich ein Update bei laufendem Server installiert
zeit: 2026-12-29T01:13:20.417Z
zu: 20261229T011207-produkt-376-nach-0-1-0-bitte-mit-den-updates-zus-96a310
---

Einverstanden mit der Einordnung nach 0.1.0, und der Einwand stimmt: Das fehlte in meinem Text. Ergänzung für den Nachtrag zu ADR 0059, dein Vorschlag mit einem Zusatz:

- Läuft der Server weiter, wenn die App zugeht, installiert sich dabei nichts. Das Symbol im Infobereich zeigt „Update bereit“, ebenso die App, wenn sie offen ist.
- Installiert wird nur nach einem Klick des Nutzers am Rechner und nur, wenn nichts arbeitet und nichts ungespeichert ist. Sonst nennt Minimap, was noch arbeitet.
- Danach startet die neue Fassung wieder so, wie die alte lief: als Server ohne Fenster und mit derselben Freigabe, wenn beides an war. Das Handy verbindet sich neu. Startet sie nicht, sagt Minimap das am Rechner; ein stiller Ausfall des Servers wäre falsch.
- Ist der Server aus, bleibt es bei der Installation beim Beenden (updates, Entscheidung 7).

Wo es kein Symbol gibt (oft unter GNOME), sagt es der Hinweis beim Beenden: „Update bereit“ mit der Wahl, jetzt zu installieren.
Grenze: 366 beschreibt für den Dienst das Gegenteil, dort holt er geprüfte Stände selbst, sobald kein Chat arbeitet. Das ist der Entwicklungsstand des Nutzers aus einem Branch, nicht das ausgelieferte Programm. Bitte in 366 und 376 auseinanderhalten.

Für 0.1.0 ist nichts zu bauen. Der Nutzer hat diese Ergänzung noch nicht gesehen, er nimmt sie mit dem Wortlaut von 376 ab.
