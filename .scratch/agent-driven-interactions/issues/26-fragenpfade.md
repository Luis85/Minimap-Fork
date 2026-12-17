# 26: Fragepfade und lokale Entwürfe berechnen

**What to build:** Berechne aktive Fragen und abhängige Entwürfe als reine Funktionen über stabile IDs und lokale Checkpoints.

**Type:** task

**Blocked by:** 01, 06

**Status:** ready-for-agent

Plan: [Q20, Q33, E1, Q81](../specs/entscheidungen.md) · [Auftrag 26](../specs/uebergabe.md#auftrag-26) · [Fachregeln](../specs/fuehrung.md) · [Abnahme](../specs/umsetzung.md#gemeinsame-abnahme)

## Abnahmekriterien

- [ ] Bedingungen nutzen stabile IDs. Tests decken mehrere Ebenen, fehlende Ziele, Zyklen und eine leere aktive Menge ab.
- [ ] Inaktive Antworten bleiben im lokalen Zweig. Sie beeinflussen keine Validierung, Vorschau, Bewertung oder Übermittlung.
- [ ] Nach Wiederaufnahme oder Rückwechsel sind veraltete Antworten markiert. Geänderte Voraussetzungen erfordern erneute Bestätigung.

## Comments

- 2026-12-17: Vom Nutzer zur Umsetzung freigegeben (implement-feature, Lauf bis zur manuellen Prüfung 05). Branch feature/agent-driven-interactions, Ziel: PR-Branch codex/agent-driven-interactions.
