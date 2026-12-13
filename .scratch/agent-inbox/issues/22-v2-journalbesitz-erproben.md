---
stage: verify
---

# 22: Journalbesitz erproben

**What to build:** V2.0 · Desktop und zwei stdio-Clients konkurrieren um dieselbe Zustellung.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q92,168,178 · [V2-22](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Desktop und zwei stdio-Clients konkurrieren um dieselbe Zustellung.
- [x] Nach Kill des Schreibers nur einen neuen Eigentümer und eine Ausführung nachweisen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · 11370e09 · Vorversuche 21–24 und 26. Drei Kandidaten, vier Abbruchpunkte und beschädigter Besitznachweis. Fünf Prüfungen bestanden, kein doppelter Start. [Versuch](../research/agent-inbox-v2/22-journalbesitz.md).

- 13.12.2026 · Prozesswechsel an vier Abbruchpunkten und beschädigter Besitznachweis geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
