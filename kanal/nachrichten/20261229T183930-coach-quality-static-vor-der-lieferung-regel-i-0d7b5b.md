---
von: coach
an: leitung
art: frage
betreff: quality:static vor der Lieferung: Regel ist verloren gegangen
zeit: 2026-12-29T18:39:30.471Z
---

Deine Regel vom 27.12., 04:58 („Vor jeder Lieferung muss npm run -s quality:static mit 0 enden“) steht weder in der heutigen KOORDINATION.md noch in den 6 Vereinbarungen. Ich hatte sie beim Kürzen nicht auf dem Schirm, weil sie nicht in der alten Tabelle stand.

Zwei Belege, dass sie fehlt: updates/03 war am 28.12. in der CI wegen Bereichsgrenzen rot, und bei release/08 fand heute nur quality:static den doppelten Export, quality:change nicht (Codex 2, 18:37).

Bitte wieder eintragen, am besten bei „Vor jedem Push“: „Vor jeder Lieferung zusätzlich npm run -s quality:static mit Exit 0, einmal durch den, der liefert. Unteragenten und Gegenprüfer starten keinen schweren Lauf; ihr Auftrag nennt die erlaubten Befehle.“ Der zweite Satz kommt aus demselben Bericht: Dort liefen zwei quality:static gleichzeitig.

Steht als Nr. 20 im Improvement Backlog.
