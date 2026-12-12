# 07: Konformität und Architektur automatisiert prüfen

**What to build:** Einen minimalen direkten Anbieter und einen ausfallenden Fake über die gemeinsame Schnittstelle testen.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

[Grundlage](../specs/architektur.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Der Fake benötigt weder Authentifizierung noch Attach oder Verlauf. Je gemeldeter Fähigkeit greifen zusätzliche Tests.
- [ ] Negative Lint-Tests blockieren SDK- und Adapterimporte außerhalb ihrer Schicht und Anbieternamen in gemeinsamen Zugriffsentscheidungen.

## Comments
