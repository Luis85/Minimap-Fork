---
stage: verify
---

# 10: Git-Läufe hängen an Umgebung und Laufkennung, nicht an Seite und `requestId`

**What to build:** Ein Lauf von `gitActions.run` und ein Vorschlag für eine Commit-Nachricht werden je Umgebung unter einer eigenen Kennung geführt und lassen sich ohne Fenster starten, lesen und abbrechen; heute hängen sie an `pageId` und `requestId` eines Fensters und enden mit ihm.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 97, 107, 116, 139

**Anforderungen:** A2, A4, A25, A26

Erhebung: [Git, Worktrees und Pull Requests](../../architecture/research/einordnung/a-git.md), „Tiefe Bindung an ein Fenster“ (1) und „`gitActions.run` und was nach außen wirkt“. Git startet seine sichtbaren Läufe weiter selbst (E139). Die Operationen dazu stehen in 09, 15 und 16.

## Abnahmekriterien

- [x] Der Dienst führt jeden Lauf je Umgebung unter einer Kennung, die der Kern vergibt. Start, Abbruch und Ausgabe nehmen Umgebung und Kennung, keine Seite. „Höchstens eine Aktion je Ordner“ (`busy`) gilt über alle Aufrufer.
  - Prüfung: standard · Unit-Test des Dienstes; Test: zwei Aufrufer, der zweite bekommt `busy` · manual
  - Beleg: test · `tests/unit/main/git/git-runs.test.ts` grün: eigene Kennung je Lauf, der zweite Aufrufer bekommt `busy`, auch zwischen Fenster und Aufrufer ohne Fenster; eine Kennung aus einem anderen Ordner trifft nichts · f5237a0b
- [x] Die Ausgabe eines sichtbaren Laufs (`fetch`, `pull`, `push`, `push-upstream`, `publish-tag`, `force-push`, `delete-remote-branch`) ist je Lauf ohne Fenster lesbar, von Beginn an und fortlaufend. Das Fenster bekommt `gitActions.output` wie heute.
  - Prüfung: standard · Test: Ausgabe eines Laufs ohne Fenster lesen · manual
  - Beleg: test · `tests/unit/main/git/git-runs.test.ts` („Ausgabe ohne Fenster“) und `tests/unit/main/ipc/plugins/git/routes/git-actions.test.ts` grün · f5237a0b
- [x] Jede Rückfrage, die ein Lauf heute an das Fenster stellt (`gitActions.question`), wird ein geschlossener Grund: Ohne Bestätigung endet der Lauf mit `confirm` und der Frage als Daten und ändert nichts; mit `confirmed: true` führt er aus. Die Route des Fensters fragt wie heute und ruft danach mit Bestätigung.
  - Prüfung: critical · Test je Stelle, die heute `confirm` ruft (`panel-push.ts`, `panel-delete.ts`, `panel-stash.ts`, `panel-commit.ts`, `operation-plan.ts`) · manual
  - Beleg: test · `tests/unit/main/app/git-confirmations.test.ts` grün, mit echtem Git: an jeder Stelle bleiben ohne Bestätigung Refs, Index, Arbeitsordner, Stashes, Konfiguration und Gegenstelle gleich, mit `confirmed: true` führt der Lauf aus. Ausnahmen beim Überschreiben und nach einem schon gemachten Commit: Kommentar vom 28.12. · f5237a0b
- [ ] Fragt Git in einem Lauf nach einer Eingabe (`gitActions.prompt`, etwa Anmeldedaten) und führt kein Fenster den Lauf, endet er mit einem geschlossenen Grund, statt zu warten. Der Prozess und alles, was er startete, ist danach beendet, unter Windows, macOS und Linux.
  - Prüfung: critical · Test mit einem Git, das nach einer Eingabe fragt: Der Lauf endet, kein Prozess bleibt; dazu ein `*.platform.test.ts` · manual
  - Beleg: test · `tests/unit/main/git/git-input.real-git.pty.test.ts` grün unter Linux, echtes Terminal und echtes Git: Der Lauf endet mit `input-needed`, kein Prozess bleibt. macOS und Windows: Kommentar vom 28.12. · f5237a0b
- [x] Ein Lauf, den ein Fenster startete, endet weiter mit diesem Fenster. Ein Lauf eines anderen Aufrufers endet mit seinem Ergebnis, einem Abbruch oder dem Ende der Umgebung; danach bleibt kein Prozess.
  - Prüfung: critical · Test beider Fälle · manual
  - Beleg: test · `tests/unit/main/git/git-runs.test.ts` („Wer einen Lauf beendet“) und `tests/unit/main/ipc/plugins/git.test.ts` („schließt die Umgebung“) grün · f5237a0b
- [x] Der Vorschlag für eine Commit-Nachricht (`gitActions.suggestCommit`, `gitActions.cancelSuggest`) läuft ebenso je Umgebung und Kennung.
  - Prüfung: standard · Test ohne Fenster mit einem Lauf zum Modell aus `tests/fakes/` · manual
  - Beleg: test · `tests/unit/main/git/commit-suggest.test.ts` und `tests/unit/main/ipc/plugins/git.test.ts` grün, ohne Fenster über dem Lauf zum Modell aus `tests/fakes/cli-calls.ts` · f5237a0b
- [x] Im Fenster ändert sich nichts: Das Terminal eines sichtbaren Laufs, Eingabe (`gitActions.input`), Größe (`gitActions.resize`) und Rückfrage arbeiten wie bisher.
  - Prüfung: standard · Bestehende Tests der Git-Leiste laufen; die betroffenen E2E-Journeys · manual
  - Beleg: test · alle bisherigen Tests der Git-Aktionen laufen über den neuen Weg grün (`tests/unit/main/git`, `tests/unit/main/app/git-*`, `tests/unit/main/ipc/plugins/git`); E2E `--files=13,08` unter Linux: 19 von 19 · f5237a0b

## Comments

- 2026-12-28, gebaut bis `f5237a0b`. Der Dienst gehört der Erweiterung `git` (`provides`), einmal für alle Aufrufer. Was am Fenster hängt, steht allein in `src/main/git/window-git-runs.ts`. Operationen im Katalog gibt es noch keine, die bauen 09, 15 und 16.
  - **`confirm`:** Der Lauf endet mit der Frage als Daten. `confirmed: true` gilt für jede Rückfrage außer einer: Weist die Gegenstelle einen Push ab, nennt erst die Frage die Spitze, die beim Überschreiben verschwände. Sie überschreibt darum nur, wer genau diese Frage beantwortet. Dieser abgewiesene Push geht vorher hinaus wie bisher; an der Gegenstelle ändert er nichts.
  - **Committen und veröffentlichen:** Die Frage nach einem Commit, den ein Hook änderte, kommt jetzt vor dem neuen Commit statt danach, sonst hätte der Lauf ohne Bestätigung schon etwas geändert. Sagt der Mensch im Fenster „Nein“, entsteht der Commit wie bisher trotzdem. Kommt die Frage zum Überschreiben erst nach dem Commit, nennt das Ende ihn (`made`), und der nächste Aufruf veröffentlicht nur noch.
  - **Während das Fenster fragt,** ist der Ordner nicht mehr reserviert, weil der Lauf schon endete. Vor der Ausführung prüft er alles neu; hat sich etwas geändert, antwortet er `refused`. Die Zustimmung zu einer Session im Ordner fragt das Fenster deshalb nicht zweimal, solange Stand und Schreiber gleich sind.
  - **Ohne Fenster** ist ein Ordner, in dem eine Session arbeitet, `busy`. Hilfsprogramme mit eigenem Dialog (`core.askPass`, ssh, Git Credential Manager) startet Git dann nicht. Eine unbekannte angefangene Zeile gilt erst nach zehn Sekunden Ruhe als Abfrage, beim Committen nie (Nacharbeit unten).
  - **Grenze:** Wartet ein Programm, ohne etwas auszugeben, erkennt das niemand; dann hilft nur der Abbruch.
- 2026-12-28, zum vierten Kriterium, darum noch offen: Der Test mit echtem Terminal heißt `*.pty.test.ts` statt `*.platform.test.ts`, denn nur diese Suite startet echte Terminals; die Plattform-Jobs fahren sie auch unter macOS. Unter Windows braucht ein echtes Terminal Electron und überspringt ihn. Dort belegen nur die Konformitätsfälle, dass der ganze Prozessbaum endet, nicht der Weg mit Git. **Frage:** Genügt das für Windows? Empfehlung: ja, sobald die Plattform-Jobs auf diesem Stand grün sind.
- Nicht geprüft: Windows, macOS, laufende App. Keine E2E-Journey führt einen sichtbaren Lauf (`fetch`, `pull`, `push`) aus.
- 2026-12-28, Nacharbeit nach dem Gegenlesen:
  - **Langsamer Hook ohne Fenster:** Gab ein `pre-commit` „Tests laufen ...“ ohne Zeilenende aus und rechnete länger als zehn Sekunden, brach der Lauf ab, `.git/index.lock` blieb liegen, und jede weitere Aktion war `busy`. Beim Committen und Ändern eines Commits zählt ohne Fenster jetzt nur noch eine bekannte Abfrage (Passwort, Passphrase, PIN und so weiter). Endet ein Lauf an einer Abfrage, bekannt oder vermutet, und steht HEAD noch, wird der Index frei. Beleg: `git-input.real-git.pty.test.ts` („Commit ohne Fenster“), echtes Terminal und echte Hooks, vorher rot mit `index-recovery`. Wartet ein Hook auf eine Eingabe, die Minimap nicht kennt, hilft nur der Abbruch.
  - **Offen für 16:** Beim Pushen gilt die Vermutung nach zehn Sekunden weiter. Ein ebenso langsamer `pre-push` endet dort mit `uncertain`; am Index und an der Gegenstelle ändert das nichts.
  - **Rückfrage vor „Commit & Push“:** Der Dialog sagt jetzt dazu: „Der Commit entsteht in jedem Fall.“ Ein Aufrufer ohne Fenster bekommt den Satz nicht, denn für ihn entsteht ohne Bestätigung nichts.
  - **Windows, viertes Kriterium:** Der Fall ist gebaut und steht in `tests/pty/windows-cases.ts`: Git, wie die App es findet, in ConPTY, gegen eine Gegenstelle, die 401 antwortet; geprüft werden das Ende `input-needed` und dass kein Prozess mit ihrer Adresse bleibt (`tests/pty/git-input.ts`). Hier belegt ist nur, dass dasselbe Szenario unter Linux besteht und das Programm für Windows baut. Das Kriterium bleibt offen, bis der Plattform-Job unter Windows grün ist.
