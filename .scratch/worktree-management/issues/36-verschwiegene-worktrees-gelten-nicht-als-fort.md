---
stage: build
---

# 36: Ein Worktree, den Git verschweigt, gilt nicht als fort

**What to build:** Kann Git den Eintrag eines Worktrees nicht lesen, fehlt er in `git worktree list`, und der Befehl meldet trotzdem Erfolg. Minimap merkt das und trifft keine Entscheidung mehr, die Dateien, Branches oder Einträge ändert, aus dem bloßen Fehlen in der Liste.

**Type:** bug

**Status:** ready-for-agent

Fund von Codex 2 (27. Dezember 2026) bei den Akten der Pull Requests, von der Leitung für alle Schreibentscheidungen zugeordnet.

Git legt je Worktree einen Ordner unter `<Git-Ordner>/worktrees/` an und überspringt ihn still, wenn sich darin `gitdir` nicht lesen lässt, etwa ohne Rechte oder solange ein anderes Programm die Datei hält. Vollständig ist eine Liste nur, wenn jeder dieser Ordner entweder in ihr steht oder sicher kein Worktree mehr ist.

Stellen, die heute aus dem Fehlen schließen: `src/main/git/squash-branch.ts` (Branch nirgends ausgecheckt, also löschen), `timed-out-removal.ts` und `worktree-cleanup.ts` (nach `prune` nicht mehr da, also entfernt; dazu, was `prune` selbst entfernt), `worktree-watch.ts` (Gedächtnis `keepOnly`, Meldung „ist fort“ für den Autopiloten), `new-worktree.ts` (`listedNow`), `ticket-worktree.ts`, `src/main/adapters/git-cli/pr-local.ts` und `personal.ts` (Branch nirgends ausgecheckt), `src/main/workflows/git/pull-workspace.ts` (`null`: nirgends).

## Abnahmekriterien

- [ ] Eine Stelle im Hauptprozess sagt, ob die Liste vollständig ist. Lässt sich das nicht feststellen, gilt sie als unvollständig. Ein leerer oder verwaister Ordner unter `worktrees/`, der sicher kein `gitdir` hat, macht sie nicht unvollständig.
  - Prüfung: critical · Test mit echten Dateien: lesbar, `gitdir` fehlt, `gitdir` nicht lesbar, Ordner nicht lesbar · manual
- [ ] Ist die Liste unvollständig, löscht Minimap keinen Branch, führt kein `git worktree prune` aus, meldet keinen Worktree als entfernt und vergisst nichts über ihn. Die Aktion endet mit einem vorhandenen Grund.
  - Prüfung: critical · Test je Stelle aus der Liste oben · manual
- [ ] Ist die Liste unvollständig, gilt ein Branch nicht als „nirgends ausgecheckt“: Commits, Merges und Arbeitsordner für Pull Requests und Workflows lehnen ab, statt an anderer Stelle zu schreiben. Steht der gesuchte Worktree in der Liste, geht alles weiter.
  - Prüfung: critical · Test je Stelle · manual
- [ ] Anzeigen und Lesen arbeiten mit dem weiter, was Git nennt.
  - Prüfung: standard · Test des Beobachters mit unvollständiger Liste · manual

## Comments

- 2026-12-27: Angelegt. `src/main/git/native-folders.ts`, `realPath` und `src/main/pull-requests/` bearbeitet Codex 2 mit dateien/99 und den Akten; dort hier nichts ändern. Dass eingeschränkte Listen über `copies` und `lockedBranches` fremde Ordner verraten können, ist ein eigener Befund und gehört nicht hierher.
