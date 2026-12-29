# 08: Befehle unter Linux abschotten

**What to build:** Unter Linux läuft ein Befehl nur im Projektordner und mit erlaubtem Netz; dann darf er auch ohne Rückfrage laufen.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 02, 07

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Befehl schreibt nicht außerhalb der erlaubten Ordner und liest dort keine Zugangsdaten, auch nicht über Kindprozesse oder Links.
  - Prüfung: critical · Tests je Umgehung · manual
- [ ] Das Netz ist aus, bis der Nutzer es für das Projekt erlaubt.
  - Prüfung: critical · Test · manual
- [ ] Fehlt die Abschottung auf dem Rechner, fragt jeder Befehl weiter nach, und der Grund steht da. Still ohne sie läuft nichts.
  - Prüfung: critical · Test · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
