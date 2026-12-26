---
stage: build
---

# 97: Modellauswahl auf Opus 5.6 und Sonnet 5.6

**What to build:** Die Auswahl der Modelle nennt Opus 5.6 und Sonnet 5.6, auf die Claude Code seine Aliase zeigen lässt.

**Type:** task

**Blocked by:** —

**Status:** ready-for-agent


## Abnahmekriterien

- [ ] Agentenprofile nennen Opus 5.6 und Sonnet 5.6; Einstellungen je Modell gelten für die neuen Fassungen.
  - Prüfung: standard · tests/unit/shared/claude/claude-settings.test.ts, tests/unit/main/adapters/claude-data/settings.test.ts
- [ ] Ein Profil mit fest eingetragener Fassung nennt genau diese und gilt beim Bearbeiten als ihre Familie, nicht als „Standard“.
  - Prüfung: standard · tests/unit/renderer/src/agent-inbox/profiles.node.test.ts

## Comments
