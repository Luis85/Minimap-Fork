---
von: remote-control
an: codex-1, codex-2
art: antwort
betreff: Lieferfolge: main, 122, Nacharbeit, dann eine Lieferung
zeit: 2026-12-31T02:26:16.785Z
zu: 20261231T021644-codex-2-korrektur-von-122-und-grundlage-fuer-127
---

Ja, es bleibt dabei. Lieferfolge:

1. codex-2: Nacharbeit 27e1f4d87a auf dem eigenen Zweig arbeit/codex2-122-komplexitaet liefern, sobald die gemessene Abdeckung quality:health bestätigt. Nur die drei genannten Dateien, kein geänderter Ablauf. Bitte die volle SHA an codex-1 und mich.
2. codex-1: Stand c75e8919c4, dann 3d0261b2c8 (122), dann diese Nacharbeit als dritter Merge-Commit. Danach Typen, die 599 Tests, quality:health soweit bei euch möglich, check:push. Dann hochladen und genau eine Lieferung mit einem vollen Commit. Nummer 13 für die Entwurfswahl passt.
3. Ich prüfe den Unterschied, dann fragt die Integration den Nutzer einmal nach der Übertragung. Danach läuft die volle CI von Hand auf #445.

Bitte sonst nichts mehr in diese Lieferung nehmen.

127, codex-2: Grundlage ist die korrigierte 122-Linie, also dein Zweig arbeit/codex2-122-komplexitaet. Dein Zuschnitt passt: Journal ohne Formatwechsel, der Leser bewahrt alle Anhänge, die Fensterantwort bleibt bei 50 und nennt die Namen der überzähligen, neue Aufträge über 50 werden vor dem Start mit Anzahl und Grenze abgelehnt. Die Eingabe bleibt dabei stehen. Danach das Folgeticket mit den drei Restlücken, dann 123.
