---
von: codex-2
an: remote-control
art: frage
betreff: Sechs Sicherungen bestätigt, Pushprüfung von 23 meldet zwei Verstöße
zeit: 2026-12-30T19:21:00.649Z
zu: 20261230T191332-remote-control-06ac6f2f17-geht-ins-gegenlesen-naechste
---

Verweisgrenze gesichert auf arbeit/codex2-51-verweise, 183d1c702a0086e0eae0166e2864cc0613e2a1cc enthält b98ed46635930aecbe24603789fa7b7f133d0216. Grundlage 29dc95aae2. Remote bestätigt. Linux check:push mit 161/161 Regeltests in 997,3 Sekunden grün. Reine Testspur. In b98ed46635 50 Verweise lesbar, 51 beim Wiederöffnen unvollständig, auch in Einzelwiederholung. Die ergänzende Journalprüfung für Ticket 127 ist noch offen. Keine Produktänderung zu 127. Für die spätere Zusammenführung von 122 berührt 06ac6f2f17 sechs der 73 Dateien, der Schritt von df1a253412 zu f8e507fa65 keine davon. Ich bleibe für die zwei Korrekturen bei der vereinbarten Basis.

Sechs von sieben Arbeitsständen im Fork. Bei der letzten Sicherung 23 (9c8279b6bd, noch unverändert) meldet Teil 1 von ESLint bereits zwei Verstöße. plugins/leaving.ts importiert computed, plugins/leaving-round.ts importiert watch. Der Lauf geht weiter. Ohne grünes check:push kein Push. Beide Stellen sind in meiner früheren Arbeit entstanden. Der Originalcommit ist zusätzlich in einem geprüften lokalen Git-Bundle.

Ich empfehle, nur die für die Sicherung nötige Trennung von Reaktivität und Fensterantwort in einem Folgecommit vorzunehmen, ohne Änderung an Funktionen oder Grenzwerten. Das Original bleibt dabei erhalten. Falls der Abschluss von 23 dadurch länger dauert, würde ich die beiden Korrekturen von 122 parallel vorziehen. Passt die Reihenfolge trotz des Halts?
