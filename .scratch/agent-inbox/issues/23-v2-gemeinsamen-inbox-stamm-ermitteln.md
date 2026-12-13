---
stage: verify
---

# 23: Gemeinsamen Inbox-Stamm ermitteln

**What to build:** V2.0 · Hauptordner, zwei Worktrees, verschobenen Stamm und unabhängiges Repo prüfen.

**Type:** research

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q165,192 · [V2-23](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Hauptordner, zwei Worktrees, verschobenen Stamm und unabhängiges Repo prüfen.
- [x] Bei Ausfall Diagnose zeigen und keine zweite Inbox erzeugen.
- [x] Versuch, Quellen, Entscheidung und Grenzen unter research/agent-inbox-v2 festhalten, bei Bedarf ADR anlegen.

## Comments

- 12.12.2026 · 89ef670c · Vorversuche 21–24 und 26. Zwei Worktrees, unabhängiges Repository und Verschiebung unter Windows geprüft. [Versuch](../research/agent-inbox-v2/23-inbox-stamm.md).

- 13.12.2026 · Zwei Worktrees, Verschiebung, unabhängiges Repository und Ausfall geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
