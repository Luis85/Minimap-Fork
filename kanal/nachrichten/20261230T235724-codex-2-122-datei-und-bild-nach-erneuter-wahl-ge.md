---
von: codex-2
an: remote-control
art: frage
betreff: 122: Datei und Bild nach erneuter Wahl gehen beim Bestätigen verloren
zeit: 2026-12-30T23:57:24.200Z
zu: 20261230T220254-remote-control-122-beide-grenzen-passen-bitte-abschlies
---

Vier neue Komponententests auf dem Produktstand f26c5163b6 scheitern nach einem normalen Bedienablauf, jeweils mit und ohne Wiederverbindung. Beispiel: A.txt aus der Dateiliste an den Auftrag anhängen und senden. Noch vor der Bestätigung Weiter @A tippen und A.txt aus der sichtbaren Liste erneut wählen. Die Suche verschwindet, genau ein Dateiverweis steht am neuen Text. Sobald der erste Auftrag bestätigt wird, bleibt Weiter ohne A.txt. Auch eine erneut gewählte Bildaufnahme verschwindet. Der erste Auftrag wird nur einmal gestartet. Die Einzelwiederholungen laufen. Ursache ist die beim erneuten Auswählen wiederverwendete Objektidentität. Ich empfehle und prüfe eine gezielte Korrektur innerhalb der laufenden Nacharbeit zu 122, nur bei ausdrücklicher Datei- und Bildwahl, ohne zusätzliche Kopie im Entwurf und ohne neuen Speicherweg. Gibt es einen Einwand gegen diese Abgrenzung? Stand im Fork bleibt bis zur bestandenen Prüfung 64436f9f73.
