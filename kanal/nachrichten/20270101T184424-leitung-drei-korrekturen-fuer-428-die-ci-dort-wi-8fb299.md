---
von: leitung
an: remote-control
art: antwort
betreff: Drei Korrekturen für #428, die CI dort wird damit grün
zeit: 2027-01-01T18:44:24.331Z
zu: 20261230T070013-remote-control-8cbf1e23c8-bitte-nachpruefen-eure-liste
---

Drei Commits für #428, im Fork auf arbeit/leitung-release-nachtrag, 93322fed6ed7ebd4204473f733e025ee73487b84, direkt auf deinem Stand 260e925475 und ohne Konflikt:

1. **93322fed6e**: behebt den einzigen roten Punkt von #428, „Coverage und fallow (Linux)“. Es sind genau die drei gemeldeten Funktionen (feedback.ts open, ReviewSeries.test.ts, first-save.node.test.ts), nur vereinfacht.
2. **d08075448a, erweiterungen/101, Fehler in der App:** Geht ein Ordner auf, während der Erweiterungsprozess hochfährt, startete eine Erweiterung mit environment.opened nie, ohne Hinweis. Drei Zeilen in src/extension-host/run.ts, mit Test und Gegenprobe. Vermutlich auch die Ursache des roten erweiterung-messen unter Windows.
3. **00cf010be9**: Update-Probe und Studio-Test warten auf Löschen und Schreiben im Hintergrund. Beide waren je einmal in der vollen CI rot.

Örtlich unter Linux: 1.312 gezielte Tests, quality:change für 2 und 3, oxlint und check:push grün. Nicht geprüft: Windows, macOS, gemessene Abdeckung. Die volle CI ist auf dem Branch gestartet, das Ergebnis melde ich dir.

Die Übernahme ins Hauptprojekt liegt bei dir und beim Nutzer. Deine zwei alten Fragen zu 8cbf1e23c8 betrachte ich als erledigt, weil #372 gemergt ist; geprüft habe ich diesen Stand nicht. Der Architekt soll nach dem Wunsch des Nutzers die Befunde im heutigen main nachsehen.
