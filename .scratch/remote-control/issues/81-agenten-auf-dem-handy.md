---
stage: build
---

# 81: Agenten auf dem Handy verwalten

**What to build:** Unter „Einstellungen“ stehen die Agenten je Projekt. Man legt sie an, ändert sie und gibt sie frei.

**Type:** task

**Blocked by:** None

**Status:** ready-for-agent

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 92, 93

## Abnahmekriterien

- [ ] Einstellungen → Agenten nennt die Agenten je Projekt und Dateien, die sich nicht lesen lassen.
  - Prüfung: review · Komponententest · tests/unit/renderer/src/phone/Agents.test.ts
- [ ] Ein Agent lässt sich anlegen und ändern; eine inzwischen geänderte Fassung wird nicht überschrieben, der Entwurf bleibt.
  - Prüfung: critical · Komponententest und echter Ordner · tests/unit/renderer/src/phone/Agents.test.ts, tests/unit/main/ipc/plugins/inbox/phone-agents.test.ts
- [ ] Werden die Rechte weiter, ist vor der Bestätigung nichts geschrieben.
  - Prüfung: critical · echter Ordner · tests/unit/main/ipc/plugins/inbox/phone-agents.test.ts
- [ ] Freigegeben wird nur die gezeigte Fassung; vorher beginnt der Agent nichts.
  - Prüfung: critical · echter Ordner · tests/unit/main/ipc/plugins/inbox/phone-agents.test.ts
- [ ] Der Server ändert Agenten nur mit beiden Rechten.
  - Prüfung: critical · Servertest · tests/unit/main/adapters/remote-control/inbox-agents.test.ts
