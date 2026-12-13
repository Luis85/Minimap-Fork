---
stage: verify
---

# 24: Offline-Herkunft unterscheiden

**What to build:** V2.0 · Offline-Datei, MCP-Beleg und Branchimport mit gleichen Zeitstempeln vergleichen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q64,167 · [V2-24](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Offline-Datei, MCP-Beleg und Branchimport mit gleichen Zeitstempeln vergleichen.
- [x] Bei unklarer Herkunft und Journalverlust keinen automatischen Start zulassen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · c7f19388 · Vorversuche 21–24 und 26. Lokale Datei, MCP-Beleg und Branchimport mit gleichen Zeitstempeln verglichen. [Versuch](../research/agent-inbox-v2/24-offline.md).

- 13.12.2026 · MCP-Beleg, lokale Datei und Branchimport bei identischen Zeitstempeln verglichen. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
