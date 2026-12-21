---
stage: build
---

# 09: Studio-Bibliothek und Inspektor

**What to build:** Das Studio zeigt eingebaute und eigene Entitäten, Komponenten und Systeme mit Filter, Herkunft, Version, Verwendungen und Beispielen.

**Type:** task

**Plan:** [Entscheidungen D1, D3, D10](../spec.md#bedienung) · [Arbeitsvertrag und PR-Abgleich](../specs/autopilot.md) · [Prüfwege](../../projektkarte/prototype/projektkarte/README.md)

**Blocked by:** 03, 04

**Status:** ready-for-agent

## Umsetzungsschnitt

Unter dem Studio eine lesende Liste mit Filter und Details erstellen. Ohne Projekt ausschließlich synthetische Beispiele. Fachliche Bezeichnungen zuerst, technische IDs erst nach Umschalten. Prüfen über Tastatur und in beiden Sprachen.

## Abnahmekriterien

- [ ] Eine Person findet die Regel für Markierungen und gelangt über ihre Komponente zum verwendenden System und zurück. Die Auswahl bleibt bei Quellenänderungen stabil.
  - Prüfung: standard · Vom Beispiel führt der Rückweg zur gewählten Definition · studio
- [ ] Ohne Projekt werden nur Beispieldaten gezeigt. Fehlende Module und gesperrte Werte haben unterscheidbare Statuswörter.
  - Prüfung: standard · Gesperrte Werte sind auch in der Suche unsichtbar · studio
- [ ] Der folgende Prüfweg ist mit Stand, Ergebnis und verbleibenden Grenzen dokumentiert.
  - Prüfung: review · Studio-Rundgang mit leerer Umgebung, vielen Definitionen und abgeschalteter Erweiterung · studio

## Comments

21.12.2026 · f33990595 · Die Bibliothek führt von der eingebauten Regel über den Kandidaten zurück. Beispielmodus ohne Projekt schreibt nichts. Der externe Paketkatalog folgt mit 34.

21.12.2026 · Übergabe an den Autopilot. Statische Beispiele und gesperrte Werte sind prüfbar.
