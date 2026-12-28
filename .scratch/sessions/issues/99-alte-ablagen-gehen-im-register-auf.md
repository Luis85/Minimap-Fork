---
stage: refine
---

# 99: Die alten Ablagen der Sessions gehen im Register auf

**What to build:** Was Minimap zu einer Session weiß, steht einmal im Eintrag des Registers; die alten Nebenablagen entfallen.

**Type:** task

**Blocked by:** 100

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 5, [Paket 20](../../architecture/pakete/20-session-kern-zielbild.md) Schritt 4 · Entscheidungen 372, 381

**Anforderungen:** A9, A28

Fünf alte Ablagen liegen seit sessions/70 als eigene Tabellen unter `links` in `session-register.json` (`src/main/adapters/app-data/session-links.ts`), der übrige Code nutzt weiter ihre alten Ports. Es sind „gestartet aus“, automatische Sessions, Konten, Epics und die Kennungen direkter Terminals; `decorate` mischt sie bei jeder Änderung in den Eintrag. Die Ereignisse baut 113. Gefunden vom Architekten beim Soll/Ist der Sessions, am Code von `144f46ff5b` gelesen.

## Abnahmekriterien

- [ ] Die fünf Ablagen stehen als Felder am Eintrag; ihre alten Ports sind entfernt. Vorhandene Daten ziehen ohne Verlust um, und eine ältere App findet nach dem Rückweg, was `docs/breaking-changes.md` verspricht.
  - Prüfung: critical · Test des Umzugs mit Daten jeder Ablage; Test des Rückwegs · manual
- [ ] Eine Angabe zu einer Kennung, die noch keinen Eintrag hat, bleibt erhalten und findet ihn, sobald der Anbieter die Session nennt.
  - Prüfung: critical · Test: Angabe vor dem Eintrag, Neustart dazwischen · manual
- [ ] Ein Abbruch mitten im Umzug und ein zweiter Umzug verlieren und verdoppeln nichts. Die Originaldateien bleiben als Sicherung unverändert.
  - Prüfung: critical · Test mit Abbruch an jeder Stelle · manual
- [ ] In `session-register.json` schreibt nur noch der Session-Dienst; `session-links.ts` ist aus der Liste in 103 verschwunden.
  - Prüfung: critical · Regeltest aus 103 · manual
- [ ] Den Zustand `lost` gibt es nicht mehr: Niemand setzt ihn. Eine gespeicherte Zeile mit `lost` liest die App als `unclear`, das den Schreiber sperrt; kein Eintrag geht verloren.
  - Prüfung: standard · Test mit einer gespeicherten Zeile `lost` · manual

## Comments

- 2026-12-28: Angelegt nach dem Soll/Ist des Architekten. Offen für die Triage: ein Ticket oder zwei (Ablagen, Ereignisse).
- 2026-12-28, Ergänzung des Architekten zu den Ereignissen: Direkte Terminals von Codex und Gemini und Shells stehen im Register, lösen aber kein `session.*` aus. `session.run-finished` nennt keine Kennung des Laufs. Ein Ereignis für den Start gibt es nicht; das wäre neu. Das Modell der Session steht in 100, die Kennung nach `/clear` in 101.
- 2026-12-28: `lost` geprüft von Codex 1: kein Setzer in `src` und `tests`; `session-record.ts` erlaubt ihn, `session-retention.ts:45` bewahrt ihn, `providers/ownership.ts:86` sperrt ihn nicht.
- 2026-12-28: Reihenfolge nach E375: Teil des Session-Kerns, nach 79. Läufe und Terminals ohne Session bekommen eigene Objekte (E368, E369); die Ablagen danach aufteilen.
- 2026-12-28 (Schnitt zu Paket 20): Triage erledigt: zwei Tickets. Hier bleiben die fünf Ablagen und der Zustand `lost`, die Ereignisse stehen in 113. Läufe und Shells ziehen danach aus (118, 119).
