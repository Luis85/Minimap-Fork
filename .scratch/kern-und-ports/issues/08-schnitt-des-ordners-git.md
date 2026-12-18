# 08: Schnitt des Ordners `git` entscheiden

**What to build:** Entscheiden, ob `src/main/git/` in eigene Funktionen für Worktrees, Git-Leiste und Prüfen geteilt wird, mit Zonen und Richtungen in `.fallowrc.main.jsonc`, und den Umbau in Tickets schneiden.

**Type:** grilling

**Status:** needs-triage

## Befund

- `src/main/git/` hat 50 Dateien und 6130 Zeilen in einer fallow-Zone (`.fallowrc.main.jsonc:50`); die Einstiegsdatei `src/main/git/index.ts:2-26` bedient drei Themen: Worktrees (`createWorktrees`, `createWorktreePreparation`), Git-Leiste (`readBranches`, `createGitActions`), Prüfen (`reviewHead`, `fileReviews`).
- `createWorktrees` gibt rund 36 Glieder zurück (`src/main/git/worktree-watch.ts:486-543`, dazu Teile aus `worktree-reads.ts` und `worktree-removal.ts`); der Typ ist `ReturnType<typeof createWorktrees>` (`:546`).
- `src/main/git/worktree-watch.ts` hat 392 Codezeilen, die Grenze ist 400 (`max-lines`).
- Welche der drei Themen einander nutzen dürfen, prüft heute kein Werkzeug.
- PR #49 baut eine Erweiterung „Worktrees“; beim Merge blieb `worktreeDetails` im Kern, weil die Ticket-Prüfung von `main` es ohne Erweiterung liest.

## Abnahmekriterien

- [ ] Entschieden: teilen oder nicht; wenn ja, welche Funktionen mit welchen Einstiegsdateien und Richtungen, und was mit der Erweiterung „Worktrees“ aus PR #49 geschieht.
  - Prüfung: critical · Entscheidung im Ticket, vom Menschen bestätigt · manual
- [ ] Bei „teilen“: Umbautickets in diesem Bereich, je Schritt eine Sitzung, frühestens nach dem Merge von PR #49 und nach integrationsreview/19 bis 27.
  - Prüfung: standard · Tickets angelegt, mit `**Blocked by:**` · manual
- [ ] Entschieden, ob eine Funktion ihre Schnittstelle als benannten Typ statt als `ReturnType<…>` führt.
  - Prüfung: standard · Entscheidung im Ticket · manual

## Comments
