# 05: Checks starten bei Pull Requests

**What to build:** Freigegebene Checks laufen von selbst, wenn ein Ereignis aus `on` eintritt, und prüfen genau den Commit des Pull Requests.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04

**Status:** ready-for-agent

## Hinweise

- Vorhandene Auslöser und Grenzen der Autopiloten nutzen, keinen eigenen Beobachter bauen.
- `commit-pushed` gibt es erst mit PR #372. Die beiden anderen Ereignisse brauchen es nicht.

## Abnahmekriterien

- [x] `opened` und `ready-for-review` starten den Check in einem eigenen Worktree vom Stand des Pull Requests. Der Arbeitsordner eines Agenten oder Nutzers bleibt unberührt.
  - Prüfung: critical · Test mit echtem Git · manual
  - Beleg: test · tests/unit/main/workflows/commit-workspace.real-git.test.ts, tests/unit/main/app/pull-request-autopilot/commit-checks.test.ts, tests/unit/shared/checks/workflows.test.ts
- [x] Der geprüfte Commit steht am Ergebnis, auch wenn seit dem Ereignis ein neuerer kam.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/commit-workspace.real-git.test.ts, tests/unit/main/app/pull-request-autopilot/commit-checks.test.ts
- [ ] Nach dem Merge von PR #372 startet auch ein neuer Commit den Check und beendet den Lauf zum alten.
  - Prüfung: standard · Unit-Test · manual
- [x] Ein Pull Request aus einem Fork startet nichts. Ein geänderter Check wartet sichtbar auf Freigabe.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/pull-request-autopilot/commit-checks.test.ts
- [x] Je Projekt läuft höchstens ein Check gleichzeitig, weitere warten. Der Worktree wird danach aufgeräumt.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/workflows/commit-workspace.real-git.test.ts, tests/unit/main/app/pull-request-autopilot/commit-checks.test.ts

## Comments

- 2026-12-29 · Aus dem Wunsch des Nutzers geschnitten.
- 2026-12-29 · Befund vor dem Bau: Ein Lauf am Pull Request nimmt heute den vorhandenen Worktree des Branches (`src/main/workflows/git/pull-workspace.ts`), hält bei fremden Änderungen darin an und holt vor dem Start einen Anspruch auf GitHub (`triggers/pull-claim.ts`). Für Checks passt beides nicht: Der Ordner eines Agenten soll unberührt bleiben, und ein Check schreibt nichts, das andere Rechner abhalten müsste. Die Runtime braucht darum für alle Workflows eine zweite Art: ein eigener, losgelöster Worktree auf genau dem Commit des Ereignisses, ohne Anspruch, danach entfernt. Folge: Jeder Rechner, auf dem der Check freigegeben ist, führt ihn selbst aus.
- 2026-12-29 · Gebaut, bis auf den Start bei einem neuen Commit: Er wartet auf PR #372. Der Auslöser am Startknoten kennt dafür zwei allgemeine Angaben, `also` (weitere Ereignisse) und `pullCommit` (genau der Commit des Ereignisses, eigener Worktree, kein Anspruch auf GitHub). Eingeschaltet wird ein Check wie jeder Autopilot. Der neue Worktree wird vorbereitet wie für eine Session; fehlt dafür die Zustimmung, läuft der Check trotzdem. Aufgeräumt wird im Takt der Umgebung, auch nach einem Absturz. Wer den Pull Request jemand anderem zuweist, bekommt hier keine Prüfung, wie bei allen Autopiloten. Nicht von Hand am Fenster geprüft.
