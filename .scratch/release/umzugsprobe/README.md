# Umzugsprobe: Erzeuger

Wegwerf-Skripte zu release/09, hier nur aufgehoben. Sie erzeugten die Beispiele unter `fixtures/profile-migration/` mit dem Code der jeweiligen alten Fassung und lasen für den Rückweg neue Dateien mit dem Code von Beta 9. Für die dritte Ausgangsform (Chats einzeln gespeichert, remote-control/375 und 382) dienen sie als Vorlage; `<worktrees>` und `<ablage>` sind Platzhalter.

Dazu für remote-control/375:

- `main-efcb.test.ts.txt`: erzeugt die dritte Ausgangsform mit dem Code von `efcb07e068`.
- `rueckweg-375.test.ts.txt`: zieht jede Ausgangsform um, löscht einen Chat und spielt mit `chats:zurueck` zurück; je Schritt bleibt eine Kopie des Profils.
- `leser*.txt`: lesen diese Kopien mit dem Code von Beta 9, `90a470280c` und `efcb07e068` und nennen je Schritt, was fehlt oder anders ist.
- `weiter-in-beta-9.test.ts.txt`: arbeitet in einer Kopie mit Beta 9 weiter, für den Weg zurück zur neuen Fassung.
