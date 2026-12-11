---
stage: build
---

# 10: Nachschliff nach dem Bau

**What to build:** Die Entscheidungen nach dem Bau, die gebautes Verhalten ändern, und der Ort des Dialogs.

**Type:** task

**Blocked by:** 04, 07, 08

**Status:** ready-for-agent

Plan: [spec.md](../spec.md), Q41, Q44, Q45, Q46, Q50, Q51, Q56.

## Abnahmekriterien

- [ ] Die Vorlagen „Automatisch umsetzen“ und „Bug automatisch beheben“ (eingebaut de/en und `.minimap/templates/automatisch-umsetzen.md`) schreiben bei rotem Check die feste Zeile `**Check rot:**` unter `## Comments`; der Verlauf erkennt sie und schreibt *Check rot* (Q41).
- [ ] „Einschalten“ im Zustand „angehalten“ hebt die Pause mit auf (Q44).
- [ ] Zeilen unter „In Arbeit“ zeigen keine Zeit, nur „gerade“ für ein frisch abgeholtes Ticket (Q45).
- [ ] Läuft nichts, entfällt „n von m läuft“ in Knopf und Untertitel (Q46).
- [ ] Ein Blocker gilt nur als erledigt, wenn er im Hauptordner `resolved` ist (Q50).
- [ ] „Ausgewählte“ Features begrenzen nur das Abholen; laufende und hängengebliebene Tickets zeigt der Dialog immer (Q51).
- [ ] Der Dialog „Autopilot“ liegt nach `docs/architecture.md` unter `components/dialogs/`, weil ihn `stores/dialogs.ts` öffnet (Q56).
- [ ] Unit-Tests für jede Änderung.

## Comments
