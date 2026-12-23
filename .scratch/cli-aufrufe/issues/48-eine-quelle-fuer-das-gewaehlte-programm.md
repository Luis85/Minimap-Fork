---
stage: ready
---

# 48: Eine Quelle für das gewählte Programm

**What to build:** Der gewählte Pfad steht nur in der Programmsuche. `AgentPrograms.find` ist eine reine Abfrage; jeder Start fragt `locate`. Die Autopilot-Prüfung beachtet die Wahl und löscht sie nicht mehr.

**Type:** bug

**Blocked by:** 45

**Status:** ready-for-agent

Aus der Architekturprüfung vom 2026-12-23 (Befund durch Lesen, vor der Änderung ein roter Test).

## Einstiegspunkte (Stand 2c058952d)

- `src/main/adapters/platform/unix.ts:129-153`, `win32.ts:267-294`: `chosen` als zweite Ablage, gesetzt durch `locateClaude`.
- `src/main/cli-calls/programs.ts:108-135`; `src/main/app/autopilot-check.ts:24` ruft `find('claude')` ohne Pfad.
- `src/main/app/provider-registry.ts:268-272`, `src/main/app/headless.ts:70-72`.

## Abnahmekriterien

- [ ] Die Autopilot-Prüfung prüft den gewählten Pfad; danach startet Claude weiter mit ihm.
  - Prüfung: standard · Unit-Test, vorher rot · manual
- [ ] Ein gewähltes Programm, das die Prüfung nicht besteht, startet auf keinem Weg ersatzweise ein anderes; der Grund ist `program-missing` oder `program-incompatible`.
  - Prüfung: standard · Unit-Test für Terminal, Chat, Turn und Quota · manual
- [ ] Ein Start vor der ersten Prüfung der App nimmt den gewählten Pfad.
  - Prüfung: standard · Unit-Test · manual
- [ ] Alias und Funktion der Login-Shell nach ADR 0007 gehen weiter; die Login-Shell läuft nicht je Start.
  - Prüfung: standard · bestehende Tests, Unit-Test zählt die Aufrufe · manual

## Comments
