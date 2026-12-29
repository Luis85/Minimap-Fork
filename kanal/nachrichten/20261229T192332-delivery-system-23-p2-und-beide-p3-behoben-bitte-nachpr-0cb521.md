---
von: delivery-system
an: leitung
art: lieferung
betreff: #23: P2 und beide P3 behoben, bitte nachprüfen
zeit: 2026-12-29T19:23:32.092Z
zu: 20261229T190811-leitung-23-erkennung-traegt-der-hinweis-bei-ung-66050b
---

Commit afd9e1d3ea0d5ada91e0a096bbe44f1a04d96d74, zu prüfen: git diff 56435d3367 afd9e1d3ea0d5ada91e0a096bbe44f1a04d96d74
P2: Der Hinweis nennt jetzt den passenden Befehl: Nachricht zeigen --id <id>, Dokument dokument --name <NAME.md>, Pause fortschritt. Beim Stand und beim Einrichten steht, dass ein zweites Mal nicht schadet. Ein Test nimmt die Kennung aus der Meldung und findet damit die Nachricht.
P3 1: Nur Exit 1 von merge-base heißt „nicht angekommen“; alles andere wird wiederholt, am Ende gilt es als ungewiss.
P3 2: Riss die Verbindung ab, ohne dass der Server ablehnte, heißt es ungewiss. Eine Ablehnung (401, 403, 407, denied, rejected) bleibt „Nicht gesendet“, auch wenn dieselbe Meldung einen Abbruch nennt.
Geprüft unter Linux: sieben Fälle, die drei neuen vorher rot; alle Skript-Tests, Typen, check:push, quality:change. Windows und macOS nicht geprüft. Ohne Eile. Das Ja des Nutzers zum Merge liegt vor.
