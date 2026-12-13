---
stage: verify
---

# 26: Providerübergreifende Teilnahme erproben

**What to build:** V2.0 · Zwei unabhängige Ersatzclients tauschen Auftrag und Ergebnis über MCP aus.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q69,94,178 · [V2-26](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Zwei unabhängige Ersatzclients tauschen Auftrag und Ergebnis über MCP aus.
- [x] Postfachbetrieb ohne nativen Adapter und ohne interaktive Session belegen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · d5ffaae8 · Vorversuche 21–24 und 26. Zwei unabhängige MCP-Clients mit erneuter Verbindung, Auftrag und Antwort in Markdown. [Versuch](../research/agent-inbox-v2/26-postfach.md).

- 13.12.2026 · Zwei getrennte SDK-Clients und erneuter Abruf über eine neue Verbindung geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
