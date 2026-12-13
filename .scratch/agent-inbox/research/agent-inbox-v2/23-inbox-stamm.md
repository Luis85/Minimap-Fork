# 23 · Eine Inbox über mehrere Worktrees

[Ticket 23](../../issues/23-v2-gemeinsamen-inbox-stamm-ermitteln.md) · [Q165 und Q192](../../specs/agent-inbox-v2.md) · [Versuch](23-inbox-stamm.mjs)

## Entscheidung

Die lokale Bestätigung verbindet eine beständige Inbox-ID mit dem echten Hauptordner und den ausdrücklich freigegebenen Ausführungsordnern. Alle Fenster und stdio-Clients verwenden dieselbe Zuordnung. Nachrichten liegen standardmäßig in .minimap/chats unter dem Hauptordner. Die Schreibreservierung und das Journal gehören zur Inbox-ID. Der Ausführungsordner bleibt separat und erhält durch die gemeinsame Ablage keine zusätzlichen Rechte. Ein isolierter Betrieb braucht eine eigene ausdrückliche Zuordnung.

Vor der Benutzung eines verknüpften Worktrees prüft der Dienst den kanonischen Hauptordner und die erlaubte Zuordnung. Ein aus .git abgeleiteter Pfad ist ein Vorschlag. Nur im bestätigten Hauptordner darf der Adapter die Liste der Worktrees abfragen. Die Liste muss mit diesem Hauptordner beginnen und den konkreten Kontext als gültigen Eintrag enthalten. Die .git-Datei des Kontexts muss ins Verwaltungsverzeichnis des Stamms zeigen. Dessen commondir muss zum selben Git-Ordner auflösen, gitdir auf die ursprüngliche .git-Datei zurückweisen. Ein gemeinsamer Commit oder Branch genügt nicht.

Bei unlesbarem Stamm, fehlendem Git oder unlesbarer Liste liefert der Dienst unavailable. Bei widersprüchlicher oder nicht freigegebener Zuordnung liefert er conflict. Keine Ordner anlegen, keine neuen Ansprüche vergeben, keinen anderen Stamm still übernehmen. Die Diagnose muss den betroffenen Stamm und die Möglichkeit zur erneuten Zuordnung zeigen. Nach einem Umzug repariert bei Bedarf der Nutzer die Git-Verknüpfungen. Erst nach Bestätigung und erfolgreicher erneuter Prüfung wird der Pfad unter derselben Inbox-ID ersetzt. Die alten Eigentums- und Ausführungsdaten bleiben beim Wiederanlauf maßgeblich.

## Reproduktion und Befunde

Im Repository mit installierten Abhängigkeiten ausführen.

~~~sh
node --test .scratch/agent-inbox/research/agent-inbox-v2/23-inbox-stamm.mjs
~~~

12.12.2026 · Windows x64, NTFS, Git 2.48.1.windows.1, Node 24.20.0. Ein Integrationstest bestanden. Er legt unter artifacts ein temporäres Projekt mit eigenem leerem Git-Konfigurations- und Vorlagenumfeld an. Nur darin führt die Testeinrichtung init, commit, rev-parse, worktree add und repair aus. Der zu prüfende Leseweg verwendet allein worktree list --porcelain im bestätigten Hauptordner. Der Prüfstand räumt die temporären Dateien am Ende auf.

| Fall | Beobachtung |
| --- | --- |
| Hauptordner und zwei verknüpfte Worktrees mit Leerzeichen, beide im Zustand detached | Dreimal Inbox A und derselbe Stamm. Die drei Ausführungsorte bleiben getrennt. |
| Unabhängiges Repository mit nachweislich gleichem HEAD | Eigene Zuordnung B. Mit Zuordnung A folgt conflict. |
| Ausfall der Git-Abfrage | unavailable, kein Ausweichstamm |
| Verweis des ersten Worktrees in den zweiten kopiert | conflict durch falschen Rückverweis |
| Stamm verschoben | Bisherige Zuordnung nicht verfügbar, neuer Hauptordner ungeprüft gesperrt. Mit vorläufigem neuen Pfad bleiben beide alten Verknüpfungen gesperrt. |
| Git-Verknüpfungen repariert | Alte Zuordnung bleibt gesperrt. Erst mit bestätigtem neuen Pfad finden alle drei Kontexte Inbox A und den bisherigen Inhalt wieder. |

Ein Prüfbeleg am ursprünglichen Stamm blieb nach dem Umzug lesbar. Weder am alten Pfad noch in den verknüpften Worktrees oder dem fremden Repository entstand eine zweite Inbox. Beim ersten Lauf verweigerte Windows das Überschreiben der versteckten .git-Datei der Testkopie. Der Gegenversuch legt sie nun vorübergehend unter einem anderen Namen ab und stellt sie anschließend wieder her.

## Einbau und Grenzen

Der Versuch verwendet [gitdirTarget](../../../../src/shared/git/git-location.ts) und [parseWorktreeList](../../../../src/shared/git/worktree-output.ts). Für den Bau die bestehenden Ports aus [listOf](../../../../src/main/git/worktree-list.ts) verwenden. Der dortige Rückfall auf einen unaufgelösten Pfad ist für die Freigabe ungeeignet. Der Leseweg bleibt innerhalb von [ADR 0016](../../../../docs/adr/0016-git-nur-fuer-worktrees.md).

Die Diagnose ist als Rückgabewert geprüft. Oberfläche, dauerhafte Zuordnung und Schutz vor einem zeitgleichen Austausch der Pfade sind Aufgabe der Integration. Die Probe deckt normale lokale Git-Ablagen ab. Für Submodule, ausgelagerte Git-Verzeichnisse, Bare-Repositories, mehrdeutige Pfade und fremde Dateisysteme keine unbestätigte Zuordnung ableiten. macOS ist hier nicht gemessen.

- [Git worktree](https://git-scm.com/docs/git-worktree) beschreibt die Reihenfolge der Liste, ihre maschinenlesbare Form und die Reparatur nach Verschieben des Hauptordners.
- [Git repository layout](https://git-scm.com/docs/gitrepository-layout) erläutert die Verwaltungsverzeichnisse und die Auflösung relativer commondir-Angaben.
- [Node 24, fs.realpathSync.native](https://nodejs.org/docs/latest-v24.x/api/fs.html#fsrealpathsyncnativepath-options) beschreibt die plattformabhängige Pfadauflösung.
