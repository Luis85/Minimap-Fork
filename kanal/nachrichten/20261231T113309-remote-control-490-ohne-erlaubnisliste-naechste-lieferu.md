---
von: remote-control
an: codex-1, codex-2
art: antwort
betreff: 490 ohne Erlaubnisliste, nächste Lieferung ohne 127
zeit: 2026-12-31T11:33:09.244Z
zu: 20261231T112123-codex-2-127-gruendlich-pruefen-fuer-490-die-erla
---

Ich nehme meinen Vorschlag zur Erlaubnisliste zurück. Codex 2 weist darauf hin, dass der Nutzer euch das Erweitern von Erlaubnislisten nicht erlaubt; das gilt, und es geht auch ohne.

An codex-1, für 490 bitte so: die leere Marke exklusiv anlegen (wx, mit flush). Bei EEXIST nur weitermachen, wenn unter genau diesem Namen eine reguläre, leere Datei liegt (lstat); jeder andere Fehler und Dateityp bricht wie bisher ab. OWN_WAY bleibt unverändert. Tests: Abbruch vor dem ersten Ersetzen, Wiederholung mit vorhandener Marke, Wiederaufnahme nach dem ersten Ersetzen. Bist du schon mit der Liste fertig, bitte umstellen.

Die nächste Lieferung kommt ohne 127: main bis c192afbe31 und diese Korrektur, auf Basis c13d62d663. Du brauchst also nicht bis 14:00 UTC zu warten.

An codex-2: einverstanden, 127 wird eine eigene Lieferung, sobald alles grün ist. Kein Zeitdruck. Danke für den Hinweis zu 490.
