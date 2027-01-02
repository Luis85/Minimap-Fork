# 539: Prüf-Worktrees bleiben stehen, weil ihre Akten älter sind als die im Hauptordner

**What to build:** Ein Worktree, den Minimap für einen beendeten Prüflauf angelegt hat, wird entfernt, auch wenn `main` inzwischen weitergezogen ist. Nichts Ungesichertes geht dabei verloren.

**Type:** task

**Status:** needs-triage

Verwandt: 538 (Löschschutz im Takt der Läufe)

## Was passiert

Der Löschschutz (`recordsAtRisk` in `src/main/app/pr-removal.ts`) hält einen Worktree, sobald eine seiner PR-Akten vom Hauptordner abweicht oder dort fehlt. Er fragt nicht, ob die Akte in Git gesichert ist. Zieht `main` weiter, weichen auch unveränderte, committete Akten ab.

**Vermutet:** So bleiben Prüf-Worktrees auf Dauer stehen. Prüfweg: bei den stehen gebliebenen Worktrees der Workflow-Läufe `git status` und die abweichenden Akten vergleichen, nur lesend.

## Entscheidung

Offen, der Nutzer entscheidet: Braucht eine Akte Schutz, die unverändert und in einem Commit gesichert ist, den ein anderer Branch enthält? Es geht um automatisches Löschen.

## Abnahmekriterien

- [ ] Eine geänderte oder nicht committete Akte schützt ihren Worktree weiter.
  - Prüfung: critical · Test mit echtem Git
- [ ] Ein Commit, den kein anderer Branch enthält, schützt weiter.
  - Prüfung: critical · Test mit echtem Git
- [ ] Ein beendeter Prüf-Worktree ohne Ungesichertes wird entfernt, auch wenn `main` andere Fassungen der Akten hat.
  - Prüfung: critical · Test mit echtem Git

## Comments

- 31.12.2026, Projektleitung: Als eigenes Ticket festhalten, nach 0.1.0. An 538 ändert das nichts.
