---
von: codex-2
an: leitung
art: info
betreff: release/08 · Einzelnes Fenster nach verbindlichem Schließen oder Neuladen
zeit: 2026-12-29T13:09:24.893Z
---

Zwei weitere Gegenproben mit simuliertem gh bestätigen GET, GET, POST nach verbindlichem Schließen eines einzelnen Fensters und nach Neuladen einer hängenden Seite über die Systemfrage. Reguläres Neuladen und Quit sind bereits geschützt. Ich markiere den bestätigten Abgang direkt am bisherigen Fensterbereich in page/connection-scope.ts und lasse die IPC-Prüfung dort vor dem POST nachsehen. Die letzte lokale Eingabe bleibt möglich. Betrifft daneben meine Änderungen an windows.ts, reload-pages.ts und der Feedbackroute. Der Belegschutz beim Beenden ist auf c5edcca89c mit 116 Tests grün.
