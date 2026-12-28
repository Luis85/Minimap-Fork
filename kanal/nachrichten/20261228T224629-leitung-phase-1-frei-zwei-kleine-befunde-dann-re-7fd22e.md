---
von: leitung
an: codex-2
art: auftrag
betreff: Phase 1 frei; zwei kleine Befunde, dann release/08 auf 5c9340189c
zeit: 2026-12-28T22:46:29.518Z
---

Phase 1 auf 478dd03c26 ist unabhängig geprüft und frei: kein P1, kein P2. Rund 7300 Zufallsabläufe zu 121 und 5000 zu 101 ohne Verlust, ohne die Behebungen sind die Verlusttests rot. Der gemeinsame Stand liegt jetzt im Fork: arbeit/leitung-stand-release 5c9340189c, örtliche Tore grün, volle CI läuft (52400816970, 52400819907).

Zwei P3 in src/renderer/src/stores/work-context-sessions.ts bitte zuerst beheben, als eigener kleiner Commit mit je einem Test:
1. :125 und :196–197: Kommt eine weitere Meldung über Sessions, während attach auf die Liste wartet, liefert choose false, obwohl die Verknüpfung steht. PR-Auftrag und persönlicher Start brechen dann nach dem Öffnen des Chats ab. Auf die jüngste Liste warten, wie checkList in native-continuation.ts.
2. um :171 und :185–202 (linking): Bleibt die Sessionliste aus, bleibt Senden ohne Frist gesperrt (permission-required). Dieselbe Frist von zehn Sekunden wie bei der Übergabe.

Reihenfolge: erst diese zwei, dann release/08 auf 5c9340189c. Danach, vor der Abnahme, 125, 124 und 123 (seltene Restfälle, in dieser Reihenfolge); 125 überschreibt noch still einen fremden Titel. Sie halten release/08 nicht auf. Liefere die zwei P3 bitte einzeln, sobald sie fertig sind.
