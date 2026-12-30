---
stage: verify
---

# 130: Alte Tickets gelten immer wieder als neu angelegt

**What to build:** `ticket.created` kommt nur, wenn wirklich ein Ticket angelegt wurde.

**Type:** bug

**Status:** ready-for-agent

Verwandt: 124 (Freigegebene Aufgabe weckt die Umsetzung), 128 (Speicher)

## Was passiert

Gemessen am 26.12.2026 am Ereignisprotokoll der App (`events/2026-12-26.jsonl`): 5346-mal `ticket.created`, aber nur 764 verschiedene Tickets; 4582 Einträge melden ein Ticket erneut als neu. Sie kommen in Schüben: 09:28 Uhr 725, 12:14 734, 13:41 736, 15:12 753, 16:16 754, 17:58 760, 18:17 762. Mehrere Schübe folgen kurz auf einen Start der App, zuletzt 18:17 Uhr auf den Start um 18:16 Uhr. Dazu kommen 5037-mal `ticket.review-changed`; ob auch sie sich wiederholen, ist nicht geprüft.

Die Ursache ist offen. Ob der Schub zum Speicherbedarf nach dem Start beiträgt (128), ebenso.

**Nutzen:** Ein Autopilot auf „Ticket angelegt“ könnte sonst nach einem Neustart für Hunderte alte Tickets anlaufen. Heute ist keiner eingerichtet.

## Abnahmekriterien

- [x] Ein Neustart der App meldet kein vorhandenes Ticket als neu.
  - Prüfung: critical · Test mit zwei Starts auf demselben Ordner
- [x] Ein Ticket, das bei beendeter App dazukam, wird höchstens einmal gemeldet.
  - Prüfung: critical · Test
- [x] Für `ticket.review-changed` ist geprüft, ob derselbe Fehler besteht; wenn ja, ist er mit behoben.
  - Prüfung: standard · Test

## Comments

- Ursache (26.12.2026, Umsetzung): Nach dem Start liest das Board zuerst nur den Hauptordner, weil die Worktrees noch nicht bekannt sind. Mit dem zweiten Stand kommen rund 760 Tickets aus den Worktrees dazu, und alle galten als neu angelegt.
- Behoben: Der Stand nennt jetzt die Worktrees, die mitzählen (`worktrees`). Tickets eines Worktrees, der im vorigen Stand fehlte, melden nichts, auch kein `ticket.moved` und `ticket.changed` (`src/main/workflow/ticket-events.ts`). Ein Ticket, das bei beendeter App dazukam, wird nicht gemeldet; ein neues in einem schon bekannten Worktree genau einmal.
- `ticket.review-changed` hat eine andere Ursache: Alle 5334 Einträge nennen kein Ticket und kommen vom Beobachter der Worktrees, der alle fünf Sekunden grundlos „geändert“ meldete. Das ist mit 128 behoben (Test in `worktree-watch.test.ts`).
- 26.12.2026, Umsetzung: `Entwurf grün` auf `1d81957885` ([Lauf 51987757849](https://github.com/MichaelKayos/Minimap/actions/runs/51987757849)).
