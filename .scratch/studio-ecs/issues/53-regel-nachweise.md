---
stage: build
---

# 53: Quellen und Entscheidungswege gemeinsam prüfen

**What to build:** Die Quellenprüfung der Projektkarte auf die Definition ausrichten. Den Vertrag zwischen echter Zuordnung, Tabellenspur und Workflow-Simulation mit denselben Beispielen prüfen.

**Type:** task

**Plan:** [Zielarchitektur](../../../docs/adr/0041-deklarative-entscheidungen.md) · [Umsetzungsfolge](../specs/autopilot.md#deklarative-systeme) · [Untersuchung](../research/deklarative-systeme.md)

**Blocked by:** 14, 50

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Die Codespur zeigt auf die deklarative Tabelle. Mehrdeutige oder fehlende Fundstellen bleiben Lücken.
  - Prüfung: critical · Doppelter Tabellenanker erzeugt keine erfundene Zeilennummer · manual
- [ ] Elf Fälle einschließlich 95/64, exakter Grenze und fehlendem zweiten Treffer bestehen über alle drei Wege.
  - Prüfung: critical · Die letzte Simulationsausgabe entspricht dem Ergebnis des fachlichen Adapters · manual
- [ ] Ticket, Code und Test bleiben getrennt versioniert. Die Prüfung liest nur die drei freigegebenen Pfade.
  - Prüfung: review · Die drei gelesenen Pfade und ihre getrennten Versionen sind im Test sichtbar · manual

## Comments

22.12.2026 · In #292 begonnen. Prüfung am gemeinsamen Stand.
