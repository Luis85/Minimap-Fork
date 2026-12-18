# 06: Ordnung von `src/shared`: lose Dateien und Richtungen der Fachordner

**What to build:** Eine Ordnerregel für `src/shared` entscheiden: welche losen Dateien in welchen Fachordner ziehen, ob `workflow/` und `git/` Unterordner bekommen und in welcher Ordnung ohne Kreis sich die Fachordner importieren dürfen.

**Type:** grilling

**Status:** needs-triage

## Befund

- 55 Dateien liegen direkt in `src/shared/`. Der Explorer steht an drei Stellen (`explorer.ts`, `explorer-delete.ts`, `explorer/`), die Umgebung an zwei (`environment.ts`, `environment/recent-cache.ts`), das Befehls-Register in 13 losen Dateien (`commands.ts`, `command-*.ts`, `*-menu-commands.ts`, `key-*.ts`), Browser und Studio-Gäste in vier (`browser*.ts`).
- `src/shared/workflow/` mischt das Board mit Prüfen und Abnehmen (zehn `review-*.ts`); `src/shared/git/` hat 47 Dateien flach, davon 15 `worktree-*.ts`.
- Kreise zwischen Fachordnern: `workflow` → `git` (`src/shared/workflow/review-decision.ts:3-4`) und `git` → `workflow` (`src/shared/git/worktree-preselect.ts:10`); `workflow` → `agent-inbox` (`src/shared/workflow/return-history.ts:2-3`) und zurück (`src/shared/agent-inbox/review-thread.ts:2`). fallow prüft Kreise nur zwischen Dateien; für `src/main` legt `.fallowrc.main.jsonc` eine Ordnung fest, für `src/shared` nicht.
- `architecture/106` ließ 23 lose Dateien wegen des Einstiegsbudgets liegen (`.scratch/architecture/issues/106-ordnerstruktur-aufraeumen.md:130`); das Budget ist seither neu gesetzt (`scripts/quality/entry-budget.json:2-3`). Ob es den Umzug heute trägt, ist nicht gemessen.
- PR #49 baut `commands.ts`, `app-menu-commands.ts`, `ribbon-areas.ts` und `settings.ts` um und legt neue Ordner an: Gespräch vor, Umzug nach dem Merge.

## Abnahmekriterien

- [ ] Die Ordnerregel für `src/shared` ist entschieden (was in einen Fachordner gehört, was lose bleiben darf) und steht in `docs/architecture.md` neben der Ordnerregel der Oberfläche.
  - Prüfung: standard · Ein Agent ohne Vorwissen ordnet zehn lose Dateien nach der Regel richtig zu · manual
- [ ] Die Ordnung der Fachordner ohne Kreis ist entschieden, mit der Wahl des Werkzeugs (zweiter fallow-Lauf wie `.fallowrc.main.jsonc` oder Zonen in `.fallowrc.jsonc`).
  - Prüfung: standard · Entscheidung unter `## Comments`, die zwei Kreise aus dem Befund haben eine Auflösung · manual
- [ ] Folgetickets für Umzug und Regel sind angelegt, je eins für eine Session, mit Messung des Einstiegsbudgets als Kriterium.
  - Prüfung: standard · Tickets unter `issues/`, nach PR #49 eingeplant · manual

## Comments
