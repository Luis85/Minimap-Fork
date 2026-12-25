# 12: Git lesen: Branch, Checkout und Worktrees beobachten, Prüfung lesen

**What to build:** Ein Aufrufer beobachtet Branch, Checkout und Worktrees einer Umgebung als Strom und liest Einzelheiten, Diffs und Commits eines Worktrees, den Prüfstand der Dateien eines Tickets, die zugelassenen Befehle der Einrichtung und die Vorschau auf Aufräumen und verwaiste Einträge, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, agenten-zugriff/38, workflow-board/68, 08

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 122, 146, 97, 107, 267

**Anforderungen:** A2, A4, A5

Einträge (13): `git.fileReview`, `git.worktreeText`, `git.reviewDiff`, `git.worktreeDetails`, `git.markdownHead`, `git.watchBranch`, `git.watchCheckout`, `git.watchWorktrees`, `git.worktreeDiff`, `git.setupApproval`, `worktrees.worktreeCommit`, `worktrees.cleanUpPreview`, `worktrees.removeEntriesPreview`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G2. Präfix der Operationen: `git.*` (E146). Die Kanäle von `worktrees` heißen im Vertrag weiter `git.…`.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
- [ ] Was heute nur als Ereignis antwortet, antwortet als Ergebnis oder als Strom mit Momentaufnahme; ein Paar aus Beobachten und Abbestellen wird ein Strom.
  - Prüfung: standard · Test je betroffener Operation · manual
- [ ] `git.watchBranch`, `git.watchCheckout` und `git.watchWorktrees` werden Ströme mit Momentaufnahme (heute `git.branch`, `git.checkout`, `git.worktrees` und `git.worktreeSupport`). Die Wächter gehören zur Umgebung, nicht zu einem Fenster.
  - Prüfung: critical · Test je Strom mit zwei Abonnenten; nach dem Ende der Umgebung bleibt kein Wächter · manual
- [ ] `git.worktreeDiff` und `worktrees.worktreeCommit` nehmen Pfade und Hashes, die der Kern für diese Umgebung kennt, nicht nur solche, die er einem Fenster nannte; alles andere antwortet mit einem geschlossenen Grund. Die Meldung `git.looked` bleibt beim Fenster.
  - Prüfung: critical · Test ohne Fenster: Ein bekannter Worktree liest, ein fremder Pfad wird abgewiesen · manual
- [ ] `git.fileReview` liefert die angenommenen Dateien; die Leseposition der Ansicht (`position`) bleibt beim Fenster (E122).
  - Prüfung: standard · Test: Antwort der Operation ohne `position` · manual
- [ ] Enthält die Umgebung das Profil von Minimap oder liegt sie darin, liest nur `owner` über den Hauptordner persönliche Whiteboards (E267). Jedem anderen Aufrufer, gleich mit welcher Stufe, fehlen sie in den Dateien von `git.worktreeDetails` und `worktrees.worktreeCommit`; `git.worktreeText`, `git.reviewDiff`, `git.markdownHead` und `git.worktreeDiff` antworten auf einen Pfad dorthin mit einem geschlossenen Grund. Die Prüfung ist die Funktion aus dateien/96; wer zuerst drankommt, baut sie.
  - Prüfung: critical · Test je Operation und je Art von Aufrufer, die es beim Bau gibt, mit einer Umgebung, die das Profil enthält, und mit dem Ordner `whiteboards/` des Profils als Umgebung · manual

## Comments

- 2026-12-25 (zweite Prüfung der Einordnung von #79): Letztes Kriterium neu; es folgt derselben Regel wie das letzte in 08.
