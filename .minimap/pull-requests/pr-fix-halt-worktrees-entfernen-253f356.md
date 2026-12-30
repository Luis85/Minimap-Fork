---
schema_version: 3
id: "pr-fix-halt-worktrees-entfernen-253f356"
title: "Kein langer Halt beim Entfernen mehrerer Worktrees"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T21:22:06.516Z"
blocked_by: []
arbeitsstand: null
branch: "fix/halt-worktrees-entfernen"
base: "main"
worktree: ".claude/worktrees/fix-halt-worktrees-entfernen"
created_at: "2026-12-30T21:22:06.516Z"
updated_at: "2026-12-30T21:22:06.516Z"
github: null
---

# Kein langer Halt beim Entfernen mehrerer Worktrees

`pr-fix-halt-worktrees-entfernen-253f356` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Werden mehrere Worktrees auf einmal entfernt, rechnet Minimap dabei nur noch kurz. Bisher hing die Beobachtung aller Worktrees an einer einzigen Stelle, jetzt hat jeder seine eigene.

**Nutzen:** Wer aufräumt, kann am Rechner und am Handy weiterarbeiten. Bisher antwortete der Server danach bis zu 11 Sekunden lang nicht.

**Outcome:** Kein Stillstand ab einer Sekunde beim Entfernen von fünf Worktrees. In der Probe mit 20 Worktrees sank der längste von 3,2 auf 0,5 Sekunden. Ob das am echten Server ebenso gilt, zeigt sein Protokoll nach dem Einspielen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/performance/issues/17-halt-nach-dem-entfernen-mehrerer-worktrees.md` · gebaut, Messung an einer ganzen Instanz offen

## Von Hand prüfen

- Mehrere Worktrees auf einmal entfernen, während ein Handy verbunden ist: Die Ansicht reagiert weiter, und das Board zeigt danach die übrigen.

## Offen

- Ziel sind 0,1 Sekunden. In der Probe bleiben 0,5 Sekunden bei fünf Worktrees, weil jede gelöschte Datei einzeln gemeldet wird.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `watch-hub.ts`: Liegen angemeldete Wurzeln ineinander, gilt für einen Verbraucher die nächste statt der obersten. Ein Wächter darüber übernimmt ihn nicht.
- `watchApart` in `ports/file-watcher.ts`: meldet einen Worktree an, beobachtet darin und gibt beides zusammen frei. Board und Studio nutzen es.
- Ist ein Worktree zugleich als eigene Umgebung offen, hat er jetzt einen eigenen Wächter neben dem des Hauptordners.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests zu Umgebung, Board-Wächter und Studio
- [ ] `CI grün` auf dem letzten Commit

</details>
