---
stage: verify
---

# 25: Suchindex vermessen

**What to build:** V2.0 · Indexaufbau, Wiederaufbau und p95 bei 10.000 Nachrichten messen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q123,124,180 · [V2-25](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Indexaufbau, Wiederaufbau und p95 bei 10.000 Nachrichten messen.
- [x] Speicherbedarf und Suchlatenz für zwei lokale Strategien vergleichen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · c5b57846 · Vorversuche 20 und 25. [Messung](../research/agent-inbox-v2/25-index.md) mit 10.000 Nachrichten und 20 Versuchen pro Strategie. Warmes p95 der Suche 7,214 ms im Arbeitsspeicher gegenüber 34,098 ms mit SQLite-Trigrammen. Parsing und Anzeige folgen in 39.

- 13.12.2026 · Je 20 Durchläufe und übereinstimmende Trefferlisten. Die Auswahl des Indexverfahrens belegt keine UI-Latenz. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
