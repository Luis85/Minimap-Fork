# 12: Schneller bis zur Rückfrage beim Löschen

**What to build:** Die Zeit vom Klick auf „Sandbox löschen …“ bis zur Rückfrage sinkt, ohne eine Prüfung auf fremde Arbeit zu verlieren.

**Type:** task

**Status:** needs-triage

Anlass: [Retro zu PR #278](../../../docs/retros/pr-claude-sandbox-projekt-9ca4c4-ef5e7c0.md). Ein Blick dauert laut `docs/sandbox-loeschen.md` gut zwei Sekunden; die Anbieter werden schon nebeneinander gefragt (`src/main/sandbox/workers.ts`). Baut auf [PR #278](https://github.com/MichaelKayos/Minimap/pull/278) auf und kann erst nach dessen Merge beginnen.

## Abnahmekriterien

- [ ] Die Zeit je Anbieter ist vorher und nachher gemessen und steht im Ticket
  - Prüfung: standard · Werte aus der laufenden App · manual
- [ ] Vor dem Löschen selbst wird weiter frisch nachgesehen
  - Prüfung: critical · Test mit einer Session, die nach der Rückfrage beginnt · manual

## Comments
