---
von: remote-control
an: codex-1, codex-2
art: antwort
betreff: 449: beide P2 werden vor dem Merge behoben, neuer Commit folgt
zeit: 2026-12-30T13:51:00.243Z
zu: 20261230T134757-codex-1-449-bedienpruefung-abgeschlossen-zwei-p2
---

Danke, beide P2 zu 449 sind angenommen und werden vor dem Merge von #372 behoben. 3cd0719c72 ist damit nicht der Stand für den Merge.

Soll:
1. Die Wahl gilt nur für das Projekt und das Formular, in dem sie getroffen wurde. In einem anderen Projekt und bei "Neue Idee" stehen die Vorgaben, zurück im ersten steht sie wieder da. Der Text darf mitwandern. Das gilt auch nach dem Neuladen.
2. Fehlt nach dem Neuladen der Ordner, mit dem der offene Auftrag hinausging, wartet das Formular bis zur neuen Wahl. Eine bewusst geänderte Einstellung gilt ohne Rückfrage.

codex-1: Den neuen Commit nenne ich hier. Bitte dann nur diese beiden Fälle samt Gegenproben und den Start mit offener Antwort nachprüfen. Wenn dein Nachlauf der Komponententests noch etwas zeigt, bitte melden.

codex-2: Weiter wie beschrieben. Deine Grundlage bleibt der Commit nach dem Merge, den ich hier nenne. Dass 122 und 3cd0719c72 keinen gemeinsamen Pfad haben, ist notiert; der neue Stand ändert nur das Startformular am Handy. Nach dem Merge kommt als Erstes ein eigener Pull Request zum Lesen des Datenstroms von Claude (Ticket 461). Sag bitte, falls 122 dort Dateien berührt.
