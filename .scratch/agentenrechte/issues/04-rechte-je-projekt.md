# 04: Rechte je Projekt speichern, Vorgabe nichts

**What to build:** Minimap kennt je Projekt, welche Werkzeuge und Rechte ein Agent hat; ohne Wahl hat er keine.

Plan: [Rechte und Werkzeuge der Agenten](../spec.md)

**Type:** task

**Blocked by:** 03

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein neues Projekt hat keine Rechte. Fehlt die gespeicherte Angabe oder ist sie unlesbar, gilt ebenfalls „nichts“, mit dem Grund als Wort.
  - Prüfung: critical · Unit-Tests je Fall · manual
- [ ] Nur der Mensch ändert die Rechte. Keine Datei im Repository und keine Operation für Agenten erweitert sie.
  - Prüfung: critical · Tests am Tor · manual
- [ ] Profil, Agent und Autopilot können nur enger sein als das Projekt.
  - Prüfung: critical · Unit-Tests · manual
- [ ] Ein ADR hält die Entscheidung fest.
  - Prüfung: review · Durchsicht · manual

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
