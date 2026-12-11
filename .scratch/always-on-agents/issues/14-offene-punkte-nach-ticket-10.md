---
stage: build
---

# 14: Offene Punkte nach Ticket 10

**What to build:** Gescheiterte Starts außerhalb der Auswahl bleiben sichtbar; Board und „Session starten“ nutzen die Blocker-Regel des Hauptordners.

**Type:** task

**Blocked by:** 10

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q57, Q58.

## Abnahmekriterien

- [ ] Ein gescheiterter Start eines nicht ausgewählten Features steht unter „Hängengeblieben“ mit Grund und „Erneut starten“; der Fehlstart-Eintrag wird nicht vergessen; nach erneuter Auswahl kein stiller Neustart (Q57).
- [ ] Board-Karten (blockiert, Fortschritt) und der Dialog „Session starten“ zählen einen Blocker nur mit seinem Stand im Hauptordner als erledigt (Q58).
- [ ] Unit-Tests für beides.

## Comments
