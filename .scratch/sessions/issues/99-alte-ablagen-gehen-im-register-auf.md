---
stage: refine
---

# 99: Die alten Ablagen und Ereignisse der Sessions gehen im Register auf

**What to build:** Was Minimap zu einer Session weiß, steht einmal im Eintrag des Registers; die alten Nebenablagen und ein zweiter Weg für Ereignisse entfallen.

**Type:** task

**Blocked by:** 79

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5

Fünf alte Ablagen liegen seit sessions/70 als eigene Tabellen unter `links` in `session-register.json` (`src/main/adapters/app-data/session-links.ts`), der übrige Code nutzt weiter ihre alten Ports. `src/main/sessions/session-events.ts` meldet `session.*` neben dem Register. Gefunden vom Architekten beim Soll/Ist der Sessions, am Code von `144f46ff5b` gelesen.

## Abnahmekriterien

- [ ] Die fünf Ablagen stehen als Felder am Eintrag; ihre alten Ports sind entfernt. Vorhandene Daten ziehen ohne Verlust um, und eine ältere App findet nach dem Rückweg, was `docs/breaking-changes.md` verspricht.
  - Prüfung: critical · Test des Umzugs mit Daten jeder Ablage; Test des Rückwegs · manual
- [ ] Ereignisse zu Sessions kommen aus dem Register, jedes genau einmal, in der bisherigen Reihenfolge.
  - Prüfung: critical · Test der Ereignisfolge vor und nach dem Umbau · manual
- [ ] Den Zustand `lost` gibt es nicht mehr: Niemand setzt ihn. Eine gespeicherte Zeile mit `lost` liest die App als `unclear`, das den Schreiber sperrt; kein Eintrag geht verloren.
  - Prüfung: standard · Test mit einer gespeicherten Zeile `lost` · manual

## Comments

- 2026-12-28: Angelegt nach dem Soll/Ist des Architekten. Offen für die Triage: ein Ticket oder zwei (Ablagen, Ereignisse).
- 2026-12-28, Ergänzung des Architekten zu den Ereignissen: Direkte Terminals von Codex und Gemini und Shells stehen im Register, lösen aber kein `session.*` aus. `session.run-finished` nennt keine Kennung des Laufs. Ein Ereignis für den Start gibt es nicht; das wäre neu. Das Modell der Session steht in 100, die Kennung nach `/clear` in 101.
- 2026-12-28: `lost` geprüft von Codex 1: kein Setzer in `src` und `tests`; `session-record.ts` erlaubt ihn, `session-retention.ts:45` bewahrt ihn, `providers/ownership.ts:86` sperrt ihn nicht.
- 2026-12-28: Reihenfolge nach E375: Teil des Session-Kerns, nach 79. Läufe und Terminals ohne Session bekommen eigene Objekte (E368, E369); die Ablagen danach aufteilen.
