---
stage: build
---

# 78: Remote Control mit der App einschalten

**What to build:** Ein Haken im Dialog von Remote Control lässt die Freigabe mit jedem Start von Minimap beginnen.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 87

## Abnahmekriterien

- [ ] Mit dem Haken erreicht ein gekoppeltes Gerät den Rechner nach dem Start der App, ohne dass dort jemand klickt.
  - Prüfung: critical · E2E und manual · tests/e2e/jobs/18-vom-handy-weiterarbeiten/mit-der-app-einschalten.e2e.mjs
- [ ] Der Haken ist anfangs aus. Er öffnet nie eine Einladung und ändert die laufende Freigabe nicht.
  - Prüfung: critical · Unit- und Komponententest · tests/unit/renderer/src/components/sessions/RemoteControl.test.ts
- [ ] Fehlt das WLAN beim Start, beginnt die Freigabe, sobald es da ist; wer sie ausschaltet, beendet auch die Versuche.
  - Prüfung: review · Unit-Test · tests/unit/main/remote-control/launch.test.ts
