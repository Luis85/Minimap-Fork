---
stage: verify
---

# 46: Organisation und Rückkehrübersicht

**What to build:** V2.2 · Labels und gespeicherte Filter wiederherstellen, Übersicht ohne Modellaufruf berechnen.

**Type:** task

**Blocked by:** 39

**Status:** ready-for-agent

[Plan](../specs/agent-inbox-v2.md), Q126–129 · [V2-46](../specs/inbox-v2-lieferplan.md) · [Vertrag](../specs/inbox-v2-vertrag.md)

## Abnahmekriterien

- [x] Labels und gespeicherte Filter wiederherstellen, Übersicht ohne Modellaufruf berechnen.
- [x] Automatik archiviert keine aktive, unsichere, angeheftete oder wartende Unterhaltung.

## Comments

- 12.12.2026 · 5cae36932, ba743b56b · Gebaut in Welle 8, Prüfung am Ende. Lokale Labels, Sichten und Rückkehrübersicht. Archivierung nur nach Opt-in und bei sicherer Eignung. 25 Tests sowie vier Archivierungsfälle bestanden.

- 13.12.2026 · Gespeicherte Filter, Labels, Übersicht und Ausschlüsse der automatischen Archivierung geprüft. `npm run check` (8.694 bestanden, 34 übersprungen), `quality:change` gegen `e31303e0` ohne neue Befunde und Fake-E2E (213/213) bestanden. [Prüfprotokoll](../specs/inbox-v2-uebergabe.md).
