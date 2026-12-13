---
stage: verify
---

# 37: Aktionswarteschlange und Entscheidungen

**What to build:** V2.0 · Zwei Fragen desselben Threads getrennt beantworten, weitergeben, vertagen oder Rat einholen.

**Type:** task

**Blocked by:** 16, 36

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q47,113–121 · [V2-37](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Zwei Fragen desselben Threads getrennt beantworten, weitergeben, vertagen oder Rat einholen.
- [x] Keine Doppelzählung nach Neustart. Freitext und Delegation gewähren keine Systemrechte.

## Comments

- 12.12.2026 · ac918e8b3, 8ceb91b33 · Gebaut in Welle 5, Prüfung am Ende. 13 Tests für die Oberfläche, 28 für Fragen, Zustellung und Schemas sowie zwei für Abschnittsüberschriften bestanden. Ein MCP-Fall überschritt unter Last 60 s, Wiederholung unverändert in 20,86 s bestanden.

- 12.12.2026 · f422aceb5 · Integration der fünften Welle. Trefferaufbereitung aus der Listenkomponente gelöst. Statische Typ- und Oxlint-Prüfung bestanden.

- 13.12.2026 · Mehrere Fragen, Vertagung, Antwort, Rat und Weitergabe getrennt geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
