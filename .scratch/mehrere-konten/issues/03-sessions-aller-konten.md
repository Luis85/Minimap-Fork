# 03: Sessions aller Konten lesen und unterscheiden

**What to build:** Raster, Verlauf, Verbrauch und Jobs zeigen die Sessions aller registrierten Konfigurationsordner, jede ihrem Konto zugeordnet.

**Type:** task

**Blocked by:** 01, 02, 04

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q8, Q13, R1, D5, D6 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

Weg nach [01](01-sessions-je-konfigurationsordner.md) und R1: SDK-Aufrufe je Konto in einem Worker-Thread mit eigener Umgebung; eigene Leser bekommen die Wurzel als Parameter. `process.env` wird zur Laufzeit nie geändert.

## Abnahmekriterien

- [ ] Eine Session, die außerhalb von Minimap mit dem `CLAUDE_CONFIG_DIR` eines registrierten Kontos gestartet wurde, erscheint im Raster ihres Ordners (Q8).
  - Prüfung: standard · E2E oder Port-Test mit zwei Testordnern · manual
- [ ] Ordner, die nicht registriert sind, liest Minimap nicht.
  - Prüfung: standard · Test mit nicht registriertem Ordner · manual
- [ ] Dieselbe Session-ID in zwei Ordnern ergibt zwei Einträge, die Liste, Verträge und Oberfläche getrennt ansprechen (D5).
  - Prüfung: review · Test mit zwei Testordnern und gleicher ID · manual
- [ ] Mit nur einem Konto bleiben Liste und Reihenfolge unverändert. Fällt ein weiteres Konto aus, bleiben die übrigen sichtbar.
  - Prüfung: standard · bestehende Tests der Sessionliste, Test mit defektem Ordner · manual
- [ ] Umbenennen, Archivieren und Fortsetzen wirken im Ordner des Kontos der Session. Die Schreibreservierung unterscheidet auch Terminal- und Hintergrund-Sessions nach Konto.
  - Prüfung: review · Test mit gleicher Session-ID in zwei Ordnern · manual
- [ ] Vor dem Entfernen eines Kontos zählt Minimap auch laufende Sessions aus Ordnern, die gerade nicht offen sind, und aus fremden Terminals.
  - Prüfung: standard · Test mit laufender Session in einem nicht offenen Ordner · manual
- [ ] Nach dem Entfernen eines Kontos verschwinden seine Sessions aus dem Raster. Nach erneutem Hinzufügen erscheinen sie wieder (Q13).
  - Prüfung: standard · Test entfernen und hinzufügen · manual

## Comments

2026-12-20: Übergabe an den Autopilot.

2026-12-23: Mit dem Code nach dem Merge von main (`e828d7da6`) abgeglichen, Kriterien und Blocker angepasst (Entwurf, D1 bis D11).
