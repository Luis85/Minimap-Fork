---
stage: verify
resolved_from: ready-for-agent
---

# 97: Modellauswahl auf Opus 5.6 und Sonnet 5.6

**What to build:** Die Auswahl der Modelle nennt Opus 5.6 und Sonnet 5.6, auf die Claude Code seine Aliase zeigen lässt.

**Type:** task

**Blocked by:** —

**Status:** resolved


## Abnahmekriterien

- [x] Agentenprofile nennen Opus 5.6 und Sonnet 5.6; Einstellungen je Modell gelten für die neuen Fassungen.
  - Prüfung: standard · tests/unit/shared/claude/claude-settings.test.ts, tests/unit/main/adapters/claude-data/settings.test.ts
- [x] Ein Profil mit fest eingetragener Fassung nennt genau diese und gilt beim Bearbeiten als ihre Familie, nicht als „Standard“.
  - Prüfung: standard · tests/unit/renderer/src/agent-inbox/profiles.node.test.ts

## Comments

**2026-12-26:** Gebaut. `Entwurf grün` für `ad2d501b77` ([Lauf 51952768157](https://github.com/MichaelKayos/Minimap/actions/runs/51952768157)). Wer ein Profil mit fester Fassung über das Formular speichert, wechselt auf den Alias seiner Familie.
- 27.12.2026, Projektleitung: Mit Zusage des Nutzers geschlossen, zusammen mit 36 weiteren. Grundlage: alle Kriterien abgehakt, kein Vermerk über Offenes im Verlauf; nicht einzeln neu am Code geprüft.
