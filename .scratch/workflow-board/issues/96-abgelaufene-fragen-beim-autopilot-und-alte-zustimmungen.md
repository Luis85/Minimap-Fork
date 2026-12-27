---
stage: refine
---

# 96: Nach der Frist wartet kein Autopilot-Lauf mehr, und eine ungenutzte Zustimmung gilt nicht weiter

**What to build:** Nach Ablauf der Frist einer Frage lehnt auch ein Autopilot-Lauf an einem Ticket ab, statt endlos zu warten. Eine Zustimmung, die bis zur Frist kein Lauf nutzte, gibt danach nichts mehr frei.

**Type:** task

**Blocked by:** 94

**Status:** ready-for-agent

Beide Fälle fand die Prüfung von 94. Der Nutzer hat sie am 27. Dezember 2026 entschieden (E333, E334 im Plan `.scratch/architecture/specs/zielarchitektur.md`). Heute bleibt ein späterer Ticketlauf auf `waiting`, wenn ein früherer die Antwort schon verbraucht hat (`src/main/agent-inbox/autopilot-decisions.ts:117-121`), und „Noch einmal freigeben“ hilft dort nicht, weil nur Workflow-Läufe melden, worauf sie warten (`src/main/workflows/triggers/awaited-answers.ts`).

## Abnahmekriterien

- [ ] Wartet ein Autopilot-Lauf nach der Frist noch auf eine Antwort, gilt die Frage als abgelehnt, mit der Frist als Grund, auch wenn ein früherer Lauf die Antwort verbraucht hat und auch nach einem Neustart.
  - Prüfung: review · Test mit zwei Läufen, Frist und Neustart · manual
- [ ] Vor der Frist lässt sich ein solcher Lauf am Fenster „Noch einmal freigeben“, wie ein Workflow-Schritt.
  - Prüfung: review · Test von der Route des Fensters bis zum fortgesetzten Lauf · manual
- [ ] Eine vor der Frist gegebene Zustimmung, die kein Lauf bis dahin genutzt hat, gibt nach der Frist nichts frei, weder einen Workflow-Schritt noch einen Autopilot-Lauf. Eine genutzte gilt für ihren Lauf weiter.
  - Prüfung: review · Test mit neuem Lauf nach der Frist und mit genutzter Antwort nach Neustart · manual
- [ ] Ist der Speicher der Fragen unlesbar, wird weder freigegeben noch abgelehnt.
  - Prüfung: standard · Test · manual

## Comments

27.12.2026 · Angelegt nach der Entscheidung des Nutzers.
