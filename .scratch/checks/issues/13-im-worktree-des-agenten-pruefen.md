---
stage: verify
---

# 13: Checks prüfen den Worktree des Agenten

**What to build:** Startet ein Agent einen Check aus seinem eigenen Worktree, liest, schreibt und prüft Minimap dort und nicht im Hauptordner.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 09

**Status:** ready-for-agent

## Hinweise

- Heute gilt für `checks.*` immer der Ordner der Umgebung (`caller.environment`). Ein Agent im Worktree prüft so nicht seine eigene Arbeit und schreibt neue Checks in den Hauptordner.
- Eigene Agenten nennen ihren Ordner schon über das Tor (`caller.run.workdir`). Ein Client mit Token hat keinen; er nennt den Worktree in der Anfrage, und nur einer aus der Umgebung gilt.
- Der Lauf merkt sich den Ordner, für jeden Workflow gleich; aufgerufene Workflows erben ihn. Keine Sonderregel für Checks in der Runtime.
- Läufe zu Pull Requests behalten ihren eigenen Worktree je Commit (05).

## Abnahmekriterien

- [x] Ein Agent im Worktree legt einen Check an und startet ihn. Datei, Skript, Lauf und genannter Commit gehören zu seinem Worktree; der Hauptordner bleibt unberührt.
  - Prüfung: critical · Test mit echtem Git · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts „ein Agent legt im eigenen Worktree einen Check an und prüft dort, der Hauptordner bleibt, wie er ist“; tests/unit/main/ipc/plugins/checks/folder.test.ts (Ordner des eigenen Agenten)
- [x] Ein Ordner außerhalb der Umgebung wird mit einem Grund abgelehnt, und nichts startet.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts, tests/unit/main/ipc/plugins/checks/folder.test.ts
- [x] Eine Gruppe prüft mit allen Schritten denselben Worktree. Verschwindet er, endet der Lauf mit einem Grund und nicht im Hauptordner.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts (Gruppe), tests/unit/main/workflows/commit-workspace.real-git.test.ts (Worktree verschwindet)
- [x] Die Bitte um Freigabe zeigt den Inhalt aus dem Worktree. Eine Freigabe gilt weiter nur für genau diesen Inhalt.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/checks/grant-requests.test.ts
- [x] Laufzeiten und Ergebnisse stehen beim Projekt, nicht getrennt je Worktree.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts

## Comments

- 2026-12-29 · Aus der Frage des Nutzers geschnitten, ob ein Agent mit ihm Checks definieren, konzipieren und umsetzen kann.
- 2026-12-30 · Gebaut. Ein eigener Agent nimmt seinen Worktree von selbst, andere Aufrufer nennen ihn mit `worktree`. Der Lauf merkt sich den Ordner; `workflows.start` nimmt ihn für jeden Workflow. In der laufenden App noch nicht ausprobiert.
