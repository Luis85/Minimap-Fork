---
stage: build
---

# 07: Konformität und Architektur automatisiert prüfen

**What to build:** Einen minimalen direkten Anbieter und einen ausfallenden Fake über die gemeinsame Schnittstelle testen.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

[Grundlage](../specs/architektur.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Der Fake benötigt weder Authentifizierung noch Attach oder Verlauf. Je gemeldeter Fähigkeit greifen zusätzliche Tests.
- [ ] Negative Lint-Tests blockieren SDK- und Adapterimporte außerhalb ihrer Schicht und Anbieternamen in gemeinsamen Zugriffsentscheidungen.

## Comments

12. Dezember 2026 · Welle 2, dc7144a0 und 549ad2ad. 18 gezielte Tests und 122 Lint-Fälle grün. Gemeinsame Prüfung folgt.

12. Dezember 2026 · Welle 2 im freigegebenen Integrationslauf. Prüfungen auf dem gemeinsamen Stand folgen.
