# 81: Linux ohne Tray: Schließen wie bisher

**What to build:** Lässt sich unter Linux kein Symbol im Statusbereich anlegen, schließt der Knopf wie heute, damit nie eine App läuft, die man nicht sieht.

**Type:** task

**Blocked by:** 79

**Status:** ready-for-agent

Plan: [ADR 0024](../../../docs/adr/0024-schliessen-legt-das-fenster-in-den-tray.md).

## Abnahmekriterien

- [ ] Ohne Tray (Ersatz des Ports liefert `undefined`) verhält sich Schließen wie mit der Einstellung „beenden“ (Unit-Test).
- [ ] Die Seite Einstellungen zeigt dann „in den Tray“ als nicht verfügbar, mit Grund als Wort.
- [ ] Von Hand geprüft unter GNOME ohne AppIndicator und mit; sonst `ready-for-human`.

## Comments

Risiko: Electron meldet einen fehlenden Statusbereich nicht überall als Fehler von `new Tray`; die Erkennung im Ticket klären.
