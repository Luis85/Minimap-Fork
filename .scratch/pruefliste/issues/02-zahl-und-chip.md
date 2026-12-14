# 02: „n zu prüfen“ am Reiter und Chip „zur Prüfung“ an der Session

**What to build:** Der Reiter „Feature Backlog“ trägt die Zahl der Tickets, die auf Prüfung warten, und Sessions, deren Ticket in einer Prüfspalte steht, tragen den Chip „zur Prüfung“, ohne dass sich ihr Status ändert.

**Type:** task

**Blocked by:** 01

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Reiter zeigt „n zu prüfen“ (Wort und Zahl), nur bei n > 0; die Zahl kommt aus derselben Auswahl wie der Abschnitt aus 01.
- [ ] Kachel und Kopf einer Session zeigen „zur Prüfung“ neben dem Chip des Tickets, solange ihr Ticket in einer Prüfspalte steht; der Session-Status bleibt bei seinen vier Wörtern (oder folgt der Entscheidung aus `verified-delivery/01`).
- [ ] Keine Systemmeldung, kein Ton, kein Blinken.
- [ ] Unit-Tests für Zahl und Chip; bestehende E2E-Fälle des Session-Rasters bleiben grün.

## Comments
