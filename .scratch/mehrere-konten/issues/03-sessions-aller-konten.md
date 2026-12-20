# 03: Sessions aller Konten im Raster

**What to build:** Raster, Verlauf, Verbrauch und Jobs zeigen die Sessions aller registrierten Konfigurationsordner, jede mit ihrem Konto.

**Type:** task

**Blocked by:** 01, 02

**Status:** ready-for-agent

**Plan:** [Entwurf](../specs/konten.md) Q7, Q8, Q13 · [ADR 0037](../../../docs/adr/0037-konten-als-eigene-konfigurationsordner.md)

Weg nach [01](01-sessions-je-konfigurationsordner.md) und R1: SDK-Aufrufe je Konto in einem Worker-Thread mit eigener Umgebung; eigene Leser bekommen die Wurzel als Parameter. `process.env` wird zur Laufzeit nie geändert.

## Abnahmekriterien

- [ ] Eine Session, die außerhalb von Minimap mit dem `CLAUDE_CONFIG_DIR` eines registrierten Kontos gestartet wurde, erscheint im Raster ihres Ordners (Q8).
  - Prüfung: standard · E2E oder Port-Test mit zwei Testordnern · manual
- [ ] Ordner, die nicht registriert sind, liest Minimap nicht.
  - Prüfung: standard · Test mit nicht registriertem Ordner · manual
- [ ] Hat der Anbieter mehr als ein Konto, nennt die Kachel den Kontonamen, sonst nicht (Q7). Der Text kommt aus dem Katalog.
  - Prüfung: standard · Komponententest beide Fälle · studio
- [ ] Umbenennen, Archivieren und Fortsetzen wirken im Ordner des Kontos der Session. Die Schreibreservierung schlüsselt nach Speicherbereich und Konto.
  - Prüfung: review · Test mit gleicher Session-ID in zwei Ordnern · manual
- [ ] Nach dem Entfernen eines Kontos verschwinden seine Sessions aus dem Raster. Nach erneutem Hinzufügen erscheinen sie wieder (Q13).
  - Prüfung: standard · Test entfernen und hinzufügen · manual

## Comments

2026-12-20: Übergabe an den Autopilot.
