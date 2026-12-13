# 11: Branches wechseln, anlegen, löschen

**What to build:** Eine Branch-Liste in der Leiste wechselt, legt an und löscht Branches; bei störenden Änderungen bietet sie einen Stash an, Branches in Worktrees sind markiert.

**Type:** task

**Blocked by:** 10

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Branch-Name im Kopf der Leiste ist ein Knopf, der die Liste der Branches öffnet (I17).
- [ ] Die Liste zeigt lokale Branches; einer, der in einem Worktree ausgecheckt ist, trägt „in Worktree <name>“ und ist nicht wählbar (I12).
- [ ] Wechseln nutzt `switch`; stören offene Änderungen, fragt Minimap „Änderungen in einen Stash legen und wechseln“ oder „Abbrechen“, beim Zurückwechseln bietet sie an, den Stash wieder anzuwenden (I11).
- [ ] Arbeiten Sessions im Ordner, fragt Minimap vor dem Wechsel nach und nennt sie (I4).
- [ ] „Neuer Branch“ legt vom aktuellen Commit an und wechselt dorthin.
- [ ] „Löschen“ nutzt `branch -d`; hat der Branch nicht zusammengeführte Commits, bietet Minimap `branch -D` nach deutlicher Rückfrage an (I5).

Entscheidungen in [`../spec.md`](../spec.md).

## Comments
