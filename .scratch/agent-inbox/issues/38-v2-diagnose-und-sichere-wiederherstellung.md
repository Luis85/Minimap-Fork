---
stage: verify
---

# 38: Diagnose und sichere Wiederherstellung

**What to build:** V2.0 · Fehler, nicht verfügbare Anbieter, verwaiste Zustellung und beschädigtes Journal unterscheiden.

**Type:** task

**Blocked by:** 31, 35

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q67,68,108,170,197 · [V2-38](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Fehler, nicht verfügbare Anbieter, verwaiste Zustellung und beschädigtes Journal unterscheiden.
- [x] Abgleich, Indexaufbau und bereinigter Export lösen keine Ausführung aus.

## Comments

- 12.12.2026 · 6e06624e1, 71620f05e, 2817a77f4 · Integration der fünften Welle. Diagnose und bereinigte Exportvorschau integriert. Drei Domänentests und ein Oberflächentest bestanden. Prüfung am Ende.

- 12.12.2026 · 452ae99df, 9f7994feb, ee0e9c9e0, 1efd0896a · Nachprüfung der fünften Welle. `TS2322` im Diagnose-Test wegen fehlender Zähler und zu breiter Typen im Testaufbau behoben. Migrationstest gezielt auf die richtige Aktion gesetzt. Nicht verwendete Exporte entfernt und Einstellungen aufgeteilt.

- 13.12.2026 · Diagnose, beschädigte Journale, Abgleich und Export ohne neue Ausführung geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
