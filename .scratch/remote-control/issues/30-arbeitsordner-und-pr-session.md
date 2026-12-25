---
stage: build
---

# 30: Sessions im Arbeitsordner und am Pull Request beginnen

**What to build:** Eine neue Session beginnt auch im Arbeitsordner, wenn dort schon jemand arbeitet, und jeder Pull Request hat einen Knopf in seine Session.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 22, 23

**Anforderungen:** A1

## Abnahmekriterien

- [ ] Eine neue Session im Arbeitsordner beginnt auch neben einer anderen; vorher steht dort „geteilt“. Startet oder stoppt dort gerade etwas, bleibt sie gesperrt.
  - Prüfung: critical · Unit- und Komponententest · studio
- [ ] Die Übersicht eines Pull Requests zeigt „Zur Session“, wenn es einen offenen Chat dazu gibt, sonst „Session starten“. Solange der Autopilot ihn hat, fehlt „Session starten“.
  - Prüfung: standard · Komponententest · studio
- [ ] Fehlt der Worktree, entsteht er vom Branch auf GitHub; aus einem Fork nie. Einrichtungsbefehle laufen nur mit einer Zustimmung, die es schon gibt.
  - Prüfung: critical · Unit-Test · studio

## Comments

- Gebaut in PR #372.
- Grenze: Gibt es den Branch schon lokal, aber in keinem Worktree, scheitert das Anlegen mit „Worktree konnte nicht vorbereitet werden“.
