---
stage: verify
---

# 21: Identität und Widerruf prüfen

**What to build:** V2.0 · Zwei Clients mit getrennten Identitäten und Ablauf isoliert prüfen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q75,86,106,178 · [V2-21](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Zwei Clients mit getrennten Identitäten und Ablauf isoliert prüfen.
- [x] Widerruf, fremdes from und Rechteausweitung im Gegenversuch abweisen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · f980369b · Vorversuche 21–24 und 26. Zwei getrennte Testclients. Ablauf, Widerruf, fremdes from und Rechteausweitung im Gegenversuch abgewiesen. [Versuch](../research/agent-inbox-v2/21-identitaet.md).

- 13.12.2026 · Getrennte Testclients, Ablauf, fremder Absender und Widerruf geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
