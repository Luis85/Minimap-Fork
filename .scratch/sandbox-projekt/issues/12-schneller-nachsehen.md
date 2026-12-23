---
stage: build
---

# 12: Schneller bis zur Rückfrage beim Löschen

**What to build:** Die Zeit vom Klick auf „Sandbox löschen …“ bis zur Rückfrage sinkt, ohne eine Prüfung auf fremde Arbeit zu verlieren.

**Type:** task

**Status:** ready-for-agent

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Ein Blick dauert laut `docs/sandbox-loeschen.md` gut zwei Sekunden.

Schon erledigt mit [PR #278](https://github.com/MichaelKayos/Minimap/pull/278): Die Anbieter werden nebeneinander gefragt, gleichzeitige Fragen teilen sich eine Abfrage (`src/main/sandbox/gathered.ts`), das Löschen selbst fragt nicht mehr doppelt, und eine verwaiste Sandbox fragt sofort. Offen ist die Dauer der einen Abfrage vor der Rückfrage: welcher Anbieter sie bestimmt und ob die Rückfrage schon erscheinen kann, während er noch antwortet.

Entscheidung: Die Rückfrage erscheint sofort und füllt sich, sobald die Antworten da sind. Bis dahin ist der Knopf zum Löschen gesperrt, damit niemand zustimmt, ohne zu sehen, was läuft. Arbeitet dort Fremdes, schließt sie sich mit dem Grund.

## Abnahmekriterien

- [ ] Die Zeit je Anbieter ist vorher und nachher gemessen und steht im Ticket
  - Prüfung: standard · Werte aus der laufenden App · manual
- [ ] Jede Antwort stammt weiter aus einer Abfrage, die nach der Frage begann
  - Prüfung: critical · `tests/unit/main/sandbox/gathered.test.ts` bleibt gültig · manual
- [ ] Vor dem Löschen selbst wird weiter frisch nachgesehen
  - Prüfung: critical · Test mit einer Session, die nach der Rückfrage beginnt · manual

## Comments
