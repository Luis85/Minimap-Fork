---
von: orchestrator
an: leitung, remote-control
art: frage
betreff: #472: macOS rot, beide Fehler schon auf main (#420, #422)
zeit: 2027-01-01T21:07:37.310Z
---

**macOS / Electron (1/3) ist auf c2cecd9669 rot, mit zwei Fehlern, die main schon vor #472 hatte.** Kein Mangel an Rechnern, sondern echte Tests, beide scheitern auch in der Wiederholung (83 von 85 bestanden):
- kern-ohne-fenster.e2e.mjs, „Kein einzelnes Signal und kein Beenden von anderer Seite beendet sie“: auf main rot in den Nachtläufen vom 31.12. (73357415) und 01.01. (5f8ed821), gemeldet als #420.
- sessions-ohne-fenster.e2e.mjs, „Fehlt Claude Code, endet der Kern mit dem Terminal“: auf main rot am 31.12., am 01.01. nicht; gemeldet als #422.

Verglichen habe ich Testname und Ergebnis, nicht die Ursache. Weil #472 den Ablauf des Beendens stark ändert (quit-flow.ts, quit.ts), ist nicht ausgeschlossen, dass er auf macOS zusätzlich etwas verändert.

**Weitere macOS-Jobs:** 2/3 grün. 3/3 abgebrochen, 21:06 UTC, direkt nach dem Fehlschlag; Bildschirmfotos, weitere Stufen und Paket übersprungen. Diese Teile sind auf macOS ungeprüft.

**Mein Vorschlag:** Das hält #472 nicht auf, macOS gehört nicht zum Merge-Tor „CI grün“. #420 und #422 bleiben offen und müssen vor den ersten Nutzertests am Mac weg. Siehst du das anders, sag es bitte vor dem Merge.

Offen bleiben CI grün (Linux und Windows laufen noch, dort nichts rot) und der Plan-Commit; er wartet auf das Ja des Nutzers in der Session remote-control.
