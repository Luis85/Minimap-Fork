# 08: Worktrees als eigener Bereich der Oberfläche

**What to build:** Klären, ob die Ansicht der Worktrees ein eigener Bereich der Oberfläche wird (`components/worktrees/` und `worktrees/`), und welche Dateien aus `sessions` dorthin ziehen; erst nach dem Merge von PR #49.

**Type:** grilling

**Status:** needs-triage

## Befund

- `src/renderer/src/components/sessions/`: 26 Einträge gehören zur Ansicht der Worktrees (etwa `WorktreeDetails.vue`, `WorktreeDiffPane.vue`, `WorktreeItem.vue`, `WorktreeList.vue`, `worktree-details.css`); der Ordner hat 177 Einträge und ist nach `components/workflow/` der größte.
- `src/renderer/src/sessions/worktree-choice.ts`, `worktree-cleanup.ts`, `worktree-details.ts`, `worktree-facts.ts`, `worktree-list.ts`, `worktree-merge.ts`, `worktree-offers.ts`, `worktree-preparation.ts`: acht reine Module der Worktrees im Bereich `sessions`.
- `docs/architecture.md:74` beschreibt `sessions` als Liste, Baum, Raster, Kacheln, Status, Leseansicht und neue Session; Worktrees kommen dort nicht vor, nur im Eintrag `git-bar` (`:82`).
- PR #49 legt `components/worktrees/` mit vier neuen Komponenten und `plugins/worktrees/` an, zieht aber nichts aus `sessions` um. Ohne Entscheidung liegt die Ansicht der Worktrees danach in drei Ordnern.

## Abnahmekriterien

- [ ] Entschieden und im Ticket festgehalten: ob `worktrees` ein Bereich wird, ob er unter `plugins/worktrees/` oder als Bereich neben `sessions` liegt, und welche Dateien umziehen (Liste).
  - Prüfung: critical · Nutzer bestätigt die Entscheidung · manual
- [ ] Der Umzug ist als Folgeticket in diesem Bereich angelegt, eine Session groß, mit `**Blocked by:**` auf das Ticket, das PR #49 abschließt.
  - Prüfung: standard · Folgeticket vorhanden · manual
- [ ] Die Tabelle der Bereiche in `docs/architecture.md` nennt die Entscheidung.
  - Prüfung: standard · Zeile vorhanden · manual

## Comments
