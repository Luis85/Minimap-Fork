---
stage: build
---

# 08: Transaktionalen Session-Speicher bereitstellen

**What to build:** SQLite und einen Fake hinter denselben Port für Register, Aliase, Ereignisse und Beziehungen stellen.

**Type:** task

**Blocked by:** 02, 06

**Status:** ready-for-agent

[Grundlage](../specs/speicherung.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Gemeinsame Tests prüfen Transaktionen, doppelte IDs, Generationen, Wiederanlauf und getrennte Cache-Inhalte.
- [ ] Beschädigte, gesperrte und neuere Bestände liefern unterscheidbare Gründe. Der Hauptprozess bleibt bei großen Lesevorgängen bedienbar.

## Comments

12. Dezember 2026 · Welle 2, 679663e7 und Typkorrektur cc7e37b6. 14 Speicherfälle grün. Keine produktive Umschaltung. Gemeinsame Prüfung folgt.

12. Dezember 2026 · Welle 2 im freigegebenen Integrationslauf. Prüfungen auf dem gemeinsamen Stand folgen.
