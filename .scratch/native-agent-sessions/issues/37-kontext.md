# 37: M15 · Kontextverbrauch im Chat nachvollziehen

**What to build:** Den bestehenden Kontextkreis für Codex und Claude Code um eine nachvollziehbare Aufschlüsselung erweitern.

**Type:** task

**Blocked by:** 65

**Status:** ready-for-agent

## Abnahmekriterien

- [ ] Der Arbeitsstand ist im Popover als eigene Quelle erkennbar. Grundkontext und nachgeladene Inhalte sind unterscheidbar. Der zusätzliche Tokenverbrauch wird ausgewiesen, soweit bestimmbar. Schätzungen und fehlende Werte sind gekennzeichnet.
- [ ] Das Popover zeigt je Modell den gemeldeten Verbrauch und die verfügbare Kapazität. Fehlende Werte bleiben als unbekannt erkennbar, Schätzungen sind gekennzeichnet.
- [ ] Anweisungen, Skills, Dateien und Gesprächsanteile sind nach Herkunft unterscheidbar. Entfernen betrifft nur noch nicht gesendete Inhalte.
- [ ] Bei Modellwechsel, Wiederanbindung und schmalem Feld stimmen Anzeige und Tastaturbedienung. Tests decken beide Anbieter mit und ohne Messwerte ab.

## Comments

Fachliche Abnahme für M15 gemäß [Umsetzungsplan](../specs/m15-plan.md). 52 liefert die modellbezogene Anzeige, 65 ergänzt die belegten Quellen. Beide Ergebnisse gemeinsam gegen D40 und D41 prüfen.

17.12.2026 · Vom Nutzer zur Umsetzung freigegeben (implement-feature, Branch `feature/m15-arbeitsstaende`). Ablauf und Wellen: [Lauf](../specs/m15-lauf.md).
