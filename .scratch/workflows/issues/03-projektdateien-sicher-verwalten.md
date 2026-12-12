---
stage: build
---

# 03: Projektdateien sicher verwalten

**What to build:** Der Hauptprozess listet und liest ausschließlich zugehörige .bpmn-Dateien unter .minimap/workflows im gewählten Projekt über den Dateiport.

**Type:** task

**Status:** ready-for-agent

[Entscheidungen](../spec.md) · Q01, Q05, Q17, Q61, Q71 · [Lieferplan](../specs/umsetzung.md) · [Freigegebener Entwurf](../prototype/workflows/clickdummy.html)

## Abnahmekriterien

- [ ] Der Hauptprozess listet und liest ausschließlich zugehörige .bpmn-Dateien unter .minimap/workflows im gewählten Projekt über den Dateiport.
- [ ] Anlegen, Umbenennen und Speichern erkennen Namenskollisionen, externe Änderungen und fehlende Rechte ohne stilles Überschreiben.
- [ ] Tests mit dem Datei-Fake schließen Pfadausbruch, unzulässige Verweise und Schreiben allein durch Öffnen aus.
- [ ] Automatisierte Tests belegen den Erfolgsfall und mindestens einen Fehler- oder Grenzfall der beschriebenen Funktion.

## Comments

12.12.2026 · 2943a27ec · gebaut in Welle 1, Prüfung am Ende.
