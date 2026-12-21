---
stage: verify
---

# 156: Worktree-Merkliste und Setup-Freigaben entkoppeln

**What to build:** Die beiden lokalen Git-Bestände hinter fachliche Operationen legen.

**Type:** task

**Blocked by:** 147

**Status:** ready-for-agent

[Plan und gemeinsame Abnahme](../specs/persistenz.md) · [Zugriffe und Sonderfälle](../specs/persistenz-inventar.md)

## Abnahmekriterien

- [x] Tests erhalten die plattformspezifischen Ordnerschlüssel bei Öffnen und Entfernen.
- [x] Geänderte Befehle erben keine alte Zustimmung. Unlesbare Freigaben erlauben keine Ausführung.
- [x] Git-Arbeitsverzeichnis, Index und Schreibreservierungen bleiben außerhalb des Profilspeichers.

## Comments

[Prüfmatrix](../specs/persistenz-pruefung.md) und [Ausgabe der gemeinsamen Prüfungen](165-abschluss.md#comments).

21.12.2026 · Tests zu setup-approval und worktree-memory sowie die Worktree-Journeys prüfen plattformspezifische Schlüssel, Widerruf, Wiederöffnen und geänderte Befehle.
