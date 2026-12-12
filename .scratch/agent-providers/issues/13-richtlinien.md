---
stage: build
---

# 13: Anbieteroptionen und lokale Rechte durchsetzen

**What to build:** Modellquellen, Profile, Vertrauen und Ordnerregeln für alle Start- und Übergabewege im Hauptprozess prüfen.

**Type:** task

**Blocked by:** 06, 07

**Status:** ready-for-agent

[Grundlage](../specs/betrieb.md) · [Lieferplan](../specs/lieferplan.md) · Grundlage

## Abnahmekriterien

- [ ] Eine restriktive Umgebung sperrt auch Schnellstart, Vorlage, Turn und Automation. Repositorydaten können weder Programme noch zusätzliche Rechte setzen.
- [ ] Tests decken veralteten Katalog, fehlendes Modell, unzulässige Kombination, Loginwechsel und nicht erfüllbare Lesegrenze ab.

## Comments

12. Dezember 2026 · Welle 3, a38bb4d4. 160 gezielte Tests grün. Gemeinsame Prüfung folgt.
