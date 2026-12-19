# 16: Rechner-Kennung nicht über Roaming-Profil oder Rechnerkopie teilen

**What to build:** Zwei Rechner sollen nie dieselbe `machineId` der Momentaufnahme haben, auch nicht mit Roaming-Profil unter Windows oder nach Migration oder Wiederherstellung eines Backups.

**Type:** bug

**Blocked by:** 09

**Status:** needs-triage

## Was passiert

`machine-label.json` liegt im Electron-Ordner `userData`, unter Windows `%APPDATA%` (Roaming). Zwei Rechner mit Roaming-Profil oder ein kopierter Rechner haben dieselbe `machineId` und Bezeichnung. B hält die Datei von A für die eigene, blendet sie aus, überschreibt sie beim Speichern oder löscht sie als alte eigene Datei. Die Sessions von A fehlen dann in „Team“, bis A wieder speichert.

## Was passieren sollte

Jeder Rechner hat eine eigene Kennung. Bemerkt die App, dass sich der Rechner geändert hat (etwa der Hostname neben der gespeicherten Kennung), legt sie eine neue Kennung an, oder sie speichert die Kennung in einem lokalen, nicht wandernden Ordner.

## Abnahmekriterien

- [ ] Ein Test stellt zwei Rechner mit derselben gespeicherten Datei nach und scheitert vor dem Fix.
- [ ] Nach dem Fix verdeckt, überschreibt oder löscht keiner der beiden die Momentaufnahme des anderen.
- [ ] Das Format in `docs/agents/issue-tracker.md` nennt die Regel.

## Comments

- 2026-12-19: Aus dem Ticket-Review von kosten/09.
