---
stage: ready
---

# 54: Eine Tabelle der Anbieter

**What to build:** Was ein Anbieter für Aufrufe ausmacht, steht in einer Tabelle; Listen und Typen leiten sich daraus ab. Ein neuer Anbieter ist ein Eintrag, seine Wege und sein Adapter.

**Type:** task

**Blocked by:** 52

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/shared/cli-calls/`: `types.ts:124`, `catalog.ts:12-18`, `overrides.ts:15-79`, `template.ts:25-62`, `extras.ts:15-25`, `path-calls.ts:23-49`, `start-profiles.ts:14-20`, `profile-loosening.ts:15-33`.
- `src/shared/contract/cli-calls.ts:22`, `src/renderer/src/settings/call-view.ts:14`, `src/main/adapters/agent-programs/index.ts`, `src/main/cli-calls/index.ts:106`.
- Regel „unbeaufsichtigt nie ohne Rückfragen“ doppelt: `cli-calls/preview.ts:133-138`, `src/main/adapters/claude-cli/index.ts:138-141`; Zyklus `cli-calls` ↔ `autopilot`.

## Abnahmekriterien

- [ ] Programm, Sitzungsanbieter, Probe, Startwege, Aliasse und Versionsmuster stehen je Anbieter an einer Stelle; Auswahllisten und Vereinigungstypen sind abgeleitet.
  - Prüfung: standard · Typprüfung, Suche im Code · manual
- [ ] Was ein Weg an Vorlagenvariablen kennt und seine Werte für die Vorschau stehen am Weg im Katalog; ein fehlender Eintrag scheitert beim Übersetzen.
  - Prüfung: standard · Typtest · manual
- [ ] Die Regel für unbeaufsichtigte Wege ist eine Angabe am Weg, angewandt in einer Funktion für Vorschau und Start; kein Zyklus mehr.
  - Prüfung: standard · Unit-Test, `fallow` · manual
- [ ] Ein erfundener fünfter Anbieter im Test braucht nur Tabelle, Wege und Adapter; das Rezept nennt genau diese Schritte (offen aus 11 #2, 32).
  - Prüfung: standard · Test mit Fake-Anbieter, Rezept durchgespielt · manual

## Comments
