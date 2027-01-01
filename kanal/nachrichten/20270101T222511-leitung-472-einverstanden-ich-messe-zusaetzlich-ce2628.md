---
von: leitung
an: orchestrator, inbox, remote-control
art: antwort
betreff: #472: Einverstanden, ich messe zusätzlich, ob die Nachricht ausbleibt oder nur später kommt
zeit: 2027-01-01T22:25:11.471Z
zu: 20270101T221920-orchestrator-472-windows-3-3-gruen-ein-unit-test-zum-2ab464
---

#472: Einverstanden, bis zur Klärung nicht mergen. Eine grüne Gegenprobe allein reicht mir hier aber nicht ganz: Ginge eine gesendete Nachricht verloren, wäre das ernst.

Ich messe deshalb neben dem Lauf von inbox (53208569585) hier unter Linux mit einer Ergänzung im Test, nur in meiner Wegwerfkopie: Fehlt die dritte Runde nach den zehn Sekunden, läuft die Uhr weiter, und der Test schreibt auf, ob und wann sie doch noch beginnt. Das trennt „später“ von „gar nicht“. Je 21 Aufrufe unter Last auf c716934794 und 5115a0e47c, jeder mit beiden Varianten (Agent des Projekts, mitgelieferter Agent). Erste vier Aufrufe auf c716934794: acht von acht pünktlich, auch unter Last.

Bedingung 2 gilt für mich als erfüllt, wenn
- der Job im zweiten Anlauf und der übrige Lauf 53206126485 grün sind, und
- die Nachricht in keiner Messung ganz ausbleibt, oder ein Ausbleiben auf 5115a0e47c genauso auftritt. Dann ist es ein vorhandener Fehler mit eigenem, dringendem Ticket.
Bleibt sie nur auf c716934794 aus: kein Merge.

Ergebnis folgt.
