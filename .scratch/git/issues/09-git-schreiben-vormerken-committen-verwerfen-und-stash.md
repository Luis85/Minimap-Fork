# 09: Git schreiben: vormerken, committen, verwerfen und Stash

**What to build:** Ein Aufrufer mit `control` merkt im Hauptordner Änderungen vor und nimmt sie zurück, committet, ändert den letzten Commit, verwirft Änderungen, löst die Konflikte einer Datei, arbeitet mit Stashes und lässt sich eine Commit-Nachricht vorschlagen, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 14, 10

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 146, 97, 107

**Anforderungen:** A2, A4, A11

Einträge (3): `gitActions.run`, `gitActions.suggestCommit`, `gitActions.cancelSuggest`. Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G3. Präfix der Operationen: `git.*` (E146). Abweichung von der Erhebung: G3 ist in drei Gruppen geteilt, weil `gitActions.run` 26 Arten trägt und nach E116 je Art eine Operation wird; Branches und Verlauf stehen in 15, die Gegenstelle in 16. Der Lauf zum Modell von `suggestCommit` geht mit Schritt 6 durch die Harness-Laufzeit (A6); hier bleibt sein heutiger Weg.

## Abnahmekriterien

- [ ] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
- [ ] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
- [ ] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
- [ ] Jede Operation verlangt `control` im Ordner der Wirkung; ein Fehler antwortet mit einem geschlossenen Grund, und nichts bleibt halb geschrieben.
  - Prüfung: critical · Test je Art von Aufrufer; Test mit einem Abbruch mitten im Schreiben · manual
- [ ] Von `gitActions.run` wird je Art eine Operation (E116), hier: `stage`, `unstage`, `partial-index`, `commit`, `amend`, `discard`, `resolve-file`, `stash-push`, `stash-apply`, `stash-pop` und `stash-drop`. Alle nutzen den Lauf aus 10; läuft schon eine Aktion im Ordner, antworten sie mit `busy`.
  - Prüfung: standard · Test je Art über Fenster und CLI · manual
- [ ] Jede Art, die heute rückfragt (`panel-commit.ts`, `panel-stash.ts`), führt nur mit `confirmed: true` aus und antwortet sonst mit `confirm`. Ein `commit` mit `publish` wirkt nach außen und verlangt die Bestätigung immer (E116).
  - Prüfung: critical · Test je Art: Ohne Bestätigung bleiben Arbeitsordner, Index und Gegenstelle unverändert · manual
- [ ] `gitActions.suggestCommit` startet einen Lauf zum Modell ohne Session und schreibt nichts ins Repository; `gitActions.cancelSuggest` wird der Abbruch dieses Aufrufs.
  - Prüfung: standard · Test mit einem Lauf zum Modell aus `tests/fakes/`: Der Abbruch beendet den Prozess · manual

## Comments
