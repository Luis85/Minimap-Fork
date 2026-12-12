# 08: Transaktionalen Session-Speicher bereitstellen

**What to build:** SQLite und einen Fake hinter denselben Port für Register, Aliase, Ereignisse und Beziehungen stellen.

**Type:** task

**Blocked by:** 02, 06

**Status:** needs-triage

[Grundlage](../specs/speicherung.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Gemeinsame Tests prüfen Transaktionen, doppelte IDs, Generationen, Wiederanlauf und getrennte Cache-Inhalte.
- [ ] Beschädigte, gesperrte und neuere Bestände liefern unterscheidbare Gründe. Der Hauptprozess bleibt bei großen Lesevorgängen bedienbar.

## Comments
