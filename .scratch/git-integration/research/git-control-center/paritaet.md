# Git-Kontrollzentrum · Funktionsvergleich

**Stand 22. Dezember 2026.** Die erste Ansicht ist als nachgeladene [Hauptseite](../../../../src/renderer/src/components/git-review/GitControlCenter.vue) eingebaut. Einstieg über die Git-Leiste. Links stehen Arbeitskopie, Worktrees und Branches, in der Mitte der Verlauf von HEAD, rechts die gewählte Änderung. Der Knopf „Git-Leiste“ öffnet die bestehenden Aktionen daneben. [Nutzerberichte und Bedienproben](vergleich.md).

## Was als Parität zählt

[Rebased im untersuchten Stand](https://github.com/DetachHead/rebased/blob/c43209530e16fd6c9ae6084610fd2b03e1e0b0d7/README.md) nennt die Git-Funktionen der IntelliJ Community Edition als Grundlage. Der Quellstand ist ein Bezugspunkt, keine Prüfung einer installierten Version. Das Aktionsregister unten erfasst statische Deklarationen. Ein Eintrag kann intern oder im Produkt deaktiviert sein. Gemeinsame Plattformfunktionen wie Dateihistorie, Annotationen und Suche können außerhalb dieses Registers liegen. Für die Abnahme dieselbe Aufgabe mit denselben Testdaten in einem benannten Rebased-Build und in Minimap prüfen. Ergebnis, sichtbare Zwischenstände, Abbruch und Wiederherstellung festhalten. Keine Prozentzahl aus Menüeinträgen ableiten.

| Aufgabe | Heute in Minimap | Noch zu prüfen oder zu bauen |
| --- | --- | --- |
| [Verlauf erkunden](https://www.jetbrains.com/help/idea/log-tab.html) | Graph ab HEAD, erste Eltern, Merge-Seitenlinien, Suche in geladenen Betreffzeilen, Namen, Refs und Hashes, ältere Seiten, Commitdetails und Diff | Gesamter Graph aller Refs einschließlich unverbundener Branches, Filter nach Ref, Pfad, Datum und Autor über den geladenen Ausschnitt hinaus, Sprung zu Hash, Vergleich zweier Stände, Baum einer Revision |
| Änderungen verstehen | Konflikte, Index und weitere Änderungen getrennt, zwei Diffs für denselben Pfad, binäre und gekürzte Diffs über die gemeinsame Anzeige | Drei Versionen nebeneinander, Zeilen und Hunks vormerken, ignorierte Dateien, Umbenennungen verfolgen, Blame und Dateiverlauf |
| Commit und Veröffentlichung | [Leiste](../../spec.md) mit Vormerken, Commit, Amend, Fetch, Pull, Push und expliziter Lease | Ausgewählte Commits veröffentlichen, bis zu einem Commit pushen, Signaturzustand anzeigen, Änderungen zwischen Vorschau und Bestätigung prüfen |
| Branches und Remotes | Lokale Branches und lokal bekannte Branches auf origin, Worktree-Pfade, Upstream-Abstand. Wechsel über Leiste | Weitere Remotes verwalten, Tags anlegen und veröffentlichen, Branch umbenennen, divergente Branches vergleichen, ausgecheckten und betrachteten Branch getrennt markieren |
| [Worktrees](https://git-scm.com/docs/git-worktree) | Status und Pfad, Verwaltung in den vorhandenen Minimap-Ansichten | Aus dem Graphen anlegen, Besitzer und laufende Sessions verknüpfen, Sperren und verwaiste Einträge mit Vorschau prüfen |
| Stashes | Liste und Aktionen der Leiste einschließlich Apply, Pop und Drop | Auswahl einzelner Dateien, Vorschau neben dem Graphen, als Branch wiederherstellen, Sammelaktionen gesondert bewerten |
| [Historie ändern](https://www.jetbrains.com/help/idea/edit-project-history.html) | Amend in der Leiste | Reset-Modi, Revert, Cherry-pick, interaktiver Rebase mit Reword, Drop, Fixup, Squash, Sortieren und Aufteilen. Vorher betroffene lokale und veröffentlichte Commits zeigen |
| [Konflikte lösen](https://www.jetbrains.com/help/idea/resolve-conflicts.html) | Konfliktgruppe, bestehende Abläufe der Git-Leiste | Gemeinsame Basis und beide Seiten mit konkreten Ref-Namen, editierbares Ergebnis, Fortsetzen, Überspringen und Abbrechen je Vorgang einschließlich Neustart prüfen |
| Repository einrichten | Die Seite setzt ein geöffnetes Repository voraus | Init, Clone, flachen Klon vervollständigen, Submodule und mehrere Wurzeln gegen Referenz prüfen |
| [Eigenheiten von Rebased](https://github.com/DetachHead/rebased/blob/c43209530e16fd6c9ae6084610fd2b03e1e0b0d7/README.md#exclusive-features) | Verlauf in Hauptbereich und Leiste, kein neuer Projektordner oder Suchindex für diese Ansicht | Position und Auswahl pro Umgebung merken, Kosten von Dateisuche separat ausweisen, Vue-Hervorhebung im Diff prüfen. JetBrains-Marktplatz und TextMate-Kompatibilität als eigene Produktentscheidung behandeln |

## Reihenfolge und Abnahme

1. **Orientierung.** Fixture mit main, nicht gemergtem feature, Tag, zweitem Remote, Linked Worktree und losgelöstem HEAD. Ref auswählen, Merge-Basis und beide Seiten zeigen. HEAD, Index, Arbeitsdateien und Sessions bleiben gleich. Alte Antworten nach Wechsel verwerfen. Ein [Worktree](https://git-scm.com/docs/git-worktree) hat einen eigenen HEAD und Index. Lokale Remote-Refs brauchen einen sichtbaren Aktualitätsstand.
2. **Prüfen.** Eine Datei teils vormerken und weiterbearbeiten. In der Vorschau müssen exakt die später geschriebenen Zeilen stehen. Zwischen Leiste und Zentrum Auswahl, Filter und Scrollposition erhalten. Bei mehreren Vergleichen die Endpunkte nennen. Große Historien seitenweise lesen, gekürzte Ergebnisse benennen. [Aktuelle Grenzen](../../../../src/shared/git/history.ts) sind 100 Commits je Schritt, maximal 2.000 auf der Hauptlinie und 30 je Merge.
3. **Ändern und zurückfinden.** Zuerst lokale, isolierte Test-Repositories. Bei laufender Session keine stillen Wechsel. Vor Änderungen Identität und Ausgangsstand neu prüfen. Bei Konflikt anhalten. Nach Umschreiben alte und neue Serie vergleichen. [git range-diff](https://git-scm.com/docs/git-range-diff) dient der menschlichen Prüfung und liefert kein stabiles Maschinenformat.
4. **Veröffentlichen.** Test mit zwei Klonen und einem konkurrierenden Push. Bei abweichendem Remote-Stand verweigern. [Git dokumentiert](https://git-scm.com/docs/git-push) die explizite Lease mit erwartetem Objekt. Die [lokalen Freigaberegeln](../../../../docs/adr/0025-manuell-committen-und-pushen.md) und [Löschgrenzen](../../../../docs/adr/0026-manuell-entfernen.md) bleiben verbindlich. Neue Befehle erfordern eine Erweiterung von [ADR 0022](../../../../docs/adr/0022-git-leiste-liest-und-schreibt.md).

## Inventar zum Nachprüfen

Aus den drei XML-Dateien mit XPath `//action[@id]` gelesen. 122 Einträge einschließlich Hilfsaktionen. Für eine neue Referenzversion zuerst die Differenz der IDs prüfen.

### [backend · 113](https://github.com/DetachHead/rebased/blob/c43209530e16fd6c9ae6084610fd2b03e1e0b0d7/plugins/git4idea/backend/resources/intellij.vcs.git.backend.xml)

- `Git.Init`
- `Git.Log`
- `Git.BrowseRepoAtRevision`
- `Git.CheckoutRevision`
- `Git.CreateNewBranch`
- `Git.CreateNewTag`
- `Git.PushUpToCommit`
- `Git.Reset.In.Log`
- `Git.Revert.In.Log`
- `Git.Uncommit`
- `Git.Reword.Commit`
- `Git.Squash.Commits`
- `Git.Drop.Commits`
- `Git.Show.WorkingTrees`
- `Git.CreateNewWorkingTree`
- `Git.Drop.Selected.Changes`
- `Git.InMemory.Extract.Selected.Changes`
- `Git.New.Branch.In.Log`
- `Git.Log.Branches.Change.Branch.Filter`
- `Git.Log.Branches.Navigate.Log.To.Selected.Branch`
- `Git.Log.Hide.Branches`
- `Git.Log.Branches.Change.Branch.Filter.On.Selection`
- `Git.Log.Branches.Navigate.Log.To.Branch.On.Selection`
- `Git.Fixup.To.Commit`
- `Git.Squash.Into.Commit`
- `Git.Interactive.Rebase`
- `Git.Commit.And.Push.Executor`
- `Git.Add`
- `Git.CompareWithBranch`
- `Git.Cleanup.Branches`
- `Git.Rebase.Abort`
- `Git.Rebase.Continue`
- `Git.Rebase.Skip`
- `Git.Merge.Commit`
- `Git.Merge.Abort`
- `Git.Stash`
- `Git.Unstash`
- `Git.Pull`
- `Git.Fetch`
- `Git.Unshallow`
- `Git.Merge`
- `Git.Rebase`
- `Git.ResolveConflicts`
- `Git.RevertResolved`
- `Git.Branches`
- `Git.Tag`
- `Git.Reset`
- `Git.Configure.Remotes`
- `Git.Clone`
- `Git.Revert.Abort`
- `Git.CherryPick.Continue`
- `Git.CherryPick.Abort`
- `git.update.force.pushed.branch`
- `Git.FindMergedLocalBranches`
- `Git.PrefillRecentPushTargets`
- `Git.Ref.Compare.With`
- `Git.Ref.Diff.With.Local`
- `Git.Rename.Local.Branch`
- `Git.Tag.Push`
- `Git.ShowBranches`
- `Git.Toolbar.ShowMoreActions`
- `Git.Log.Show.Command`
- `Git.AddCommitToRemoteBranch`
- `Git.PushSelectedCommits`
- `Git.CreateNewBranch.FromCommit`
- `Git.Log.HighlightCherryPickedCommits`
- `Git.OpenExcludeFile`
- `git4idea.commands.TestGitHttpLoginDialogAction`
- `CopyPathFromRepositoryRootProvider`
- `Git.Show.Stage`
- `Git.Commit.Stage`
- `Git.Stage.Enable`
- `Git.Stage.Disable`
- `Git.Stage.Add`
- `Git.Stage.Add.No.Content`
- `Git.Stage.Reset`
- `Git.Stage.Revert`
- `Git.Stage.AcceptTheirs`
- `Git.Stage.AcceptYours`
- `Git.Stage.Merge`
- `Git.Stage.ThreeSideDiff`
- `Git.Stage.ToggleIgnored`
- `Git.Stage.ToggleCommitAll`
- `Git.Stage.Add.All`
- `Git.Stage.Add.Tracked`
- `Git.Stage.Show.Staged`
- `Git.Stage.Show.Local`
- `Git.Stage.Compare.Local.Staged`
- `Git.Stage.Compare.Staged.Local`
- `Git.Stage.Compare.Staged.Head`
- `Git.Stage.Compare.Three.Versions`
- `Git.Stage.Stash.Files`
- `Git.ChangesView.Merge`
- `Git.ChangesView.AcceptTheirs`
- `Git.ChangesView.AcceptYours`
- `Git.Stash.Silently`
- `Git.Stash.Pop`
- `Git.Stash.Apply`
- `Git.Stash.UnstashAs`
- `Git.Stash.Drop`
- `Git.Stash.Clear`
- `Git.Show.Stash`
- `Git.Stash.Refresh`
- `Git.Stash.Toggle.Split.Preview`
- `main.toolbar.git.MergeRebase`
- `gpg.agent.configuration`
- `Git.Branches.Popup.Fetch`
- `Git.WorkingTrees.Remove`
- `Git.WorkingTrees.Open`
- `Git.WorkingTrees.Refresh`
- `Git.WorkingTrees.Prune`
- `Git.WorkingTrees.ToggleLock`
- `Git.WorkingTrees.OpenReview`

### [shared · 8](https://github.com/DetachHead/rebased/blob/c43209530e16fd6c9ae6084610fd2b03e1e0b0d7/plugins/git4idea/shared/resources/intellij.vcs.git.shared.xml)

- `git.branches.show.tags`
- `git.branches.popup.filter.by.action`
- `git.branches.popup.filter.by.repository`
- `git.branches.group.by.directory`
- `git.branches.group.by.repository`
- `git.branches.show.recent`
- `git.branches.popup.resize`
- `Git.Checkout.Update`

### [frontend · 1](https://github.com/DetachHead/rebased/blob/c43209530e16fd6c9ae6084610fd2b03e1e0b0d7/plugins/git4idea/frontend/resources/intellij.vcs.git.frontend.xml)

- `main.toolbar.git.Branches`
