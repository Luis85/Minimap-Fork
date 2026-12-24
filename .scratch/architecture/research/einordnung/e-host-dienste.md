# Einordnung E: Host-Dienste und die 122 Einträge der Erlaubnisliste

Stand: 24. Dezember 2026, Worktree `feature-zielarchitektur-umbau-tickets` auf `ffe060f96`. Zweite Fassung: Die erste hat die unabhängige Prüfung nicht bestanden ([Bericht](k-pruefung-host-dienste.md), 21 Befunde). Diese Fassung arbeitet E161 bis E166, E182, E183 und die Befunde ein; der Abschnitt [Befunde der ersten Prüfung](#befunde-der-ersten-prüfung) nennt je Befund die Stelle. Vorarbeit für erweiterungen/56 und die Tickets des Schritts 10 im Plan `.scratch/architecture/specs/zielarchitektur.md` (A10). Kürzel: „Kern“ ist alles unter `src/main` außerhalb der eigenen Ordner einer Erweiterung, „Nutzer-Plugin“ eine Erweiterung über die API v1.

## Zusammenfassung

### Zahlen je Ziel

Die Liste `ALLOWED` in `tests/lint/core-glieder-erlaubt.ts` hat 122 Einträge in 11 Kern-Erweiterungen (`git-control-center`, `github-control-center` und `diagrams` stehen mit leerer Liste darin). Jeder Eintrag steht in der Tabelle unter Abschnitt 1 genau einmal; ein Skript hat die Spalte „Ziel“ ausgezählt.

| Ziel | Einträge | erste Fassung | Was das heißt |
| --- | --- | --- | --- |
| Host-Dienst | 57 | 62 | Technik ohne fachlichen Zustand; die Erweiterung nennt den Dienst in `services` (E137, E162) |
| Operation eines Bereichs im Katalog | 48 | 41 | Der Zustand gehört einem anderen Bereich oder dem Kern; die Erweiterung nennt die Operation in `calls` und ruft sie durch das Tor (E161, E162, E183). Einer der 48 wird ein Ereignis des Katalogs statt eines Aufrufs (pull-requests `autopilot`). |
| Eigene Operation, das Glied entfällt | 7 | 7 | Eigener MCP-Server, Pipe oder Schalter der Erweiterung; mit dem einen Server `minimap` (ADR `0047`) werden daraus Operationen der Erweiterung |
| Eigener Port der Erweiterung | 7 | 7 | Nur diese Erweiterung braucht den Adapter; er hängt künftig am Kontext der Erweiterung, nicht an `core` (Abschnitt 3, „Eigene Ports“) |
| Fähigkeit (bestehender Katalog) | 1 | 3 | Der Kern fragt die Erweiterung, nicht umgekehrt |
| Entfällt sofort | 2 | 2 | Toter Pfad in `git` (E140, erweiterungen/63) |
| **Summe** | **122** | **122** | |

Sieben Einträge haben das Ziel gewechselt:

- **Fünf Dokumente (E165):** git `reviewProfile`, extension-development `extensionProfile`, inbox `autopilotDecisions` und `autopilotQuestions`, pull-requests `prProfile` wandern von „Host-Dienst `profile`“ zu „Operation“. Der Kern liest sie mit, also bleiben sie Ports des Kerns.
- **Zwei Meldungen (Befund 16):** extension-development `userExtensions` und `extensionHost` wandern von „Fähigkeit“ zu „Operation“. Der Entwicklungsordner ist eine Einstellung, die Rechte trägt (E88); der Lader des Kerns beobachtet sie selbst, die Erweiterung meldet nichts mehr.

Die 57 unter „Host-Dienst“ teilen sich so:

- 13 brauchen keinen Dienst: 12 sind reiner Anfragekontext, 1 ist der Grund des Endes (E137).
- 8 landen in Diensten nur für den Kern: `appFiles` 4, `attention` 2, `pty` 1, `guests` 1.
- 36 landen in geteilten Diensten: `files` 10, `log` 5, `platform` 5, `system` 5, `windows` 5, `profile` 4, `settings` 2. Geteilt heißt: derselbe Dienst, aber für Nutzer-Plugins nur in der Breite der API v1 (E163; Spalten unten).

Je Erweiterung:

| Erweiterung | Einträge | Host-Dienst | Operation | eigene Operation | eigener Port | Fähigkeit | entfällt |
| --- | --- | --- | --- | --- | --- | --- | --- |
| harness-details | 3 | 2 | 1 | | | | |
| git | 16 | 5 | 9 | | | | 2 |
| system-monitor | 6 | 3 | 1 | | 2 | | |
| canvas | 5 | 5 | | | | | |
| worktrees | 6 | 2 | 4 | | | | |
| extension-development | 11 | 6 | 3 | 2 | | | |
| design-studio | 17 | 10 | 3 | 2 | 1 | 1 | |
| studio-assistants | 4 | 3 | 1 | | | | |
| inbox | 30 | 10 | 15 | 3 | 2 | | |
| interactions | 13 | 9 | 4 | | | | |
| pull-requests | 11 | 2 | 7 | | 2 | | |
| **Summe** | **122** | **57** | **48** | **7** | **7** | **1** | **2** |

Dazu kommt Fläche, die die Liste nicht sieht (Abschnitt 8): neun Ports der Interaktionen, die Hintertür `bindGit(internals)`, `openMonitor`, das Bündel `assistants` mit zehn Teilen unter einem Eintrag und direkte Importe von Kern-Modulen. A10 ist erst erfüllt, wenn auch sie über Dienste, Ports oder Operationen gehen (E140).

### Der Satz Host-Dienste (E137, E163)

Elf Dienste. Dazu kommt, was jede Erweiterung ohne Nennung bekommt: Anfragekontext, Grund des Endes und bei Nutzer-Plugins die Fläche der API v1. Die Spalte „Einträge“ zählt, wie viele der 57 der Dienst ablöst. Die Gurte stehen in `src/shared/extension-api/guards.ts`; die Signaturen in Abschnitt 3.

| Dienst | Ein Satz | Einträge | Methoden für Nutzer-Plugins (E163: Fläche der API v1, mit Gurt) | Methoden nur für den Kern |
| --- | --- | --- | --- | --- |
| Anfragekontext (kein Dienst) | Jeder Handler bekommt Aufrufer, Umgebung, Bereich, Seite und eine Nachprüfung. | 12 ganz, 5 zum Teil | `environment.active()` (die aktive Umgebung) | `caller`, `environment`, `scope`, `page`, `current()`, `call`, `ports` |
| `windows` | Fenster und ihre Umgebungen nennen, ein Fenster nach vorn holen. | 5 (Rest von `registry`) | keine über `environment.active()` hinaus | `environmentPages()`, `pages()`, `focused()`, `shown(page)`, `environmentOf(page)`, `focus(page)` |
| `files` | Dateien einer Wurzel lesen, schreiben, beobachten. | 10 | `read`, `update`, `follow`, `poll`: nur Text, nur die offene Umgebung, `expect` Pflicht (`updateRefusal`: `expect-required`), gesperrte Pfade (`blockedWrite`: `blocked`) | `readBytes`, `list`, `kind`, `stat`, `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder`, `childNames`, `checkReference`, `hash`, `watch`, `imageUrl`, die Wurzeln `worktree` und `chosen`. Die Sperre aus `blockedWrite` gilt auch hier, auch für Anlegen und Löschen (E163). |
| `appFiles` | Pfade in App-Daten und App-Ordner nennen. | 4 | keine | `file`, `bundled`, `info` |
| `profile` | Eigene Dokumente der Erweiterung im Profil. | 4 | `data.loadData`, `data.saveData`: ein Dokument, höchstens 1 MB (`too-large`) | `document(name, schema, per)` mit beliebig vielen Dokumenten, je App oder je Ordner |
| `settings` | Eigene Einstellungen lesen, setzen, beobachten. | 2 | `settings.get`, `settings.set`: nur eigene Schlüssel aus dem Manifest. `watch` käme mit `services` dazu (Empfehlung, offene Frage 1) | dieselben drei, eigene Schlüssel aus den Daten |
| `log` | Ins Protokoll schreiben. | 5 | `logger.error`, `warn`, `info`, `debug`: nur Text | `error(operation, error)` mit Fehlerobjekt |
| `platform` | Die Kennung der Plattform. | 5 | keine in der API v1. `id` käme mit `services` dazu (Empfehlung, offene Frage 1) | `id` |
| `system` | Dialoge des Systems, einen Pfad im System öffnen. | 5 | keine (Meldedialoge und gewählte Ordner sind nach E163 vorerst nur für den Kern) | `message`, `chooseFolder`, `chooseFile`, `chooseSaveFile`, `openPath` |
| `pty` | Ein Programm im PTY starten. | 1 | keine | `spawn` |
| `guests` | Gast-Ansichten des Studios anmelden und steuern. | 1 | keine | `register`, `isChat`, acht Methoden des Prüftabs |
| `attention` | Systemhinweis, Tray, Wartendes an Titel und Dock. | 2 und ein Teil von `registry` | keine (`status.set(wort)` bleibt, wie es ist) | `notice`, `tray`, `show` |
| Grund des Endes (kein Dienst) | Der Bereich der Erweiterung sagt, ob er wegen Abschalten oder Beenden endet. | 1 | `deactivate()` ohne Grund | `reason: 'quit' \| 'switched-off'` |
| `workflows.intercept` | In Lauf oder Aufgabe eines Workflows eingreifen; gibt es schon. | 0 | `workflows.intercept` mit `intercepts` im Manifest und Freigabe je Lauf (ADR `0040`) | dasselbe mit `intercepts` in den Daten |

Für Nutzer-Plugins bringt `services` damit vorerst höchstens zwei Dinge über die API v1 hinaus: `settings.watch` und `platform.id`, beide nur, wenn der Nutzer Frage 1 bejaht. Nennt ein Manifest `appFiles`, `pty`, `guests`, `attention`, `windows` oder `system`, lädt es nicht.

### Was entschieden ist

Die elf Fragen der ersten Fassung sind entschieden. Diese Fassung rollt sie nicht neu auf.

| Frage der ersten Fassung | Entscheidung |
| --- | --- |
| 1 Ordner und Bereich im Aufruf statt im Dienst | E137: ja |
| 2 Wie bekommt ein Nutzer-Plugin einen Dienst | E138, E162, E164, E183: `services` und `calls` im Manifest, die Vertrauensfrage zeigt beide, auch für Erweiterungen aus den Nutzerdaten |
| 3 Welche Dienste nie für Nutzer-Plugins | E137, E163 |
| 4 Welche Wurzeln hat `files` | E138, E163: Umgebung, Worktrees, Antwort eines Dialogs; Nutzer-Plugins nur die Umgebung |
| 5 Profilspeicher oder getypte Ports | E137, E165: Dienst `profile`, außer für die fünf Dokumente, die der Kern mitliest |
| 6 Git und PTY | E139: Dienst `pty`, nur Kern |
| 7 Beiträge zwischen Inbox und Interaktionen | E139: Operationen und ein Ereignis |
| 8 Slots mit einem Zweck | E139, E147 |
| 9 Erzeugte Listen | E140: ja |
| 10 Fläche außerhalb der Liste | E140: zählt zu A10 |
| 11 Tote Einträge von Git | E140: erstes kleines Ticket (erweiterungen/63) |

Als wer eine Kern-Erweiterung das Tor ruft, regelt E161; erweiterungen/38 ist ersetzt (E166).

### Tickets

Die Schnitte der ersten Fassung (V1, 57a bis 57i, 58a bis 58f, 59a, 59b) sind Tickets geworden: erweiterungen/57 bis 59 und 62 bis 93 im Plan unter „Tickets des Umbaus“. Welches Ticket welche Operation braucht, steht in Abschnitt 9. Vier Lücken (L1 bis L4) schließen drei neue Tickets: sessions/92, sessions/93 und always-on-agents/35 (Abschnitt 9, „Lücken“).

## Regel der Einordnung

Eine Frage entscheidet: **Wem gehört der Zustand hinter dem Glied?**

- Er gehört einem anderen fachlichen Bereich (Sessions, Terminal, Git, Board, Workflows, Autopilot, Anbieter, Prompts, Arbeitsstände, App, eine andere Erweiterung), oder der Kern liest ihn mit (E165): **Operation** dieses Bereichs, lesend oder schreibend.
- Er gehört niemandem Fachlichem; es ist eine Einrichtung von Prozess, System oder Host (Dateien, Fenster, Dialoge, Protokoll, PTY, Profil als Ablage für Dokumente, die nur die Erweiterung liest): **Host-Dienst**.
- Der Kern oder eine andere Erweiterung fragt etwas von dieser Erweiterung: **Fähigkeit** im Katalog `src/shared/capabilities/`.
- Nur diese Erweiterung braucht den Adapter, und er hält keinen Zustand des Kerns: **eigener Port**.
- Das Glied trägt einen eigenen MCP-Server, eine Pipe oder deren Schalter: **eigene Operation**; das Glied entfällt mit ADR `0047`.

Die Liste hat 66 verschiedene Glieder.

## 1 und 2 · Die 122 Einträge mit Nutzung und Ziel

**Was die Spalte „Zugriffe in `index.ts`“ zählt:** die Zahl der Zugriffe auf das Glied in `src/main/ipc/plugins/<id>/index.ts`, gezählt mit der Funktion der Lint-Regel (`coreMembers` aus `tests/lint/core-glieder.test.ts`, ohne Entdoppeln). Ein ganz weitergereichtes `core` zählt als ein Zugriff auf jedes Glied der Schnittstelle. Die Zahl sagt deshalb, wie oft der Haupt-Teil das Glied anfasst oder weiterreicht, nicht wie oft Code dahinter es aufruft; bei `interactions` wird `core` zwölfmal ganz weitergereicht, deshalb steht dort überall 12; und `watcher` im Studio hat 3 Zugriffe in `index.ts`, aber 8 Aufrufe von `watch` in den Dateien dahinter. Was hinter dem Weiterreichen geschieht, steht in der Spalte „Genutzte Methoden“; sie stammt aus dem Lesen der Aufrufstellen in den Dateien der Erweiterung.

**Lesart der Zielspalte:** „Host-Dienst“, „Operation“ (mit Bereich; die Kennung und das Ticket stehen in Abschnitt 9), „eigene Operation“ (Glied entfällt), „eigener Port“, „Fähigkeit“, „entfällt“. „Anfragekontext“ in der letzten Spalte heißt: kein Dienst, der Handler bekommt es mit jedem Aufruf (Abschnitt 3).

### harness-details (3)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.settings` | 3 | `get('harnessRules')`, `get('alwaysSaveLogs')`, `set('harnessRules', …)` | Liest die Aufbewahrungsregeln und den Schalter „immer speichern“ und schreibt geänderte Regeln zurück. | Host-Dienst | `settings` (eigene Schlüssel, in den Daten der Erweiterung erklärt) |
| `core.registry` | 4 | `environmentOf(sender)?.path`, auch als Nachprüfung nach einem `await` (`current`, `index.ts:44`) | Bindet jede Lesung an den Ordner des anfragenden Fensters und verwirft ein Ergebnis, wenn das Fenster inzwischen einen anderen Ordner zeigt. | Host-Dienst | Anfragekontext (`environment`, `current()`) |
| `core.nativeSessions` | 5 | `relations`, `find(…).evidence`, `runningCount`, `logBusy`, `retainRunLogs`, `saveLinks` | Liest gespeicherte Züge und Belege des Projekts, meldet die Aufbewahrungsregel an und räumt gespeicherte Diffs auf. | Operation | Sessions · lesend `sessions.read`, `sessions.list`; schreibend eine Lücke (Abschnitt 9) |

### git (16)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.registry` | 1 | `environmentOf` (auch als Nachprüfung: `routes/git-actions.ts:135`, `routes/git.ts:172`), `pages()` (`routes/git-bar-routes.ts:21`), `environmentPages()` (`routes/git-actions.ts:69`) | Bindet jede Anfrage an den Ordner des Fensters, prüft ihn nach jedem Warten erneut und meldet Git-Installation und Checkout an alle Fenster. | Host-Dienst | Anfragekontext (`environment`, `current()`, `page`) und `windows` (`pages`, `environmentPages`) |
| `core.system` | 1 | `shell.openPath(path)`, `dialog.message(page, …)` (`routes/git-writer.ts:70`) | Öffnet eine Datei eines Worktrees im System und fragt vor einem Git-Schreiben nach, wenn Sessions im Ordner arbeiten. | Host-Dienst | `system` (`openPath`, `message` mit der Seite aus dem Anfragekontext; ohne Seite gilt die Frage als abgelehnt) |
| `core.scopes` | 1 | `scopeOf(sender)` → `own`, `alive` | Lässt Wächter, Rückfragen und laufende Aktionen mit dem Fenster enden. | Host-Dienst | Anfragekontext |
| `core.platform` | 2 | `id`; `gitTerminal()` (`routes/git-actions.ts:75`), `gitSupport.check(refresh)` (`:106`), `gitSupport.onChange(listener)` (`routes/git-bar-routes.ts:22`) | Liefert Pfadregeln, den Stand der Git-Installation und das `git`-Programm samt Shell-Umgebung für sichtbare Läufe. | Host-Dienst | `platform` (`id`); die drei anderen Methoden werden der eigene Port `ports.gitHost` (Abschnitt 3, „Eigene Ports“; erweiterungen/66) |
| `core.nativeSessions` | 1 | `claimWriter(path, path, { kind: 'git', confirmGitWrite })` (`routes/git-writer.ts:60`) | Belegt die Arbeitskopie für die Dauer einer schreibenden Git-Aktion, damit keine native Session gleichzeitig schreibt. | Operation | Sessions · schreibend (Schreibreservierung, A24); Lücke: sessions/71 reserviert je Session, nicht je Arbeitskopie (Abschnitt 9) |
| `core.pty` | 1 | `spawn(request)` → `write`, `resize`, `kill`, `onData`, `onExit` | Startet `git` (fetch, pull, push, commit) sichtbar im PTY, damit Credential-Helper im Terminal fragen können. | Host-Dienst | `pty` (nur Kern, E139) |
| `core.list` | 2 | `environmentSessions(path, { fresh: true })` | Zeigt der Git-Leiste, welche Sessions im Hauptordner arbeiten. | Operation | Sessions · lesend `sessions.list` |
| `core.reviewProfile` | 1 | `files.read(root, scope)`, `files.save(root, change)` | Liest und speichert die Prüfstände der Dateien eines Diffs. | Operation | Git · `git.fileReview`, `git.saveFileReview`; der Port bleibt beim Kern (E165), der Handler liest ihn dort |
| `core.terminals` | 1 | kein Aufruf auf dem lebenden Pfad (nur toter Rückfall in `routes/git.ts:80-92`) | Wird nur durchgereicht; was Terminals über einen Worktree sagen, kommt über `worktreeHolds`. | entfällt | Eintrag und Rückfall streichen |
| `core.sessions` | 1 | kein Aufruf auf dem lebenden Pfad (`stop` nur im toten Rückfall) | Wird nur durchgereicht; das Beenden freier Sessions läuft über `worktreeHolds.activity.end`. | entfällt | Eintrag und Rückfall streichen |
| `core.worktreeHolds` | 1 | `prepareAgain.run(…)` (`routes/git.ts:178`), `held` als Argument von `discardIncomplete` (`:160`) | Bereitet einen Worktree nachträglich vor und prüft vor dem Verwerfen, was ihn hält. | Operation | Git (Worktrees) · die Prüfung liegt hinter `git.prepareWorktree` und dem Verwerfen; ein Eigentümer mit dem Eintrag von `worktrees` (Abschnitt 9) |
| `core.setupAllowed` | 1 | `setupAllowed(root, folder, providerId?)` | Entscheidet, ob „Vorbereiten“ Befehle aus dem Repo ausführen darf. | Operation | Git · die Prüfung liegt hinter `git.prepareWorktree`; Git liest die Richtlinie nicht mehr selbst (Lücke L8, Abschnitt 9) |
| `core.previews` | 1 | `begin(sender, slot)`, `showPreview(folder, slot, file, sender)` (`routes/git.ts:151,155`) | Zeigt eine Datei eines Worktrees nur lesend in der Vorschau des Fensters. | Operation | Dateien · `preview.show`; die Operation nimmt die Seite aus dem Aufrufer und antwortet ohne Fenster `no-window` (E121) |
| `core.unattendedAccount` | 1 | `of(folder)`, `stopIn(folder, account)` | Bestimmt das Standardkonto des Ordners für den Commit-Vorschlag und ob es dort gesperrt ist. | Operation | Anbieter (Konten) · lesend `providers.preferences` |
| `core.claudeCalls` | 1 | `forAccount`, `pipes`, `start('claude.commit-suggestion', …)` | Startet `claude -p` für den Commit-Vorschlag im Hauptordner, ohne PTY. | Operation | Sessions (Harness) · Lauf mit einem Turn (agent-harness/14) |
| `core.prompts` | 1 | `filled('commit.suggest')` | Holt den Prompttext des Commit-Vorschlags mit den Abweichungen des Nutzers. | Operation | Prompts · lesend `prompts.texts`; die Bausteine füllt `viewTexts` aus `src/shared/prompts/text-of.ts` |

### system-monitor (6)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.ports.processMetrics` | 1 | `appProcesses()`, `systemMemory()` | Misst CPU und Speicher der Electron-Prozesse und den Arbeitsspeicher des Rechners. | eigener Port | eigener Port (Adapter braucht Electron) |
| `core.ports.systemProcesses` | 1 | `list()` | Liefert die Prozessliste des Systems für die Schätzzeile „Claude Code“. | eigener Port | eigener Port |
| `core.terminals` | 1 | `processTrees()`, `terminalToShow(id)` | Liest die Prozessbäume der Terminals und findet Fenster und Feld für „Zeigen“. | Operation | Sessions · lesend `sessions.processes` (Lücke L3, Abschnitt 9) |
| `core.registry` | 1 | `environmentOf(owner)` für die Seite, der ein Terminal gehört (`src/main/system-monitor/measure.ts:27`); `pageShown(pageId)`, `environmentOf(page)` je Takt (`monitor.ts:98-102`); `focusPage(pageId)` | Gruppiert Terminals nach dem Ordner ihres Fensters, misst nur für sichtbare Fenster und holt ein Fenster nach vorn. | Host-Dienst | `windows` (`environmentOf(page)` für eine fremde Seite, `shown`, `focus`) und Anfragekontext (`page`) |
| `core.scopes` | 1 | `scopeOf(page)` | Beendet das Abo eines Fensters mit dessen Verbindung. | Host-Dienst | Anfragekontext |
| `core.log` | 1 | `error(text, error)` | Protokolliert eine gescheiterte Messung. | Host-Dienst | `log` |

### canvas (5)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.files` | 2 | `readText`, `kind`, `stat`, `readBytes`, `update` mit `expect`, `hash.sha1OfBytes` | Liest und speichert die Canvas-Datei und liest die Vorschau ihrer Dateiknoten samt Stand. | Host-Dienst | `files` |
| `core.images` | 1 | `forPage(page)` → `issue({ root, entry })`, `revoke(url)` | Stellt Bildadressen für Bild-Dateiknoten aus und widerruft sie. | Host-Dienst | `files` (Methode `imageUrl`; heute eigenes Glied `images`) |
| `core.registry` | 1 | `environmentOf(sender).path` | Bindet Zeigen und Speichern an den Ordner des Fensters. | Host-Dienst | Anfragekontext |
| `core.scopes` | 2 | `scopeOf(sender)` | Beendet die Wächter eines Fensters mit dessen Verbindung. | Host-Dienst | Anfragekontext |
| `core.log` | 2 | `error(text, error)` | Protokolliert Fehler beim Nachsehen nach Canvas und Dateiknoten. | Host-Dienst | `log` |

### worktrees (6)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.worktrees` | 2 | `rootsOf`, `commitContent`, `cleanUpPreview`, `cleanUp`, `removeWorktree`, `deleteKeptBranch`, `removeEntriesPreview`, `removeEntries`, `hasViews`, `viewsOf`, `onViewsChanged` | Räumt Worktrees auf, entfernt sie und leitet aus der Liste der Wächter `worktrees.added` und `worktrees.removed` ab. | Operation | Git (Worktrees) · lesend `git.watchWorktrees`, schreibend `worktrees.cleanUp`, `worktrees.removeWorktree`, `worktrees.removeEntries`, `worktrees.deleteKeptBranch` |
| `core.registry` | 1 | `environmentOf(sender).path` | Bindet jede Anfrage an den Ordner des Fensters. | Host-Dienst | Anfragekontext |
| `core.system` | 1 | `shell.openPath(path)` | Öffnet den Hauptordner oder einen bekannten Worktree im Dateimanager. | Host-Dienst | `system` |
| `core.worktreeHolds` | 1 | `held` als Argument von `cleanUp` und `removeWorktree` | Verhindert Aufräumen und Entfernen, solange Sessions, Shells, ein Start oder eine Vorbereitung den Worktree halten. | Operation | Git (Worktrees) · die Prüfung liegt hinter `worktrees.cleanUp` und `worktrees.removeWorktree`; ein Eigentümer mit dem Eintrag von `git` (Abschnitt 9) |
| `core.git` | 1 | `checkout.idOfWorktree(environment, folder)` | Liest die Kennung eines Worktrees für die Ereignisse. | Operation | Git · lesend |
| `core.gitFiles` | 1 | `kind(environmentPath)` | Prüft, ob der Ordner der Umgebung noch da ist, bevor eine leere Liste als Entfernen gilt. | Operation | Git · lesend |

### extension-development (11)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.extensionProfile` | 2 | `development()`, `saveDevelopment`, `grants()`, `grant(key, grant)` (4 von 10) | Speichert den Entwicklungsordner und die Grants der Werkzeuge „extensions“. | Operation | Einstellungen · `settings.get`, `settings.set` auf den Entwicklungsordner (trägt Rechte, E88; der Port bleibt beim Kern, E165). Die Grants fallen mit den Werkzeugen im Server `minimap` (erweiterungen/82). |
| `core.appFiles` | 2 | `file('extensions')`, über den Port `file('extension-tools')`, `info().packaged`, `bundled(…template)` | Nennt `userData/extensions`, den Ordner der Werkzeug-Dateien und die Vorlage im App-Ordner. | Host-Dienst | `appFiles` |
| `core.files` | 1 | `readText(chosen, 'extension.json', { maxBytes })` | Prüft, ob im gewählten Ordner, der kein offener Ordner sein muss, eine `extension.json` liegt. | Host-Dienst | `files` mit der Wurzel `chosen` aus `system.chooseFolder`; sie lebt mit dem Bereich des Fensters und wird nie gespeichert |
| `core.platform` | 1 | `id` → Pfadregeln | Vergleicht Ordner nach den Pfadregeln der Plattform. | Host-Dienst | `platform` |
| `core.registry` | 1 | `!!environmentOf(sender)` | Sagt, ob das Fenster einen Ordner zeigt. | Host-Dienst | Anfragekontext |
| `core.system` | 1 | `dialog.chooseFolder(sender)` | Lässt den Nutzer den Entwicklungsordner im Ordnerdialog wählen. | Host-Dienst | `system` |
| `core.userExtensions` | 1 | `exemptionChanged()` (`index.ts:102`) | Lässt die Ausnahme von der Vertrauensfrage nach einer Wahl sofort gelten. | Operation | Einstellungen · `settings.set` auf den Entwicklungsordner; der Lader des Kerns beobachtet die Einstellung und ruft `exemptionChanged` selbst |
| `core.extensionHost` | 1 | `refresh()` (`index.ts:103`) | Lässt den Erweiterungs-Host nach der Wahl neu abgleichen. | Operation | Einstellungen · derselbe Wechsel; der Kern ruft `refresh` selbst |
| `core.ports.extensionTools` | 1 | `listen`, `server`, `writeConfig` (Pipe und `--mcp-config`) | Öffnet die Pipe und schreibt die Konfigurationsdateien der Werkzeuge „extensions“. | eigene Operation | Erweiterungen · eigene Operationen im Katalog (erweiterungen/54, 55); bis dahin eigener Port |
| `core.extensionToolAnswers` | 1 | `answer(grant, op, since)`, `folderOf`, `keyOf` | Beantwortet Fragen der Werkzeuge nach den Regeln des Kerns und benennt Ordner und Schlüssel eines Grants. | eigene Operation | Erweiterungen · eigene Operationen im Katalog; die Regeln der Antworten werden ihre Handler |
| `core.quitting` | 1 | `quitting()` | Lässt beim Beenden die Grant-Dateien stehen; nur Abschalten schreibt `switched-off`. | Host-Dienst | Bereich der Erweiterung (`scope`): Grund des Endes (`quit` oder `switched-off`) |

### design-studio (17)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.studioInventory` | 3 | `studioInventory(root)` | Zeigt dem Fenster die Laufzeiten und Wächter seiner Umgebung. | Operation | App (Laufzeit-Inventar) · lesend; Lücke: kein Eintrag des Fenstervertrags außer der eigenen Route `studio.inventory` (Abschnitt 9) |
| `core.ports.captureStore` | 4 | Fabrik `captureStore(file)`; das Objekt geht an `guests.register` | Gibt den Gästen des Kerns die Ablage der Aufnahmen in den App-Daten. | eigener Port | eigener Port (aus `appFiles` gebaut) |
| `core.ports.studioTool` | 4 | `listen`, `server`, `writeConfig` (Pipe und `--mcp-config`) | Pipe und Konfigurationsdateien für das Werkzeug `report_result` einer aus dem Studio gestarteten Session. | eigene Operation | Studio · eigene Operation im Katalog (design-studio/31); bis dahin eigener Port |
| `core.studioProfile` | 4 | `assignments.of/assign`, `journal.of/put/patch`, `activeRule`, `selectRule`, `sessions()`, `remember` | Hält Zuordnung Prototyp zu Session, Journal der Aufträge, gewählte Regel und gemerkte Werkzeug-Sessions im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.appFiles` | 4 | `file('studio-captures', …)`, `file('studio-tool')`, `info().packaged` (über die Ports) | Nennt die Ordner der App-Daten für Aufnahmen und Werkzeug-Konfigurationen. | Host-Dienst | `appFiles` |
| `core.files` | 4 | `readText`, `readTextAt` (`studio-design-systems.ts:135,214`), `update`, `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder`, `list`, `kind`, `hash.sha256OfText` | Liest und schreibt Prototypen, Notizen, Aufträge, Designsysteme und Produktmodell unter `.minimap/studio/`, auch in Worktrees von Sessions und in einer Datei aus dem Dateidialog. | Host-Dienst | `files` mit den Wurzeln `environment`, `worktree` und `chosen` (die Datei aus `system.chooseFile`) |
| `core.watcher` | 3 | `watch(root, rule, on, source?)` → `close()` an 8 Stellen | Beobachtet je Fenster die Ordner des Studios und meldet nach einer Änderung den Stand neu. | Host-Dienst | `files` (Methode `watch`) |
| `core.registry` | 4 | `environmentOf`, `environmentPages()`, `focusedPage()` | Nennt den Ordner des Fensters je Anfrage und für den Dev-Browser die Fenster einer Umgebung und das mit Fokus. | Host-Dienst | Anfragekontext und `windows` (Fensterliste) |
| `core.log` | 3 | `error(operation, error)` | Schreibt Fehler beim Lesen, Schreiben, Beobachten und Zustellen ins Protokoll. | Host-Dienst | `log` |
| `core.list` | 6 | `environmentSessions`, `listedNow`, `listedAfresh`, `lastTurnInterrupted` | Liest die Sessions der Umgebung für Zuordnung, Worktree-Wurzel und die Frage, ob eine Session frei ist. | Operation | Sessions · lesend `sessions.list`, `sessions.get` |
| `core.terminals` | 3 | `terminalForInput(id)` → `screen()`, `write(data)`; `isChanging`, `beginPrompt`, `endPrompt` (`studio-handoffs.ts:116-119`, `src/main/studio/handoff-queue.ts:171-178`) | Tippt den Verweis auf einen Auftrag in die Eingabe einer laufenden Terminal-Session, mit Tippsperre. | Operation | Terminal · schreibend, nur für Aufträge, die `owner` eingereiht hat (E92, E127, E161; Abschnitt 10) |
| `core.platform` | 4 | `id` → Pfadregeln | Vergleicht Ordner und bildet relative Pfade nach den Regeln der Plattform. | Host-Dienst | `platform` |
| `core.cli` | 3 | `listAgents()` → `sessionId`, `pid` | Liest die PID einer Session, damit das Gateway den MCP-Prozess seiner Session zuordnet. | eigene Operation | Studio · entfällt mit dem Werkzeug im Server `minimap` (das Tor kennt den Aufrufer am Token) |
| `core.scopes` | 5 | `scopeOf(connection)` → `own`, Schlüssel für Zustand je Fenster | Lässt Wächter, Prüftab-Freigaben und gemerkte Dateiwahl mit dem Fenster enden. | Host-Dienst | Anfragekontext |
| `core.system` | 4 | `dialog.chooseFile(sender, { name: 'DESIGN.md', extensions: ['md'] })` | Öffnet die Dateiwahl des Systems beim Importieren eines Designsystems. | Host-Dienst | `system` |
| `core.guests` | 4 | `register(…)`, `isChat(id)`, `studio.checkTab/closeTab/runCheck/onHostEvent/navigate/discardCapture/linkCapture/removeNoteCaptures` | Meldet Quellen und Ablage des Studios bei den Gästen an und steuert den Prüftab. | Host-Dienst | `guests` (nur Kern) |
| `core.localTools` | 4 | `offerStudio(tool.inProcess)` | Bietet das Werkzeug `report_result` im Prozess der Ollama-Schleife an, solange das Studio läuft. | Fähigkeit | `session-tools` (bestehend): um das Werkzeug im Prozess ergänzen |

### studio-assistants (4)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.assistants` | 1 | Bündel aus zehn Teilen: `provider.turns.startTurn`, `lease`, `promptText`, `providers.resolve`, `policy.allows`, `accounts.of`, dazu `registry`, `files`, `dialog`, `scopeOf` | Führt die Züge der Interviews, Clickdummy und Recherche einer Idee und die Modellvorschläge über den Anbieter, mit Rückfrage und Terminal-Leasing. | Operation | Sessions und Anbieter · schreibend (Züge), Prompts · lesend; `registry`, `files`, `dialog`, `scopeOf` aus dem Bündel werden Host-Dienste |
| `core.research` | 3 | `interviews()`, `research()`, `drafts()`, `evidence()` je mit `.value` und `.save()` | Liest und speichert Interviews, Recherche-Pool, Persona-Entwürfe und Belege im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.files` | 1 | `list`, `readText`, `makeFolder`, `createExclusive`, `update` | Liest und schreibt Personas unter `.minimap/studio/personas/` mit Versionsprüfung. | Host-Dienst | `files` |
| `core.registry` | 2 | `environmentOf(sender)?.path` | Prüft, dass die Anfrage zur Umgebung des Fensters gehört. | Host-Dienst | Anfragekontext |

### inbox (30)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.ports.systemNotice` | 6 | Funktion `({ title, body })` | Zeigt einen stillen Systemhinweis mit der Zahl neuer Inbox-Aktionen. | Host-Dienst | `attention` (nur Kern) |
| `core.ports.inboxHost` | 5 | `journal(kind)`, `elect`, `inspectJournal`, `canonical`, `bind`, `issueTurn` | Bindet den Inbox-Stamm, wählt den einen Schreiber je Stamm und öffnet die geschützten Journale. | eigener Port | eigener Port (auch vom Prozess `inbox-stdio` genutzt) |
| `core.ports.inboxJournal` | 6 | Fabrik, `inspect()`, Journal `lines/append/close/backup` | Liest vor dem Start die Sessions aus den Journalen und dient ohne Host als Zustelljournal. | eigener Port | eigener Port |
| `core.policy` | 3 | `turns(…)`, `accountStop`, `automation` | Legt die Regeln des Ordners um die Turns und prüft vor dem Fortsetzen Konto und Automatik. | Operation | Anbieter (Richtlinie) · lesend; die Regeln um einen Turn greifen im Tor |
| `core.inboxProfile` | 6 | alle 18 Methoden (`access`, `role`, `setup`, `templates`, `background`, `view`, `deferrals`, `draft`, je mit Speichern) | Speichert Freigaben, Rollen, Einrichtung, Ansicht, Zurückgestelltes und Entwürfe der Inbox im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.reviewProfile` | 5 | `documents.notes`, `documents.journals`, `links`, `saveLink` | Verknüpft Prüfnotizen der Tickets mit ihren Inbox-Chats. | Operation | Board (Prüfung) · lesend `workflow.reviewNotes`; die Verknüpfung Notiz zu Chat ist eine Lücke (Abschnitt 9) |
| `core.appFiles` | 5 | `file()`, `file('templates')`, `info().packaged`, `bundled(…minimap-inbox)` | Liefert den Nutzerdatenordner für Journale und lokale Vorlagen und den Pfad des Programms `minimap-inbox`. | Host-Dienst | `appFiles` |
| `core.files` | 4 | `readText`, `readBytes`, `list`, `kind`, `childNames`, `checkReference`, `makeFolder`, `createExclusive`, `update`, `remove`, `hash.sha256OfText`, `folderAt` (`autopilot.ts:75`) | Liest und schreibt Chats, Profile und Einrichtung unter `.minimap/` und prüft, ob der Arbeitsordner einer Session noch da ist. | Host-Dienst | `files` mit den Wurzeln `environment` und `worktree`. Die Session-Vorlagen in den App-Daten liest die Inbox nicht selbst (Abschnitt 3, `Root`). |
| `core.gitFiles` | 3 | `kind(path)`, `readText(path)` | Liest `.git`-Dateien für den Stamm der Inbox und prüft, ob das Inbox-Programm installiert ist. | Operation | Git · lesend |
| `core.git` | 3 | `checkout.settled`, `inbox.listWorktrees`, `inbox.trackedInbox` | Liest den festen HEAD, die Worktrees und die verfolgten Inbox-Dateien. | Operation | Git · lesend |
| `core.watcher` | 3 | `watch(root, inboxWatchRule, cb)` | Beobachtet `.minimap/chats` je Stamm für Lesemodell und Warten über MCP. | Host-Dienst | `files` (Methode `watch`) |
| `core.log` | 6 | `error(operation, error)` | Meldet Fehler der Inbox mit Fehlerobjekt ins Protokoll. | Host-Dienst | `log` |
| `core.agentProvider` | 3 | `turns.startTurn`, `authStatus()`, `sessions.backgroundTurns` (`stop`, `resume`), `sessions.listAgents`, `sessions.accountOf` | Startet die Turns der Zustellung und hält oder weckt Hintergrund-Sessions für Rückfragen. | Operation | Sessions (Harness) · schreibend |
| `core.providers` | 3 | `agent(id)` | Findet je Profil-Anbieter oder Konto den passenden Anbieter. | Operation | Anbieter · lesend |
| `core.unattendedAccount` | 3 | `of(root)`, `hold(account, root)` | Nennt das Standardkonto des Ordners und ob es gerade gesperrt ist. | Operation | Anbieter (Konten) · lesend |
| `core.platform` | 6 | `id` | Vergleicht Ordnerpfade nach System und wählt `minimap-inbox.exe` unter Windows. | Host-Dienst | `platform` |
| `core.terminals` | 3 | `isAttached`, `withBackgroundLease` (`parts.ts:93`), `stopSession`, `closeTerminal`, `isTyping` (`take-over.ts:22-26`) | Leiht eine Session für Hintergrundarbeit und trennt ihr Terminal, ohne dass zwei Prozesse schreiben. | Operation | Sessions · schreibend; Lücke: keine Operation zum Leihen und Übernehmen (Abschnitt 9) |
| `core.sessionTools` | 4 | `all('session-tools')` → `wake({ sessionId })` | Frischt die Werkzeugsätze einer gestoppten Session vor dem Wecken auf. | Operation | Sessions · schreibend: Das Auffrischen gehört in die Operation zum Fortsetzen; das Glied entfällt |
| `core.list` | 5 | `listedAfresh`, `cwdInEnvironment`, `inRemovedWorktree`, `whereabouts`, `continuationOf`, `sessionIdOfAttachId`, `sessionHistory`, `pushNow`, `forgetLocation`, `schedulePush` | Prüft, ob eine Session belegt, bekannt oder gestoppt ist, und liest ihren Verlauf. | Operation | Sessions · lesend, drei Aufrufe schreibend (Liste auffrischen) |
| `core.registry` | 8 | `focusedPage()`, `environmentOf`, `environmentPages()`, `showPluginAttention(root, ids)` | Bindet jede Anfrage an den Ordner ihres Fensters und meldet Wartendes an Titel und Dock. | Host-Dienst | Anfragekontext, `windows` (Fensterliste) und `attention` |
| `core.scopes` | 4 | `scopeOf(sender)` | Hängt die Abos einer Seite an den Bereich ihrer Verbindung. | Host-Dienst | Anfragekontext |
| `core.tray` | 5 | `available()`, `refresh()` | Fragt, ob es einen Tray gibt, und lässt ihn neu zeichnen. | Host-Dienst | `attention` (nur Kern; der Abschnitt selbst bleibt der Beitrag `tray`) |
| `core.ports.inboxHttpServer` | 5 | Fabrik `(parts) => server`, `dispose()` | Baut den Server `/mcp/inbox` für den MCP-Endpunkt der App. | eigene Operation | Inbox · eigene Operationen im Katalog (agent-inbox/63) |
| `core.mcpEndpoint` | 4 | `mount('inbox', server)` | Hängt den Server `/mcp/inbox` am Endpunkt ein und wieder aus. | eigene Operation | Inbox · entfällt mit den Operationen im Server `minimap` |
| `core.settings` | 4 | `get('mcpServerInbox')`, `onSet(listener)` | Folgt dem Schalter `mcpServerInbox`, einem Schlüssel des Kerns. | eigene Operation | Inbox · entfällt mit dem eigenen Server. Den Schalter liest danach der Server `minimap` im Kern, nicht die Erweiterung. |
| `core.contributions` | 5 | `workflowDecisions().verdict(…)`, `interactionSessions.wake(id)` | Holt Entscheidungen der Interaktionsseiten und frischt deren Token vor dem Wecken auf. | Operation | Interaktionen · lesend (Entscheidung); das Wecken gehört in die Operation zum Fortsetzen (Frage 7) |
| `core.autopilot` | 5 | `stateOf(root).runs` | Liest die Läufe des Autopiloten, um wartende und beendete Läufe zu erkennen. | Operation | Autopilot · lesend `autopilot.state` |
| `core.autopilotDecisions` | 4 | `list`, `update`, `register` | Führt Buch über Läufe, die auf eine benannte Entscheidung warten. | Operation | Autopilot · lesend und schreibend; der Port bleibt beim Kern (E165, gelesen in `src/main/autopilot/deciding-sessions.ts`); Lücke: keine Operation (Abschnitt 9) |
| `core.autopilotQuestions` | 5 | `list`, `register`, `find`, `update` | Führt Buch über die Rückfragen der Autopilot-Läufe. | Operation | Autopilot · lesend und schreibend; der Port bleibt beim Kern (E165); Lücke wie oben; erweiterungen/40 prüft den Port vorher |
| `core.prompts` | 3 | `filled(id)` für `inbox.*` und `turn.decision` (`parts.ts:173`) | Liefert die Prompttexte der Turns in der Sprache der App. | Operation | Prompts · lesend `prompts.texts`, gefüllt wie bei `git` |

### interactions (13)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.platform` | 12 | `id` → Pfadregeln | Vergleicht Ordner von Umgebung, Worktree und Lauf nach den Pfadregeln des Systems. | Host-Dienst | `platform` |
| `core.interactionProfile` | 12 | `questions(…)`, `settings`, `templates`, `components`, `sessions`, `pins`, `links` je mit `read` und `update` | Hält Fragen, Wahl je Umgebung, Vorlagen, Komponenten, Pins, Verknüpfungen und Session-Dateien im Profil. | Host-Dienst | `profile` für die sechs Dokumente; `questions(…)` liefert den `InteractionStore`, der ein Port bleibt (Abschnitt 3, `profile`) |
| `core.studioProfile` | 12 | `assignments.of(environment)[prototypeId]` | Findet die Session, der ein Studio-Prototyp zugeordnet ist. | Operation | Studio · lesend |
| `core.appFiles` | 12 | über die Ports: `file('interaction-packages')`, `file('interactions-tool')`, `info().packaged` | Nennt den Adaptern die Ordner der Pakete und des Werkzeugs in den App-Daten. | Host-Dienst | `appFiles` |
| `core.log` | 12 | `error(operation, error)` | Schreibt Fehler von Pipe, Paketen, Gästen und Session-Dateien ins Protokoll. | Host-Dienst | `log` |
| `core.registry` | 12 | `environmentOf(sender)?.path`, `environmentPages()` | Ordnet jede Anfrage dem Ordner ihres Fensters zu und nennt die offenen Umgebungen für einen Lauf. | Host-Dienst | Anfragekontext und `windows` (Fensterliste) |
| `core.opener` | 12 | `recentEnvironments()` in `placesOf` (`parts.ts:121-127`), gerufen beim Start eines Laufs (`parts.ts:224`) | Nimmt die zuletzt geöffneten Umgebungen als Kandidaten für die Umgebung eines Laufs. | Operation | App · lesend `environments.recent`, mit dem Aufrufer des Starts (E161; Abschnitt 10) |
| `core.worktrees` | 12 | `rootsOf(environmentPath)` | Zählt die Worktrees einer Umgebung mit zu ihr, bei Läufen und bei jeder Fensteranfrage. | Operation | Git (Worktrees) · lesend `git.watchWorktrees` |
| `core.scopes` | 12 | `scopeOf(window)` → `own` | Schließt die Gäste eines Fensters, wenn dessen Verbindung endet. | Host-Dienst | Anfragekontext |
| `core.settings` | 12 | `get('interactionsDefault')`, `get('interactionsSkill')`, `onSet` | Liest Vorgabe und Skill-Schalter und reagiert sofort, wenn die Vorgabe wechselt. | Host-Dienst | `settings` (eigene Schlüssel, mit `watch`) |
| `core.files` | 12 | `list`, `readText`, `update`, `makeFolder`, `createExclusive`, `remove` | Liest und schreibt Spezifikation, Teamvorlagen unter `.minimap/templates/` und die Kopie ins Studio. | Host-Dienst | `files` |
| `core.contributions` | 12 | `handoverInbox()` → `recipients`, `deliver`; `decisionWaits(wait)` | Übergibt eine Frage über die Inbox an einen Agenten und meldet jedes Warten einer Session weiter. | Operation | Inbox · lesend (Empfänger), schreibend (Zustellung); das Warten wird ein Ereignis der Interaktionen (Frage 7) |
| `core.system` | 12 | `dialog.chooseSaveFile(page, { suggestedName, extension })` | Fragt im Speicherdialog nach der Zieldatei eines Exports. | Host-Dienst | `system` |

### pull-requests (11)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.git` | 3 | `workflow.listWorktrees/tip/currentBranch`, `nativeFolders.list`, `nativeFolders.claimWriter`, `worktrees.create` | Ordnet Branches ihren Arbeitskopien zu, legt den Worktree eines neuen PR an und belegt Arbeitskopien vor Push, Merge und Ticket-Kopie. | Operation | Git · lesend und schreibend (Worktree anlegen); die Schreibreservierung gehört zu Sessions |
| `core.files` | 3 | `list`, `readText`, `kind`, `makeFolder`, `writeText`, `createExclusive`, `hash.sha256OfText` | Liest und schreibt die PR-Datensätze unter `.minimap/pull-requests/` und kopiert freigegebene Tickets in die Arbeitskopie des PR. | Host-Dienst | `files` (Wurzeln `environment` und `worktree`) |
| `core.prProfile` | 3 | `records.read()`, `records.change(fn)` | Hält Rangfolge, Favoriten, Befunde, Freigaben und die Bindung der persönlichen Arbeitskopie je Projekt. | Operation | Git (Pull Requests) · `pullRequests.list`, `pullRequests.inspect`, `pullRequests.change`, `pullRequests.personal`; der Port bleibt beim Kern (E165, gelesen in `src/main/app/autopilot-parts.ts:60-66`), der Handler liest ihn dort |
| `core.workflows` | 3 | `runs.read()` über `createWorkflowRuns(…).list()` | Liest die Workflow-Läufe, um den Stand der Prüfkriterien der Tickets eines PR zu bewerten. | Operation | Workflows · lesend `workflowRuns.list` |
| `core.workContexts` | 3 | `projectId`, `as(user).read/create`, `assign`, `assignments`, `links` | Bindet einen PR an seinen Arbeitsstand und dessen Arbeitskopie und legt den Stand der persönlichen Arbeitskopie an. | Operation | Arbeitsstände · `workContexts.read`, `create`, `assign`, `assignments`, `links` |
| `core.ports.pullRequestGit` | 4 | `workflows?`, `run`, `inspect`, `interact?`, `sync` | Führt Abgleich, Vergleich, Push, Veröffentlichen und Merge über Git und GitHub aus. | eigener Port | eigener Port (`gh` und Git) |
| `core.ports.prPersonalGit` | 3 | `once`, `username`, `checkout`, `advance` | Richtet die persönliche Arbeitskopie `workspaces/<user>` ein und zieht sie auf `main` nach. | eigener Port | eigener Port |
| `core.board` | 3 | `read(root, config.root)` | Liest das Board, um nur Tickets freizugeben, die das Paket nennt und die dort stehen. | Operation | Board · lesend `workflow.show` |
| `core.boardConfig` | 3 | `read(environmentPath, defaults)` | Liefert den Basisordner des Boards, wenn das Repo keine eigene Konfiguration hat. | Operation | Board · lesend `workflow.config` |
| `core.autopilot` | 4 | `touch(path)` | Weckt den Autopiloten, wenn sich ein PR geändert hat. | Operation | Autopilot · kein Aufruf, sondern ein Ereignis des Katalogs: `pull-requests.changed`, das der Autopilot abonniert (Abschnitt 9) |
| `core.registry` | 5 | `environmentOf(sender)` → `.path`, `.sandbox` | Bindet jede Anfrage an den Ordner des Fensters und lehnt die persönliche Arbeitskopie in einer Sandbox ab. | Host-Dienst | Anfragekontext |

## 3 · Der kleinste Satz Host-Dienste

Die Signaturen sind aus den Aufrufen abgeleitet, die die Erweiterungen heute machen; was kein Aufrufer nutzt, fehlt. `Refused<…>` und `{ value } | { reason }` folgen dem Muster des Projekts (Ergebnis statt Ausnahme). Die Typen der Ports stehen heute in `src/main/ports/` (`environment-files.ts:227`, `file-watcher.ts:103`, `host-dialog.ts:27`, `host-shell.ts:5`, `pty.ts:168`, `window-registry.ts:40`, `connection.ts:46`, `logger.ts`, `host-platform.ts:43`), `src/main/host/app-files.ts:41`, `src/main/page/connection-scope.ts` und `src/main/settings/settings.ts:87`.

### Anfragekontext (kein Dienst, jeder Handler bekommt ihn)

```ts
interface RequestContext {
  /** Wer ruft: Art, Kennung, Stufe, Umgebung. Der Handler ruft das Tor mit genau diesem Aufrufer (E161). */
  caller: Caller
  /** Der Ordner des Aufrufers; `null`, wenn er keinen hat (Startseite). */
  environment: { path: AbsolutePath; name: string; sandbox: boolean } | null
  /** Die Seite des Aufrufers; `null`, wenn er kein Fenster ist (Agent, Gerät, Takt). */
  page: PageRef | null
  /** Endet mit der Verbindung des Aufrufers. */
  scope: { own<D extends Disposable>(part: D): D; readonly alive: boolean }
  /**
   * Nach jedem `await` zu prüfen: Der Bereich lebt, und der Aufrufer hat noch die Umgebung aus `environment`
   * (ein Fenster zeigt sie noch, ein Token gilt noch für sie). Bei einer Seite auch: nicht geschlossen, nicht im
   * Laden, nicht abgestürzt.
   */
  current(): boolean
  /** Eine Operation des Katalogs mit dem Aufrufer dieser Anfrage; nur was `calls` nennt (E162, E183). */
  call<O extends OperationId>(operation: O, input: InputOf<O>): Promise<ResultOf<O>>
  /** Die eigenen Ports der Erweiterung, wie ihre Daten sie unter `ports` nennen. */
  ports: OwnPorts
}

/** Verweis auf eine Seite: die Kennung der Verbindung, kein Objekt von Electron. Nur der Host stellt ihn aus. */
interface PageRef {
  readonly id: ConnectionId
}
```

Arbeit ohne Aufrufer (Takt, Start, Beobachter) hat keinen Anfragekontext. Sie bekommt vom Host einen Bereich, der mit der Erweiterung endet, und ruft das Tor als `plugin` mit der Kennung der Erweiterung (E161). Den Typ `Caller` und beide Wege ans Tor baut agenten-zugriff/48. Aufrufer und Umgebung löst der Auflöser aus agenten-zugriff/54 auf; eine Umgebung ist im Kern offen, wenn ein Fenster sie zeigt, `minimap serve --folder` sie nennt oder ein gültiges Token für sie vorliegt (agenten-zugriff/47).

Abgleich mit dem Tor aus Pull Request #351 (`origin/feature/ein-server-minimap`, am 24. Dezember 2026 am Code gelesen):

- Das Tor nimmt je Aufruf `{ caller, input, signal }` (`src/main/agent-api/gate.ts`, `OperationRequest`). `context.call` gibt dem Tor deshalb das Abbruchsignal der Anfrage mit: Endet der Bereich des Aufrufers, endet auch ein wartender Handler der gerufenen Operation.
- Der Typ `Caller` hat dort zwei Arten, `minimap-agent` und `external`, beide mit genau einer Umgebung (`src/shared/agent-api/caller.ts`); das Tor wählt den Handler nach `caller.environment`. `owner`, `plugin` und ein Aufrufer ohne Umgebung (Startseite, Arbeit ohne Aufrufer) kommen erst mit agenten-zugriff/48 und dem Auflöser aus agenten-zugriff/54. Bis dahin kann kein Handler einer Kern-Erweiterung über `context.call` rufen; erweiterungen/57 hängt deshalb an beiden.
- Ein Token mit Lauf gilt am Tor nur aus seinem Arbeitsordner (`src/main/agent-api/token-hold.ts`). Ruft ein Handler mit dem Aufrufer seiner Anfrage weiter (E161), ist offen, ob das Tor diese Bindung beim Weiterruf erneut prüft oder nur beim ersten Aufruf; das klärt die zweite Prüfung.

Was der Kontext an den Aufrufstellen ersetzt (alle am Code geprüft):

| Aufrufstelle | Heute | Mit dem Anfragekontext |
| --- | --- | --- |
| `src/main/ipc/plugins/harness-details/index.ts:39-45` | `current: () => core.registry.environmentOf(sender)?.path === root` nach dem Lesen der Züge | `context.current()` |
| `src/main/ipc/plugins/git/routes/git-actions.ts:135` | `current: () => scope.alive && registry.environmentOf(sender)?.path === environment.path` | `context.current()` |
| `src/main/ipc/plugins/git/routes/git.ts:149-156` (`showWorktreeFile`) | `previews.begin(sender, slot)`, nach dem Warten `if (!current()) return { kind: 'stale' }`, dann `previews.showPreview(…, sender)` | `context.current()`, dann `context.call('preview.show', …)`; die Operation nimmt die Seite aus dem Aufrufer und antwortet ohne Fenster `no-window` |
| `src/main/ipc/plugins/git/routes/git.ts:167-176` (`prepareWorktree`) | `permitted = (folder) => !sender.isClosed() && registry.environmentOf(sender)?.path === environment.path && folder === path && …` | `context.current() && folder === path && …` |
| `src/main/ipc/plugins/git/routes/git-writer.ts:55-70` | `current = () => caller.current?.() !== false && !page.isClosed() && !page.isLoading() && !page.isCrashed()`; `dialog.message(page, …)` | `context.current()` deckt die drei Zustände der Seite; `system.message(context.page, …)`. Ist `context.page` `null`, gilt die Frage als abgelehnt, und die Aktion antwortet mit dem Grund, den sie heute bei „Abbrechen“ gibt. |
| `src/main/system-monitor/measure.ts:27` | `registry.environmentOf(owner)` für die Seite, der ein Terminal gehört | kein Anfragekontext: `windows.environmentOf(page)`; den `PageRef` je Terminal liefert die lesende Operation der Sessions (Lücke L3) |
| `src/main/system-monitor/monitor.ts:98-102` | je Takt `registry.pageShown(page.pageId)` und `registry.environmentOf(page)` | Takt ohne Aufrufer: `windows.shown(page)`, `windows.environmentOf(page)` |

Der Kontext ersetzt `registry.environmentOf(sender)` (alle 11 Erweiterungen; gelesen werden `.path`, in der Inbox und im Studio auch `.name`, in pull-requests `.sandbox`) und `scopes.scopeOf(sender)` (git, system-monitor, canvas, design-studio, inbox, interactions; studio-assistants über das Bündel). Zustand je Fenster hängt heute an `WindowPart.of(scope)`; dafür reicht `scope` als Schlüssel.

### `windows`

```ts
interface WindowsService {
  /** Die Fenster, die einen Ordner zeigen. */
  environmentPages(): { page: PageRef; environment: AbsolutePath }[]
  /** Alle Fenster, auch die Startseite (nur git: Stand der Git-Installation melden). */
  pages(): PageRef[]
  focused(): PageRef | null
  shown(page: PageRef): boolean
  /** Die Umgebung einer fremden Seite; `null`, wenn sie keine zeigt oder geschlossen ist. */
  environmentOf(page: PageRef): { path: AbsolutePath; name: string } | null
  focus(page: PageRef): void
}
```

Nutzer: git (`pages`, `environmentPages`), system-monitor (`shown`, `environmentOf`, `focus`), design-studio (`environmentPages`, `focused`), inbox (`environmentPages`, `focused`), interactions (`environmentPages`). Git und das Studio brauchen die Listen nur, um an Fenster zu melden (`publish`, `broadcaster` aus `src/main/page/publish`, direkt importiert); als Ereignis der Erweiterung fiele `pages` ganz weg (erweiterungen/88, 91).

Für Nutzer-Plugins bleibt `environment.active()` der API v1; „alle offenen Umgebungen“ sind nach E163 nur für den Kern.

### `files` und der Typ `Root`

```ts
/** Eine Wurzel, die der Host ausgestellt hat. Ein Objekt gleicher Form, das die Erweiterung selbst baut, weist der Dienst ab. */
type Root =
  | { readonly kind: 'environment'; readonly path: AbsolutePath }
  | { readonly kind: 'worktree'; readonly path: AbsolutePath; readonly environment: AbsolutePath }
  | { readonly kind: 'chosen'; readonly path: AbsolutePath; readonly target: 'file' | 'folder' }

interface FilesService {
  /** Die Wurzel der Umgebung des Aufrufers; ohne Umgebung `no-environment`. */
  root(context: RequestContext): Root | Refused<'no-environment'>
  /** Die Wurzel einer Umgebung, die im Kern offen ist; für Arbeit ohne Aufrufer. Nur Kern. */
  rootOf(environment: AbsolutePath): Root | Refused<'outside'>
  /** Ein Worktree der Umgebung; der Host prüft gegen die Liste der Worktrees. Nur Kern. */
  worktree(environment: Root, path: AbsolutePath): Promise<Root | Refused<'outside'>>

  readText(root: Root, entry: EntryPath, options?: { maxBytes?: number; follow?: boolean }): Promise<{ text: string; version: string } | Refused<FileReason>>
  readBytes(root: Root, entry: EntryPath, limit: number): Promise<FileBytes | Refused<FileReason>>
  list(root: Root, folder: EntryPath): Promise<Entry[] | Refused<FileReason>>
  kind(root: Root, entry: EntryPath): Promise<'file' | 'folder' | 'missing' | Refused<FileReason>>
  stat(root: Root, entry: EntryPath): Promise<FileStat | Refused<FileReason>>
  /** Schreibt nur, wenn die Fassung noch die erwartete ist. */
  update(root: Root, entry: EntryPath, text: string, options: { expect: { version: string } | 'absent' }): Promise<{ version: string } | Refused<FileReason>>
  createExclusive(root: Root, entry: EntryPath, data: string | Uint8Array): Promise<{ version: string } | Refused<FileReason>>
  makeFolder(root: Root, entry: EntryPath, options?: { parents?: boolean }): Promise<'created' | 'exists' | Refused<FileReason>>
  remove(root: Root, entry: EntryPath, options?: { recursive?: boolean }): Promise<void | Refused<FileReason>>
  removeEmptyFolder(root: Root, entry: EntryPath): Promise<void | Refused<FileReason>>
  /** Welche der genannten Kinder eines Ordners es gibt (inbox); im Port heute optional. */
  childNames(root: Root, folder: EntryPath, children: readonly string[]): Promise<Set<string> | Refused<FileReason>>
  /** Prüft einen Verweis, der noch nicht ganz existieren muss, und gibt ihn als Eintrag zurück (inbox). */
  checkReference(root: Root, path: string): Promise<EntryPath | undefined>
  hash: { sha1OfBytes(bytes: Uint8Array): string; sha256OfText(text: string): string }
  watch(root: Root, rule: WatchRule, on: (event: WatchEvent) => void): { close(): void }
  /** Eine Bildadresse für das Fenster des Aufrufers; endet mit `revoke` oder dem Bereich. */
  imageUrl(scope: RequestContext['scope'], root: Root, entry: EntryPath): { url: string; revoke(): void }
}
```

**Felder und Lebensdauer von `Root`**

| Art | Wer stellt aus | Lebt bis | Nach einem Neustart |
| --- | --- | --- | --- |
| `environment` | `files.root(context)` für die Umgebung des Aufrufers; `files.rootOf(path)` für eine Umgebung, die im Kern offen ist (Fenster, `serve --folder` oder Token; agenten-zugriff/47) | Der Dienst prüft bei jedem Aufruf, dass die Umgebung noch offen ist; sonst `outside`. | Neu ausstellen; die Umgebung ist wieder offen oder nicht. |
| `worktree` | `files.worktree(environment, path)`; der Host prüft gegen die Liste der Worktrees der Umgebung (heute `worktrees.rootsOf`) | Der Dienst prüft bei jedem Aufruf, dass der Pfad noch in der Liste steht; ein entfernter Worktree antwortet `outside`. | Die Erweiterung speichert den Pfad als Text und lässt ihn neu prüfen. So wird die gebundene Arbeitskopie von pull-requests (ein Worktree, `src/main/pull-requests/index.ts:338`) wieder Wurzel. |
| `chosen` | nur `system.chooseFolder`, `chooseFile`, `chooseSaveFile` als Antwort | bis der Bereich des Aufrufers endet, der gewählt hat | Nie. Eine gewählte Wurzel wird nicht gespeichert und nicht wiederhergestellt; der Nutzer wählt neu. Bei `target: 'file'` ist die Datei selbst die Wurzel, der Eintrag ist leer. |

`path` darf die Erweiterung lesen (Anzeige, Vergleich), aber keinen `Root` bauen: Der Dienst hält die ausgestellten Werte in einer `WeakSet` und weist jeden anderen ab.

**Gespeicherte Ordner.** Drei Stellen speichern heute einen Ordner außerhalb der Umgebung:

- **Entwicklungsordner** (`extension-development`): Die Erweiterung liest dort nur einmal, gleich nach der Wahl (`readText(chosen, 'extension.json')`), also mit der Wurzel `chosen`. Der gespeicherte Pfad ist eine Einstellung, die Rechte trägt (E88, E165); danach liest dort der Lader des Kerns, nicht die Erweiterung. Kein gespeicherter Ordner wird Wurzel.
- **Persönliche Arbeitskopie** (`pull-requests`): ein Worktree der Umgebung, siehe Tabelle.
- **Arbeitsordner einer Session** (`inbox`, `design-studio`): der `cwd` aus dem Session-Register. Er wird nur Wurzel, wenn er ein Worktree der Umgebung ist (`files.worktree`).

**Keine vierte Wurzel in den App-Daten.** Die erste Fassung brauchte sie für die Vorlagen in den Nutzerdaten und nannte dafür `folderAt`. Beides stimmt am Code nicht:

- `folderAt` der Inbox steht in `src/main/ipc/plugins/inbox/autopilot.ts:75` (`knownWorktree`). Die Funktion prüft für einen Lauf des Autopiloten vier Dinge: Die Session hat einen Arbeitsordner in der Umgebung (`cwdInEnvironment`), er ist der des Laufs, er liegt in keinem entfernten Worktree, und es gibt ihn noch (`folderAt(cwd)`). Der Arbeitsordner ist also die Umgebung oder einer ihrer Worktrees. Das wird `files.worktree(environment, cwd)` und danach `files.kind(wurzel, '')`: `outside` heißt „kein Worktree der Umgebung“, `missing` heißt „es gibt ihn nicht mehr“.
- Die Vorlagen liest `src/main/ipc/plugins/inbox/turn-context.ts:38` mit `readTemplateLists(files, root, localTemplates({ appFiles }))`. `localTemplates` (`src/main/workflow/follow.ts:46-50`) nimmt den ganzen Nutzerdatenordner als Wurzel. Es sind die Session-Vorlagen des Boards; der Fenstervertrag liest sie schon mit `workflow.templates` (`src/shared/contract/workflow.ts:504`, Gruppe B1, workflow-board/71). Die Inbox ruft künftig diese Operation; `files` der Inbox braucht nur Umgebung und Worktrees, und der Import aus `src/main/workflow` fällt (erweiterungen/89).
- Was die Erweiterungen sonst in den App-Daten halten (Aufnahmen, Pakete, Journale), erreichen sie über `appFiles` und ihre eigenen Ports, nicht über `files`.

**Zwei Methoden des Ports mit freiem Pfad fallen:**

- `readTextAt(target, maxBytes, { follow })` (`environment-files.ts:394`), zwei Aufrufe im Studio: `studio-design-systems.ts:214` liest die Datei gleich nach `chooseFile`, `:135` liest später eine Datei, die im Bereich des Fensters als gewählt vermerkt ist (`chosen.find(scopeOf(sender))`). Beides wird `readText(root, '', { follow: true })` mit der Wurzel `chosen`; die Liste je Bereich hält dann die Wurzeln statt der Pfade.
- `folderAt(path)` (`:396`): siehe oben.

`childNames` und `checkReference` bleiben eigene Methoden; sie arbeiten schon auf Wurzel und Eintrag. `writeText` (pull-requests) fällt mit kern-und-ports/09 mit `update` zusammen und steht deshalb nicht in der Skizze.

**Zwei Breiten (E163)**

| | Nutzer-Plugin | Kern-Erweiterung |
| --- | --- | --- |
| Methoden | `files.read`, `files.update`, `files.follow`, `files.poll` der API v1 | alle aus der Skizze |
| Wurzeln | die aktive Umgebung | `environment`, `worktree`, `chosen` |
| Inhalt | nur Text | Text und Bytes |
| Schreiben | `update` mit `expect` (`updateRefusal`: `expect-required`); kein Anlegen von Ordnern, kein Löschen | dazu `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder` |
| Sperre | `blockedWrite` (`blocked`) | dieselbe, auch für Anlegen und Löschen |

Die Sperre aus `src/shared/extension-api/guards.ts` ist breiter als die drei Namen in E163: die Ordner `.claude` und `.claude-plugin` an jeder Stelle des Pfads (`BLOCKED_FOLDERS`), die Dateien `claude.md`, `claude.local.md` und `.mcp.json` ohne Rücksicht auf Groß- und Kleinschreibung (`BLOCKED_FILES`), dazu `.minimap/extensions` und `.minimap/extension-settings` (`CORE_FOLDERS`). Keine Kern-Erweiterung schreibt heute über `files` auf einen dieser Pfade: Die Suche nach `.claude`, `mcp.json` und `CLAUDE.md` unter `src/main/ipc/plugins/*/`, `src/main/agent-inbox`, `src/main/interaction-mcp` und `src/main/studio` findet keinen Schreiber. `.mcp.json` schreibt nur der Kern (`src/main/mcp-endpoint/project/mcp-json.ts`); der Skill der Interaktionen ist im Haupt-Teil nur ein Schalter (`interactions/index.ts:117`). Die Breite der Sperre ist offene Frage 3.

Nutzer: canvas (`readText`, `kind`, `stat`, `readBytes`, `update`, `hash.sha1OfBytes`, `imageUrl`), design-studio (dazu `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder`, `list`, `watch` an 8 Stellen), studio-assistants (`list`, `readText`, `makeFolder`, `createExclusive`, `update`), extension-development (`readText` mit `maxBytes`), inbox (dazu `childNames`, `checkReference`, `watch`), interactions (`list`, `readText`, `update`, `makeFolder`, `createExclusive`, `remove`), pull-requests (`list`, `readText`, `kind`, `makeFolder`, `createExclusive`, `update`).

### `appFiles` (nur Kern)

```ts
interface AppFilesService {
  /** Ein Pfad unter den App-Daten. */
  file(...names: string[]): AbsolutePath
  /** Ein Pfad im App-Ordner (mitgelieferte Programme und Vorlagen). */
  bundled(...names: string[]): AbsolutePath
  info(): { packaged: boolean }
}
```

Nutzer: extension-development (`file('extensions')`, `file('extension-tools')`, `bundled('packages', 'extension-api', 'template')`), design-studio (`file('studio-captures', …)`, `file('studio-tool')`), inbox (`file()`, `bundled(…minimap-inbox)`, Journale unter `agent-inbox/`, `inbox-roots`, `inbox-identities`, `inbox-owners/`), interactions (`file('interaction-packages')`, `file('interactions-tool')`). `logFolder` nutzt keine Erweiterung. `file()` ohne Namen (der ganze Nutzerdatenordner, heute für die Vorlagen) fällt mit der Operation des Boards.

### `profile`

```ts
interface ProfileService {
  /** Ein eigenes Dokument der Erweiterung; `per` sagt, ob es je App oder je Ordner gilt. */
  document<T>(name: string, schema: v.GenericSchema<T>, per: 'app' | 'environment'): {
    read(environment?: AbsolutePath): T
    update(environment: AbsolutePath | undefined, change: (current: T) => T): void | { reason: 'storage' }
  }
}
```

Abgeleitet aus `FolderDocument` und `ProfileDocument` in `src/main/ports/interaction-profile.ts:14`. Der Dienst ist nur für Dokumente, die allein die Erweiterung liest und schreibt (E165). Das sind vier Einträge:

| Erweiterung | Glied | Was es hält |
| --- | --- | --- |
| design-studio | `studioProfile` | Zuordnungen, Journal, Regel, gemerkte Sessions. `interactions` liest die Zuordnung künftig über eine Operation des Studios (L10). |
| studio-assistants | `research` | Interviews, Recherche, Entwürfe, Belege (ältere Form mit `.value` und `.save()`, geht im Dienst auf) |
| inbox | `inboxProfile` | 18 Methoden: Freigaben, Rollen, Einrichtung, Vorlagen, Ansicht, Zurückgestelltes, Entwürfe |
| interactions | `interactionProfile` | sechs Dokumente: Wahl je Umgebung, Vorlagen, Komponenten, Sessions, Pins, Verknüpfungen |

Fünf Dokumente bleiben Ports des Kerns, weil der Kern sie mitliest (E165): `reviewProfile` (Workflow, Prüfung), `extensionProfile` (Lader, Vertrauen, API-Routen), `autopilotDecisions` und `autopilotQuestions` (`src/main/autopilot/deciding-sessions.ts`), `prProfile` (`src/main/app/autopilot-parts.ts:60-66`). Die Erweiterung erreicht sie über Operationen (Abschnitt 9).

**`InteractionStore` bleibt ein Port.** `interactionProfile.questions(sameEnvironment)` (`src/main/ports/interaction-profile.ts:22`, gerufen in `interactions/parts.ts:165`) liefert kein Dokument, sondern den `InteractionStore` (`src/main/ports/interaction-store.ts`): ein Journal mit Prüfpunkten, Antworten und Zustellaufträgen, Aufbewahrungsfrist und sechs Gründen (`unavailable`, `corrupt`, `unsupported-version`, `conflict`, `missing`, `invalid`). Das passt nicht hinter `read` und `update`. Er wird der zehnte eigene Port der Interaktionen (`ports.interactionStore`), mit dem Adapter `src/main/adapters/app-data/interaction-store.ts`. Ihn nutzt auch `src/main/interaction-mcp/stored-controller.ts`; der Ordner `src/main/interaction-mcp` steht nicht in `scripts/quality/plugin-removal.json` und gilt deshalb heute als Kern. erweiterungen/90 schlägt ihn der Erweiterung zu oder lässt den Port beim Kern.

Für Nutzer-Plugins ist `profile` genau `data.loadData` und `data.saveData`: ein Dokument, höchstens 1 MB.

### `settings`

```ts
interface SettingsService {
  get<K extends OwnKey>(key: K, environment?: AbsolutePath): OwnSettings[K]
  set<K extends OwnKey>(key: K, value: OwnSettings[K], environment?: AbsolutePath): void
  watch<K extends OwnKey>(key: K, on: (value: OwnSettings[K]) => void): Disposable
}
```

Nur eigene Schlüssel. Geprüft, wem die gelesenen Schlüssel gehören:

| Erweiterung | Schlüssel | Erklärt in | Eigener Schlüssel? |
| --- | --- | --- | --- |
| harness-details | `harnessRules`, `alwaysSaveLogs` | `src/shared/plugins/harness-details/index.ts:11-12` | ja |
| interactions | `interactionsDefault`, `interactionsSkill` | `src/shared/plugins/interactions/index.ts:40-41` | ja |
| inbox | `mcpServerInbox` | `src/shared/settings.ts:307` (Kern) | nein; entfällt mit dem eigenen Server (ADR `0047`), deshalb „eigene Operation“ |

`watch` ersetzt `onSet` (interactions, inbox). Der Dienst schreibt keine Einstellung, die Rechte trägt (E88): Den Entwicklungsordner setzt die Operation `settings.set` aus dem Fenster, nicht der Dienst.

### `log`

```ts
interface LogService {
  error(operation: string, error: unknown): void
}
```

Alle fünf Nutzer rufen nur `error(vorgang, fehler)`. Nutzer-Plugins behalten `logger.error`, `warn`, `info`, `debug` der API v1, nur Text.

### `platform`

```ts
interface PlatformService {
  readonly id: 'darwin' | 'win32' | 'linux'
}
```

Vier Erweiterungen lesen nur `id` und bilden daraus Pfadregeln (`pathPlatformFor`). Git nutzt dazu drei Methoden, die Wissen über Git sind und in einen eigenen Port gehören:

```ts
/** Eigener Port von Git (`ports.gitHost`); Adapter aus `HostPlatform` (`src/main/ports/host-platform.ts:43-48,108`). */
interface GitHost {
  check(refresh?: boolean): Promise<GitInstallation>
  onChange(listener: (installation: GitInstallation) => void): Disposable
  /** Das Programm `git` samt Shell-Umgebung für sichtbare Läufe. */
  terminal(): Promise<ShellCommand | undefined>
}
```

Aufrufer: `gitTerminal()` in `routes/git-actions.ts:75`, `gitSupport.check(refresh)` in `:106`, `gitSupport.onChange` in `routes/git-bar-routes.ts:22`. Den Port baut erweiterungen/66, das den Eintrag `platform` von Git entfernt.

### `system` (vorerst nur Kern)

```ts
interface SystemService {
  message(page: PageRef | null, message: { kind: string; message: string; detail?: string; buttons: string[]; cancelId?: number; defaultId?: number }): Promise<number>
  chooseFolder(page: PageRef | null): Promise<Root | null>
  chooseFile(page: PageRef | null, filter: { name: string; extensions: string[] }): Promise<Root | null>
  chooseSaveFile(page: PageRef | null, options: { suggestedName: string; extension: string }): Promise<Root | null>
  openPath(root: Root, entry: EntryPath): Promise<string | null>
}
```

Nutzer: git (`message`, `openPath`), worktrees (`openPath`), extension-development (`chooseFolder`), design-studio (`chooseFile`), interactions (`chooseSaveFile`), studio-assistants über das Bündel (`message`). E137 nannte die Dialoge „für beide gleich“; E163 nimmt Meldedialoge und gewählte Ordner für Nutzer-Plugins vorerst aus. Damit bleibt für sie kein Teil von `system`.

### `pty` (nur Kern)

```ts
interface PtyService {
  spawn(request: PtySpawnRequest): {
    readonly started: Promise<void>
    write(data: string): void
    resize(cols: number, rows: number): void
    kill(mode: 'terminate'): void
    onData(listener: (text: string) => void): Disposable
    onExit(listener: (exit: PtyExit) => void): Disposable
  }
}
```

Ein Nutzer: git, nur für `git` selbst (fetch, pull, push, `ls-remote`, Tag-Push, Löschen eines fernen Branches, commit) im Hauptordner.

### `guests` (nur Kern)

Das Studio hält heute `Pick<PreviewGuests, 'register' | 'studio' | 'isChat'>` (`design-studio/index.ts:70`); `studio` ist das ganze `GuestTabs`. Der Dienst reicht nur, was das Studio ruft:

```ts
interface GuestsService {
  /** Meldet das Studio bei den Gästen an; `dispose` schließt die Tabs der Art `studio`. */
  register(registration: {
    activeMarking?(root: AbsolutePath): Promise<number | undefined>
    resolve: Dependencies['resolve']
    captureStore: CaptureStore
  }): Disposable
  /** Ob der Tab mit dieser Kennung ein Chat-Tab ist. */
  isChat(id: string): boolean
  checkTab(tabId: TabId): CheckTabView | undefined
  navigate(
    owner: PageRef,
    tabId: TabId,
    action: { kind: 'load'; source: TabSource } | { kind: 'reload' | 'stop' },
    allowed?: () => boolean
  ): Promise<Opened>
  closeTab(owner: PageRef, tabId: TabId): Promise<void>
  discardCapture(root: Root, captureId: string): Promise<void>
  linkCapture(root: Root, captureId: string, noteId: string): Promise<void>
  removeNoteCaptures(root: Root, noteId: string): Promise<void>
  /** Ein Schritt des Studio-Werkzeugs im Prüftab. */
  runCheck: CheckRun['run']
  /** Schließen und Absturz der Gäste, für die Freigabe des Prüftabs. */
  onHostEvent: BrowserHost['on']
}
```

Quellen: `register` und `isChat` in `src/main/chat-preview/preview-guests.ts:21-25,276,299`; die acht übrigen in `src/main/chat-preview/guest-tabs.ts:91-99,126-138`. Das Studio meldet sich in `design-studio/sources.ts` an und ruft `linkCapture` und `removeNoteCaptures` in `studio-notes.ts:30,69,78`. Nicht im Dienst: `history`, `restore`, `save`, `isGuest` und der Rest von `GuestTabs`. Die Interaktionen haben für ihre Gäste den eigenen Port `interactionGuests` (`BrowserHost`); er bleibt eigener Port, der Dienst trägt nur den Weg des Studios.

### `attention` (nur Kern)

```ts
interface AttentionService {
  notice(notice: { title: string; body: string }): void
  tray: { available(): boolean; refresh(): void }
  /** Wartendes eines Ordners an Titel und Dock melden. */
  show(environment: AbsolutePath, ids: readonly string[]): void
}
```

Ein Nutzer: inbox (`ports.systemNotice`, `tray`, `registry.showPluginAttention`). Der Abschnitt im Tray selbst bleibt der Beitrag `tray` der Erweiterung.

### Eigene Ports

Heute steht ein eigener Port im `Core` der Erweiterung unter `ports`; der Zusammenbau reicht das Bündel aus `AppParts.pluginPorts` durch (`src/main/ipc/plugins/define.ts:153-159`, Adapter in `src/main/app/host-parts.ts:220,290`). Die Lint-Regel zählt ihn als Glied `ports.<name>` von `core` (`tests/lint/core-glieder.test.ts:44-48,90-93`). Deshalb bleiben sieben Einträge in der Liste, solange es `core` gibt.

Nach dem Umbau:

- Die Erweiterung nennt ihre Ports in ihren Daten unter `ports`, neben `services` und `calls`. Ihr Haupt-Teil bekommt sie als `context.ports`, nicht unter `core`. Den Weg bringt erweiterungen/57, zusammen mit `services`.
- Ein Port, der im Umbau neu entsteht (`ports.gitHost`, `ports.interactionStore`, `ports.gitCli`, `ports.gitFiles`, der Zugang des Systemmonitors), hängt von Anfang an an `context.ports`. Er ist nie ein Glied von `core` und nie ein Eintrag der Liste.
- Der Adapter bleibt im Zusammenbau (`pluginPorts`), bis die Grenzprüfung dem Ordner einer Erweiterung den Import von Electron oder Node erlaubt.
- `CoreContext.core` wird entfernt, nicht geleert. Die Nachfolge-Regel vergleicht je Erweiterung die Namen unter `ports` mit den Adaptern in `pluginPorts`: Ein genannter Port ohne Adapter scheitert, ein Adapter ohne Nennung auch. Die sieben Einträge der Liste ziehen in erweiterungen/93 von `core.ports` nach `context.ports` um und fallen dort mit der Liste.

Eigene Ports nach dem Umbau: die sieben der Liste, die neun der Interaktionen (Abschnitt 8), dazu `ports.interactionStore`, `ports.gitCli`, `ports.gitFiles`, `ports.gitHost` und der Zugang des Systemmonitors zur Diagnose (erweiterungen/73).

### Die API v1 im Dienstmodell (E128, E162, E183)

`ExtensionApi` (`src/shared/extension-api/api.ts`) bleibt die Fläche, die jedes Nutzer-Plugin ohne Nennung bekommt.

| API v1 | Wird | Gurt |
| --- | --- | --- |
| `data.loadData`, `data.saveData` | Host-Dienst `profile`, ein Dokument | 1 MB (`too-large`) |
| `logger.*` | Host-Dienst `log` | nur Text |
| `events.publish` | Teil der Grundfläche, gedeckt vom Feld `events` des Manifests; der Host prüft Kennung und Manifest wie heute | nur `ext.<id>.*` |
| `files.read`, `files.update`, `files.follow`, `files.poll` | Host-Dienst `files` in der Breite der Nutzer-Plugins; im Katalog die Operationen des Bereichs Dateien (`extensionApi.readFile`, `updateFile`) | nur Text, `expect`, gesperrte Pfade, aktive Umgebung |
| `settings.get`, `settings.set` | Host-Dienst `settings`; im Katalog `settings.get`, `settings.set` (`extensionApi.settings`, `setSetting`) | nur eigene Schlüssel |
| `environment.active` | Anfragekontext (`extensionApi.active`) | |
| `sessions.list`, `sessions.status` | Operation `sessions.list` (`extensionApi.sessions`) | lesend |
| `sessions.start` | Operation mit Wirkung `navigate`: öffnet den Dialog „Neue Session“ (`extensionApi.startSession`) | braucht ein Fenster |
| `tickets.list`, `tickets.read`, `tickets.writeTicket` | Operationen des Boards (`extensionApi.tickets`, `writeTicket`) | |
| `git.state` | Operation von Git (`extensionApi.gitState`) | lesend |
| `commands.run` | bleibt ein Dienst der Plugin-API am Fenster (`extensionApi.runCommand`) | `EXTENSION_COMMANDS` |
| `workflows.intercept` | bleibt; Feld `intercepts`, Freigabe je Lauf (ADR `0040`) | |
| `status.set`, `diagnostics`, `ext` | bleiben, wie sie sind | |

Die zehn `extensionApi.*`-Einträge hängt erweiterungen/62 auf den Katalog um; `loadData`, `saveData`, `log` und `publish` baut erweiterungen/75.

**Regel für das Manifest:**

- Ohne `services` und ohne `calls` bekommt ein Nutzer-Plugin genau die Tabelle oben, nicht mehr und nicht weniger (E162). Bestehende Erweiterungen laufen unverändert, eine neue Vertrauensfrage kommt für sie nicht.
- `calls` nennt Operationen des Katalogs über die Tabelle hinaus. Die Operationen aus der Tabelle muss niemand nennen.
- `services` nennt Dienste über die Tabelle hinaus. Vorerst gibt es dafür höchstens `settings` (für `watch`) und `platform` (offene Frage 1); ein Name, den es nur für den Kern gibt, lässt das Manifest nicht laden.
- Nennt eine Erweiterung aus den Nutzerdaten `calls` oder `services`, kommt die Vertrauensfrage auch für sie (E164). Der Entwicklungsordner bleibt ausgenommen.
- Eine Kern-Erweiterung nennt `services`, `calls` und `ports` in ihren Daten. Für sie gibt es keine Grundfläche: Was sie nicht nennt, erreicht sie nicht.

E128 nennt `publish` einen Host-Dienst, E137 zählt elf Dienste ohne ihn. Diese Fassung führt keinen zwölften Dienst ein: `publish` hängt wie `intercept` an einem eigenen Feld des Manifests (offene Frage 2).

### Was für Nutzer-Erweiterungen gefährlich wäre

| Dienst | Gefahr | Stand |
| --- | --- | --- |
| `pty` | Startet beliebige Programme mit den Rechten des Nutzers, sichtbar im Fenster und mit dessen Shell-Umgebung. | nur Kern (E137) |
| `files` mit freier Wurzel | Liest und schreibt außerhalb des offenen Ordners, auch `.claude/`, `.mcp.json`, `CLAUDE.md`. | Wurzeln nur ausgestellt; für Nutzer-Plugins nur die aktive Umgebung; Sperre für alle (E163) |
| `appFiles` | Nennt Pfade in den App-Daten: Tokens, `extension-trust.json`, Profile anderer Erweiterungen. | nur Kern (E137) |
| `system.openPath` | Öffnet eine Datei mit dem Programm des Systems, also auch ein ausführbares. | nur Kern (E137); nimmt Wurzel und Eintrag statt eines freien Pfads |
| `system`, Dialoge | Eine Erweiterung kann eine Meldung zeigen, die wie eine Frage von Minimap aussieht. | vorerst nur Kern (E163) |
| `guests` | Eingebettete Webinhalte mit Aufnahmen und Navigation. | nur Kern (E137) |
| `windows.focus`, `attention` | Holt Fenster nach vorn, zeigt Systemhinweise, verändert Tray und Dock. | nur Kern (E137) |
| `profile`, `settings` | Nur im eigenen Namensraum harmlos; fremde Dokumente wären ein Leck. | eigener Namensraum; fremdes nur über Operationen (E165) |

Der Rahmen dazu: Der Haupt-Teil einer Nutzer-Erweiterung läuft im Erweiterungs-Host mit Node; `node:fs` und `child_process` erreicht er ohne jeden Dienst. Die Gurte der API v1 sind ausdrücklich „kein Sicherheitsrand“. „Nur Kern“ heißt deshalb: Minimap bietet es nicht an und lädt ein Manifest nicht, das es nennt. Es heißt nicht, dass die Erweiterung es nicht könnte.

### Wie API v1 heute Rechte benennt und wie der Nutzer sie erteilt

- **Im Manifest** (`src/shared/extension-api/manifest.ts:146-213`) stehen `capabilities`, `intercepts` (`{ run?, task?: { reasons } }`), `events`, `settings`, `uses`, `activation.events`, `diagnostics` und `contributes`. `services` und `calls` kommen dazu.
- **Vertrauen** gilt je Ordner und Inhalts-Hash (`userData/extension-trust.json`, `trust.ts`): Eine Erweiterung aus dem Ordner einer Umgebung fragt einmal und nach jeder Änderung neu. Eine Erweiterung in `userData/extensions/` startet heute ohne Frage; mit `calls` oder `services` fragt sie künftig auch (E164). Die Erweiterung im Entwicklungsordner ist ausgenommen (Fähigkeit `trust-exemption`).
- **Gurte statt Rechte** (`guards.ts`): gesperrte Pfade beim Schreiben, eine Liste erlaubter Befehle (`EXTENSION_COMMANDS`), `files` nur in offenen Ordnern und nur Text, `data` höchstens 1 MB.
- **Eine einzige Freigabe je Vorgang:** Eingriffe in Workflows. Das Manifest nennt `intercepts`, die Liste zeigt „greift in Workflows ein“, und der Supervisor gibt die Eingriffe je Lauf frei (ADR `0040`; `Interceptor.authorize(environment, run)`, Grund `permission`).
- **Wörter in der Vertrauensfrage:** Die Frage zeigt Dienste und Operationen als Wörter aus dem Katalog `src/shared/i18n/`, deutsch und englisch, je Dienst ein Wort und je Operation die Beschriftung aus dem Katalog der Operationen. Die Texte legt erweiterungen/74 an (Befund 18).

## 4 · Die Slots mit einem Zweck

E139 legt das Ziel der drei Plätze fest. Die Plätze der Oberfläche entwirft Pull Request #357 (sein Ticket 13, E147); erweiterungen/86 übernimmt das Ergebnis und baut danach nur die zwei Plätze des Fensters aus E139, erweiterungen/87 den Platz des Hauptprozesses. So entwirft niemand dieselben Plätze zweimal.

### `studioFrame` (Fenster)

- **Erklärt** in `src/renderer/src/frame/plugin-slots.ts:106-114` (Typ `StudioFrame`, nicht exportiert) und `:155` (`PluginSlots.studioFrame`, der erste Anbieter gewinnt, `:189`); Feld der Erweiterung in `src/renderer/src/plugins/define.ts`; Speicher `src/renderer/src/stores/plugin-slots.ts:128,147`.
- **Form:** `prototype(id)`, `reveal(id, source)`, `devVersion(prototypeId)`, `sidebar() → { state, switches, stop() }`, `draft()`, `showChat()`, `designStart()`. Sieben Dinge, die nur das Studio kennt.
- **Füllt:** `src/renderer/src/plugins/design-studio/index.ts:32-63`.
- **Liest:** `components/browser/BrowserModeBar.vue:29` (`devVersion`), `components/interactions/InteractionToStudio.vue:59,69` (ob es das Studio gibt), `components/interactions/StudioOfferDialog.vue:23` (`prototype().session`), `stores/studio-exchange.ts:32-38` (`reveal`), `composables/use-design-system-request.ts:13,16` (`designStart`, für `NewSessionDialog.vue:89`), `composables/use-right-draft.ts:23` (`draft`), `stores/right-sidebar.ts:39-201` (`sidebar`, `showChat`).
- **Entschieden (E139):** Fähigkeit des Fensters `design-studio.frame`, Regel „einer“, neben der bestehenden `design-studio.tabs`. Die Leser sind Rahmen und andere Erweiterungen, die fragen, ob das Studio da ist und was es zeigt; das ist die Richtung „Kern fragt Erweiterung“. `reveal` und `showChat` sind Befehle an das Studio und könnten Operationen sein (`studio.prototype.reveal`); solange sie nur das Fenster betreffen, reicht die Fähigkeit. Die Geschwister `studioOffer`, `studioProposals`, `nativeChat` und `terminalSession` stehen im selben Typ und sind derselbe Fall; sie zählen nicht zu den dreien, gehören aber in denselben Entwurf.

### `openQuestion` (Fenster)

- **Erklärt** in `src/renderer/src/frame/plugin-slots.ts:136` (`type OpenQuestion = (question: RunQuestion) => Promise<boolean>`, der erste gewinnt, `:180`).
- **Füllt:** `src/renderer/src/plugins/inbox/index.ts:39` (`openInboxQuestion`).
- **Liest:** `components/dialogs/AutopilotDialog.vue:72-74,116` und `AutopilotWorkingRow.vue:28`: Der Autopilot-Dialog öffnet die Rückfrage eines Laufs in der Inbox.
- **Entschieden (E139):** Operation der Inbox, die das Fenster ausführt (`inbox.question.show`, Wirkung „Ansicht“). „Zeige diese Rückfrage“ ist ein Befehl mit Antwort ja oder nein; als Operation erreicht sie auch ein Agent mit der Stufe Ansicht, und der Rahmen braucht kein Feld dafür. Ist die Inbox aus, antwortet das Tor mit `extension-off`; der Dialog zeigt den Knopf dann nicht.

### `askAutopilotQuestion` (Hauptprozess, kein Slot des Fensters)

- **Erklärt** in `src/main/ipc/plugins/contributions.ts:64` (`MainContributions`), gesammelt `:175-178` (der erste Beitrag, sonst `'unavailable'`), `asksAutopilotQuestions()` `:173` sagt nur, ob jemand beiträgt; Fassade `service-contributions.ts:20-29` (ein Aufruf startet die Inbox).
- **Trägt bei:** die Inbox, `inbox/index.ts:270-278` über `autopilotAsks` (`inbox/autopilot-asks.ts:35`), angeboten `:359-360`.
- **Liest:** der Autopilot, `src/main/app/autopilot-parts.ts:84,199,205` → `autopilot/ask-questions.ts:61`; verdrahtet in `src/main/app/phases/work.ts:107` (`questionAsks: contributions`).
- **Entschieden (E139):** Fähigkeit im Hauptprozess `autopilot-questions`, Regel „einer“, Methode `ask(question) → { value } | { reason: 'unavailable' | … }`, Anbieter vorerst nur Kern. Der Autopilot (Kern, E98) fragt eine Erweiterung; genau dafür ist der Katalog `capabilities` da, und er kennt schon die Regel „einer“ und den Grund „niemand bietet an“. Eine Operation der Inbox ginge auch, hieße aber, dass der Kern eine Erweiterung beim Namen ruft. Der Name steht im Namensraum des Kerns; Fähigkeiten im eigenen Namensraum erklären nur Kern-Erweiterungen (E166).

Im selben Behälter stehen vier Geschwister mit demselben Muster: `handoverInbox`, `decisionWaits` (von der Inbox, gelesen von den Interaktionen), `workflowDecisions`, `interactionSessions` (von den Interaktionen, gelesen von der Inbox). Sie sind die Abhängigkeit in beide Richtungen; daraus werden Operationen und ein Ereignis (E139, erweiterungen/84).

## 5 · Die Abhängigkeit des Plugin-Hosts von `workflows`

**Wo sie steht**

- `src/main/ipc/plugins/define.ts:19`: `import { localInterceptor, type Interceptors } from '../../workflows'`. `StartOptions.interceptors?: Interceptors`; die Funktion `workflows(id, plugin, scope)` baut `PluginWorkflows.intercept(level, handler)` mit `localInterceptor(entry, handler)` und `interceptors.add(local, rank)`; der Rang ist die Stelle in der Liste der Kern-Erweiterungen. Eine Erweiterung mit `intercepts` in den Daten startet sofort.
- `src/main/ipc/plugins/extension-host.ts:47`: `import type { Interceptor, InterceptReply } from '../../workflows'`; `interceptors()` (um Zeile 428) baut für jede Nutzer-Erweiterung mit `intercepts` im Manifest einen `Interceptor` mit `authorize` (Freigabe je Lauf) und `appliesTo`.
- `src/main/ipc/routes/all.ts:145`: `createInterceptors(() => extensionHost.interceptors?.() ?? [], extensionHost.checksReady)`; das Register geht an `switchMainPlugins(…, { interceptors })` und an `routeWorkflowRuns`.
- Das Register selbst: `src/main/workflows/intercept/registry.ts` (`Interceptor { id, level, reasons, authorize?, appliesTo?, handle(step) }`, `InterceptReply`, `Interceptors { ready?, add(interceptor, rank), list(level, environment?) }`, `createInterceptors`, `localInterceptor`). Leser in `workflows`: `intercept/gate.ts`, `monitor/index.ts`.
- Die benannte Ausnahme in der Grenzprüfung: `.fallowrc.main.jsonc:328`, `{ "from": "plugin-host", "allow": ["lifecycle", "page", "platform", "quit", "settings", "workflows"] }`.
- Die geteilten Typen liegen schon außerhalb von `workflows`: `src/shared/extension-api/intercept.ts` (`InterceptLevel`, `RunStep`, `TaskStep`, `InterceptHandler`) und `src/shared/workflows/intercept.ts`.

**Wie daraus ein Host-Dienst wird**

1. Die Schnittstelle des Registers (`Interceptor`, `InterceptReply`, `Interceptors`) wandert in einen Port, `src/main/ports/interceptors.ts`. Sie nennt nur Typen aus `src/shared`.
2. `createInterceptors` und `localInterceptor` wandern in den Plugin-Host; sie kennen keinen Workflow, nur Rang, Ebene und Gründe.
3. `workflows` bekommt das Register als Port im Zusammenbau, wie heute schon über `routeWorkflowRuns(router, { …, interceptors })`. Die Richtung dreht sich: `workflows` liest einen Port, der Plugin-Host importiert `workflows` nicht mehr, und `"workflows"` fällt aus der Zeile in `.fallowrc.main.jsonc`.
4. Für die Erweiterung ändert sich nichts: `workflows.intercept(level, handler)` bleibt im Kontext und in API v1, das Manifest nennt weiter `intercepts`. Im Dienstmodell ist es der eine Dienst, den es für Kern und Nutzer schon gleich gibt, samt Freigabe je Lauf.

Das ist ein eigenes kleines Ticket (erweiterungen/69) und hängt an keinem anderen Dienst.

## 6 · Was eine neue Kern-Erweiterung heute braucht

Aus `docs/howto/neue-kern-erweiterung.md` und den Listen selbst. Das Rezept spricht von „drei Listen“; es sind vier, dazu zwei Dateien mit einem Eintrag je Erweiterung.

**Dateien (drei Teile)**

1. Daten: `src/shared/plugins/<id>/index.ts` (`definePlugin`) und `src/shared/plugins/<id>/contract.ts` (`withContract`), dazu die Vertragsbereiche unter `src/shared/contract/`.
2. Haupt-Teil: `src/main/ipc/plugins/<id>/index.ts` (`defineMainPlugin`, Schnittstelle `Core` und `fields`).
3. Renderer-Teil: `src/renderer/src/plugins/<id>/index.ts` (`defineRendererPlugin`).

**Listeneinträge**

| Nr. | Liste | Datei | Was einzutragen ist |
| --- | --- | --- | --- |
| 1 | `corePlugins` | `src/shared/plugins/index.ts` | Import und Element |
| 2 | `corePluginsWithContract` | `src/shared/plugins/contracts.ts` | Import und Element, selbe Reihenfolge |
| 3 | `mainPlugins(traces, gitMain)` | `src/main/ipc/plugins/index.ts` | Import und Schlüssel; `satisfies MainPartsById<…>` verlangt ihn |
| 4 | `rendererPlugins` | `src/renderer/src/plugins/index.ts` | Import und Schlüssel; `satisfies RendererPartsById<…>` |
| 5 | Liste eigener Dateien | `scripts/quality/plugin-removal.json` | die drei Ordner und was sonst nur der Erweiterung gehört (`tests/lint/plugin-removal-list.test.ts`; der CI-Job „Probe Entfernen“ läuft je Eintrag von `corePlugins`) |
| 6 | `ALLOWED[<id>]` | `tests/lint/core-glieder-erlaubt.ts` | jedes genutzte Glied mit Grund (der Test verlangt einen Schlüssel für jede Erweiterung mit Haupt-Teil) |

**Nur bei Bedarf**

- Eigener Port: Typ in der Erweiterung, Adapter in `src/main/app/host-parts.ts` unter `pluginPorts`, Fake in `tests/unit/main/app/compose-fakes.ts`.
- Fähigkeit: Name in `src/shared/capabilities/names.ts` und Eintrag in `index.ts`.
- Ereignisse: in den Daten mit `ORIGINS`, dazu `docs/ereignisse.md` und `docs/breaking-changes.md`.
- Texte: `messages: { de, en }` in den Daten. Beispiel für `dev:web`: `tests/web/plugins/<id>/` (wird ohne Liste gefunden).

**Was schon aus dem Ordner folgt:** die Zonen der Grenzprüfung (`autoDiscover` in `.fallowrc.jsonc`: `core-plugin-shared/<id>`, `core-plugin-main/<id>`, `core-plugin-renderer/<id>`; `tests/lint/zone-der-erweiterungen.test.ts`).

**Was aus dem Ordner folgen könnte**

- Die vier Listen (1 bis 4): ein Skript liest die Ordner und schreibt je Prozess ein Verzeichnis; ein Lint-Test vergleicht (E140, erweiterungen/59). Die Reihenfolge braucht dann ein Feld in den Daten, weil sie heute den Rang der Interceptors und die Reihenfolge im Fenster trägt.
- Die Liste eigener Dateien (5): die drei Ordner sind Regel; nur was außerhalb liegt (Adapter, Fixtures, Tests), bräuchte noch einen Eintrag. Liegen Adapter und Tests im Ordner der Erweiterung, entfällt die Datei.
- `ALLOWED` (6): entfällt mit erweiterungen/93.
- Die drei Teile selbst: ein Ordner `plugins/<id>/` mit `data.ts`, `main.ts`, `renderer.ts` ist möglich, verlangt aber, dass die drei Bundler und die Zonen der Grenzprüfung nach Datei statt nach Ordner trennen. E182 entscheidet es: Der eine Ordner trägt Daten und Haupt-Teil, der Fenster-Teil bleibt im Renderer.
- Der Adapter eines eigenen Ports unter `pluginPorts` in `host-parts.ts`: könnte die Erweiterung selbst mitbringen, sobald die Grenzprüfung einem Ordner der Erweiterung den Import von Electron oder Node erlaubt.

## 7 · Bestehende Tickets

Stand der ersten Fassung (21. Dezember 2026), nicht neu erhoben. Seither gilt: 38 ist ersetzt (E166), und 57 bis 59 sind im zweiten Schnitt in erweiterungen/62 bis 93 aufgegangen; die Tabelle der Tickets steht im Plan unter „Tickets des Umbaus“. Wo `stage` im Kopf und `Status` voneinander abweichen, stehen beide.

**`.scratch/erweiterungen/issues/`**

| Ticket | Verlangt | Stand |
| --- | --- | --- |
| 35 · Fähigkeiten im Hauptprozess für Nutzer-Erweiterungen über den Erweiterungs-Host | Nutzer-Erweiterungen bieten Fähigkeiten im Hauptprozess über den MessagePort an (zuerst nur `message-delivery`). | `stage: verify`, Status `ready-for-agent`; 6 von 6 Kriterien abgehakt |
| 38 · Glieder von `core` in die API heben | Tabelle Glied × Erweiterung × Grund, jedes Glied in die API v1 heben oder als „bleibt Kern“ begründen, dazu die Entscheidung zu Fähigkeiten im eigenen Namensraum. | `stage: backlog`, Status `ready-for-agent`, blockiert von 31; 0 von 7 Kriterien (Kommentar vom 21.12.2026) |
| 48 · Aktivierung, Filter und Pflichtprüfungen im Host verbinden | Ein Weg im Host für Aktivierung, Filter und Pflichtprüfungen; Abschalten und Startfehler beenden Beiträge, Abos und Timer. | Status `needs-triage`; 2 von 3 Kriterien, offen das Beenden bei Abschalten und Startfehler |
| 49 · Anbieter und Aktivierungsstatus im Fenster angleichen | Das Fenster zeigt Anbieter und Aktivierung so, wie der Host sie führt. | Status `needs-triage`, blockiert von 48; 0 von 3 |
| 50 · Lesen und Eingreifen für Erweiterungen verbindlich abgrenzen | Grilling: wer nur liest und wer eingreift; Ergebnis ist ADR `0040`. | `stage: verify`, Status `needs-triage`; 3 von 3 |
| 51 · Reine Anzeigen ohne Eingriffsmöglichkeit anbinden | Anzeigen lesen Workflow-Ereignisse, ohne eingreifen zu können. | `stage: verify`, Status `needs-triage`, blockiert von 48 und 50; 3 von 3 |
| 56 · Entwurf der Host-Dienste | Der Plan nennt jeden Dienst mit Schnittstelle, wie das Manifest ihn anfordert und wer ihn erteilt, die Rechte auf Operationen (Art `plugin`), Slots, Interceptors und je Eintrag der 122 das Ziel; geprüft mit `review-plan loesung`. | Status `ready-for-human` (Grilling) |
| 57 · Host-Dienste bauen | Kern- und Nutzer-Erweiterung fordern denselben Dienst gleich an; nicht Angefordertes ist unerreichbar; Nutzer-Erweiterung erst nach Freigabe; Typenpaket und Doku. | Status `needs-info`, blockiert von 56 und workflow-board/68 |
| 58 · Kern-Erweiterungen rufen Fachliches über den Katalog | Fachliche Einträge je Erweiterung entfernt, `probe:remove` je Erweiterung, betroffene E2E. | Status `needs-info`, blockiert von 56, agenten-zugriff/48, workflow-board/72, git/09, agent-inbox/63, design-studio/31, sessions/73, app-rahmen/122 |
| 59 · Die Erlaubnisliste ist leer | 0 Einträge oder Entscheidung des Nutzers; `CoreContext.core` weg; Beispiel-Erweiterung in einem Ordner ohne Listeneintrag; Doku. | Status `needs-info`, blockiert von 57, 58, 38 |

Welche Operation welches Ticket baut und welche Blocker fehlten, steht in Abschnitt 9. erweiterungen/40 („Port `autopilotQuestions` der Inbox prüfen oder entfernen“) berührt erweiterungen/81.

**`.scratch/kern-und-ports/issues/`**

| Ticket | Verlangt | Stand |
| --- | --- | --- |
| 02 · `GitFiles` ohne optionale Methoden | Zehn optionale Methoden des Ports werden Pflicht. | `needs-triage`; 0 von 4 |
| 03 · Explorer liest Ordner als Ergebnis | Ordner lesen liefert ein Ergebnis statt einer Ausnahme. | `needs-triage`; 0 von 3 |
| 04 · Umgebung öffnen ohne `node:fs` | Ein eigener kleiner Port statt `node:fs` beim Öffnen. | `needs-triage`; 0 von 4 |
| 05 · Einrichtung ohne Ausnahmen als Kontrollfluss | Setup liefert Ergebnisse statt Ausnahmen. | `needs-triage`; 0 von 3 |
| 06 · Marken (`AbsolutePath`) in der Git-Naht | Recherche und Schnitt, wo Marken in der Git-Naht stehen sollen. | `needs-triage`; 0 von 3 |
| 07 · `workflows` in Architektur und Glossar beschreiben | Doku für den Bereich `workflows`. | Status `wontfix` (doppelt zu geteilte-domaene/07); 0 von 3 |
| 08 · Schnitt des Ordners `git` entscheiden | Grilling zum Schnitt des Ordners. | `needs-triage`; 0 von 3 |
| 09 · `claimReplace` im Datei-Port | Schließt das Fenster zwischen Prüfen und Ersetzen in `EnvironmentFiles.update`. | `needs-triage`; 0 von 7 |

Berührungen: 02 und 06 ändern `GitFiles`, das erweiterungen/73 zu einem eigenen Port von Git macht; 09 ändert die Naht, aus der der Dienst `files` entsteht (erweiterungen/57 reicht die Typen des Ports durch, die Reihenfolge ist deshalb frei); 08 entscheidet mit, wo die Ports von Git liegen und ob `src/main/git` der Erweiterung gehört (offene Frage 4).

## 8 · Fläche außerhalb der 122

Die Lint-Regel liest nur `src/main/ipc/plugins/<id>/index.ts` und löst nur Schnittstellen auf, die in derselben Datei stehen. Was sie nicht sieht:

| Was | Wo | Warum es zählt |
| --- | --- | --- |
| Neun Ports der Interaktionen (`InteractionPorts`): `canonicalPath`, `interactionsTool`, `interactionGuests`, `interactionPackages`, `interactionSnapshots`, `interactionFileCopies`, `networkTransport`, `interactionExportRenderer`, `interactionExportFiles` | erklärt in `src/main/ipc/plugins/interactions/parts.ts`, also außerhalb von `index.ts` | Sie fehlen in der Liste; die wahre Zahl ist 131 statt 122. Für `networkTransport` gibt es keinen Adapter. erweiterungen/63 trägt sie ein, erweiterungen/72 meldet sie unter `ports` an. |
| `bindGit(internals)` mit `GitInternals = { cli, files, worktrees, setupApprovals, reviews }` | `src/main/ipc/plugins/git/service.ts:173` (Typ) und `git/index.ts:55` → `src/main/ipc/plugins/git-assembly.ts:9` → `src/main/app/phases/work.ts:35-48` | Der Haupt-Teil von Git bekommt den rohen `GitCli` und `GitFiles` als Argument, an `core` vorbei. |
| `systemMonitorMain(traces.openMonitor)` | `src/main/ipc/plugins/index.ts` | Ein Zugang zur Diagnose als Closure. |
| Das Bündel `assistants` | `src/main/ipc/routes/all.ts:131-137` | Zehn Teile des Kerns unter einem Eintrag: Anbieter, `registry`, `files`, `dialog`, `scopeOf`, Leasing, Prompts, `providers`, `policy`, Konten. |
| Ganze Objekte statt Teile | `core-fields.ts` | Ein Blatt `true` reicht das ganze Objekt durch; `Pick` im Typ gilt zur Laufzeit nicht. Beispiel: `guests.studio` ist das ganze `GuestTabs`. |
| Direkte Importe von Kern-Modulen in Haupt-Teilen | u. a. `publish` und `broadcaster` (`src/main/page/publish`), `WindowPart`, `environmentPathIn` (`ipc/routes/window`), Vorschau-Funktionen aus `src/main/explorer` (canvas), `src/main/studio` (interactions: `createPrototype`, `prototypeEntry`), `src/main/workflow` (inbox), `windowQuestions`, `startCancels` (git) | Kopplung ohne Glied; die Probe „Entfernen“ sieht sie nicht, weil der Kern bleibt. |
| Der Behälter `contributions` | `src/main/ipc/plugins/contributions.ts` | Inbox und Interaktionen hängen über ihn in beide Richtungen aneinander. |
| Zustand des Kerns, den eine Erweiterung ohne Methode ändert | harness-details kürzt Einträge, die `nativeSessions.relations()` liefert | Schreiben am Tor vorbei. |
| `createPullRequests` an drei Stellen außerhalb der Erweiterung | `ipc/routes/pr-automation.ts:9`, `app/autopilot-parts.ts:65`, `app/pr-removal.ts:71`, dazu `project-map.ts:45` | Der Kern baut Fachliches der Erweiterung selbst; abgeschaltet lebt es weiter. |

E140 zählt diese Fläche zu A10. Es bauen: erweiterungen/63 (die neun Ports in der Liste), erweiterungen/64 (Regel für direkte Importe mit Ausnahmeliste), erweiterungen/73 (`bindGit`, `openMonitor`), erweiterungen/79 (das Bündel `assistants`), erweiterungen/84 (`contributions`), erweiterungen/88 bis 92 (die Importe je Erweiterung) und erweiterungen/93 (ganze Objekte fallen mit `coreFields`). Für `createPullRequests` außerhalb der Erweiterung gibt es kein Ticket; es hängt an der offenen Frage 4.

## 9 · Die Operationen je Eintrag

48 Einträge haben das Ziel „Operation“, 7 das Ziel „eigene Operation“. Die Tabelle nennt je Eintrag die Kennung, das Ticket, das die Operation baut, und das Ticket, das den Eintrag entfernt. Die Kennungen stehen so in den genannten Gruppentickets (mit `grep` je Kennung geprüft). Wo ein Gruppenticket noch den Namen des Fenstervertrags führt (`workflow.show`, `autopilot.state`, `preview.show`), steht dieser; den Namen unter dem Präfix des Bereichs (E146: `board.*`, `autopilots.*`) legt das Gruppenticket fest.

Spalte „Weg“: **ruft** heißt, der Haupt-Teil ruft die Operation eines anderen Bereichs durch das Tor, mit dem Aufrufer seiner Anfrage (E161) und genannt in `calls` (E183). **Handler** heißt, die Kennung ist heute eine Route der Erweiterung selbst, die an einen Dienst des Kerns weiterreicht; der Eintrag fällt, wenn der Handler der Operation dort liegt, wo der Zustand liegt (offene Frage 4). **Lücke** verweist auf die Liste darunter.

| Erweiterung · Glied | Operation | Weg | Baut | Entfernt den Eintrag |
| --- | --- | --- | --- | --- |
| harness-details · `nativeSessions` | `sessions.read`, `sessions.list`; `sessions.retainLogs`, `sessions.pruneLinks` (Lücke L5) | ruft | sessions/72; erweiterungen/76 | erweiterungen/76 |
| git · `nativeSessions` | `sessions.claimFolder` (Lücke L1) | ruft | sessions/92 (neu) | erweiterungen/76 |
| git · `list` | `sessions.list` | ruft | sessions/72 | erweiterungen/76 |
| git · `reviewProfile` | `git.fileReview`, `git.saveFileReview` | Handler | git/12, git/18 | erweiterungen/58 |
| git · `worktreeHolds` | `git.prepareWorktree`; die Halteprüfung liegt dahinter | Handler | git/18 | erweiterungen/58 |
| git · `setupAllowed` | keine eigene: Die Prüfung liegt hinter `git.prepareWorktree` (Lücke L8) | Handler | git/18 | erweiterungen/80 |
| git · `previews` | `preview.show` | ruft | dateien/97 | erweiterungen/85 |
| git · `unattendedAccount` | `providers.preferences` | ruft | kosten/21 | erweiterungen/80 |
| git · `claudeCalls` | Lauf mit einem Turn für den Commit-Vorschlag; agent-harness/14 nennt noch keine Kennung | ruft | agent-harness/14 | erweiterungen/80 |
| git · `prompts` | `prompts.texts`, gefüllt mit `viewTexts` aus `src/shared/prompts/text-of.ts:42` | ruft | app-rahmen/128 | erweiterungen/80 |
| system-monitor · `terminals` | `sessions.processes` (Lücke L3) | ruft | sessions/93 (neu) | erweiterungen/78 |
| worktrees · `worktrees` | `git.watchWorktrees`, `worktrees.worktreeCommit`; `worktrees.cleanUp`, `worktrees.removeWorktree`, `worktrees.removeEntries`, `worktrees.deleteKeptBranch` | Handler | git/12, git/18 | erweiterungen/58 |
| worktrees · `worktreeHolds` | dieselben; die Halteprüfung liegt hinter `worktrees.cleanUp` und `worktrees.removeWorktree` | Handler | git/18 | erweiterungen/58 |
| worktrees · `git` | `git.watchWorktrees` (die Kennung eines Worktrees als Feld: Lücke L9) | ruft | git/12 | erweiterungen/58 |
| worktrees · `gitFiles` | Art eines Eintrags im Worktree: Lücke L9 | ruft | git/08 | erweiterungen/58 |
| extension-development · `extensionProfile` | `settings.get`, `settings.set` auf den Entwicklungsordner; Wahl im Dialog `extensionDevelopment.chooseFolder`, Stand `extensionDevelopment.state` | ruft | app-rahmen/122, app-rahmen/140; erweiterungen/55, erweiterungen/60 | erweiterungen/82 |
| extension-development · `userExtensions` | keine eigene: Der Lader beobachtet die Einstellung (`settings.watch`) | ruft | app-rahmen/140 | erweiterungen/82 |
| extension-development · `extensionHost` | keine eigene: derselbe Wechsel | ruft | app-rahmen/140 | erweiterungen/82 |
| design-studio · `studioInventory` | `app.inventory` (Lücke L6) | ruft | erweiterungen/85 | erweiterungen/85 |
| design-studio · `list` | `sessions.list`, `sessions.get` | ruft | sessions/72 | erweiterungen/76 |
| design-studio · `terminals` | `sessions.typePrompt`, nur für den Menschen (Lücke L3) | ruft | sessions/93 (neu); design-studio/39 | erweiterungen/78 |
| studio-assistants · `assistants` | Läufe mit einem Turn; `providers.targets`, `providers.offer`, `providers.preferences`; `prompts.texts`; Leihen: Lücke L2 | ruft | agent-harness/13, design-studio/35; kosten/21; app-rahmen/128; sessions/92 (neu) | erweiterungen/79 |
| inbox · `policy` | `providers.preferences`; die Regeln um einen Turn prüft das Tor | ruft | kosten/21 | erweiterungen/80 |
| inbox · `reviewProfile` | `workflow.reviewNotes`; `workflow.reviewLinks`, `workflow.linkReview` (Lücke L7) | ruft | workflow-board/79; erweiterungen/81 | erweiterungen/81 |
| inbox · `gitFiles` | Art eines Eintrags: Lücke L9 | ruft | git/08 | erweiterungen/58 |
| inbox · `git` | `git.watchCheckout`, `git.watchWorktrees` | ruft | git/12 | erweiterungen/58 |
| inbox · `agentProvider` | `sessions.start`, `sessions.resume`, `sessions.stop`, `sessions.list`, `sessions.get`; Start eines Turns über den Harness | ruft | sessions/73, sessions/85, sessions/72; agent-harness/13 | erweiterungen/77 |
| inbox · `providers` | `providers.targets` | ruft | kosten/21 | erweiterungen/80 |
| inbox · `unattendedAccount` | `providers.preferences` | ruft | kosten/21 | erweiterungen/80 |
| inbox · `terminals` | `sessions.lease`, `sessions.takeOver` (Lücke L2) | ruft | sessions/92 (neu) | erweiterungen/78 |
| inbox · `sessionTools` | geht in `sessions.resume` auf: Das Fortsetzen frischt die Werkzeugsätze selbst auf | ruft | sessions/85 | erweiterungen/77 |
| inbox · `list` | `sessions.list`, `sessions.get`, `sessions.read`; das Auffrischen der Liste fällt in die Operationen (Lücke L2) | ruft | sessions/72 | erweiterungen/76 |
| inbox · `contributions` | `interactions.decision` (Lücke L10) | ruft | erweiterungen/84 | erweiterungen/84 |
| inbox · `autopilot` | `autopilot.state` | ruft | always-on-agents/32 | erweiterungen/81 |
| inbox · `autopilotDecisions` | `autopilots.decisions.list`, `autopilots.decisions.record` (Lücke L4) | ruft | always-on-agents/35 (neu) | erweiterungen/81 |
| inbox · `autopilotQuestions` | `autopilots.questions.list`, `autopilots.questions.record` (Lücke L4) | ruft | always-on-agents/35 (neu) | erweiterungen/81 |
| inbox · `prompts` | `prompts.texts`, gefüllt mit `viewTexts` | ruft | app-rahmen/128 | erweiterungen/80 |
| interactions · `studioProfile` | `studio.sessionOf` (Lücke L10) | ruft | erweiterungen/83 | erweiterungen/83 |
| interactions · `opener` | `environments.recent` | ruft | app-rahmen/126 | erweiterungen/85 |
| interactions · `worktrees` | `git.watchWorktrees` | ruft | git/12 | erweiterungen/58 |
| interactions · `contributions` | `inbox.list` (Empfänger), `inbox.sendMessage` (zustellen); das Warten ist ein Ereignis der Interaktionen | ruft | agent-inbox/62, agent-inbox/63; agenten-zugriff/42 | erweiterungen/84 |
| pull-requests · `git` | `git.watchWorktrees`, `git.watchBranch`, `native.folders`, `newSession.packageWorktree`; Arbeitskopie belegen: Lücke L1 | ruft | git/12; sessions/81, sessions/88; sessions/92 (neu) | erweiterungen/58 |
| pull-requests · `prProfile` | `pullRequests.list`, `pullRequests.inspect`, `pullRequests.change`, `pullRequests.personal` | Handler | git/14, git/19 | erweiterungen/81 |
| pull-requests · `workflows` | `workflowRuns.list` | ruft | workflow-board/88 | erweiterungen/81 |
| pull-requests · `workContexts` | `workContexts.read`, `workContexts.create`, `workContexts.assign`, `workContexts.assignments`, `workContexts.links` | ruft | native-agent-sessions/104, 105, 108 | erweiterungen/81 |
| pull-requests · `board` | `workflow.show` | ruft | workflow-board/71 | erweiterungen/81 |
| pull-requests · `boardConfig` | `workflow.config` | ruft | workflow-board/71 | erweiterungen/81 |
| pull-requests · `autopilot` | keine Operation: Ereignis `pull-requests.changed`, das der Autopilot abonniert | Ereignis | erweiterungen/81; agenten-zugriff/42 | erweiterungen/81 |

Die sieben mit dem Ziel „eigene Operation“ (die Erweiterung trägt die Operation selbst zum Katalog bei, im einen Server `minimap`):

| Erweiterung · Glied | Operation | Baut | Entfernt den Eintrag |
| --- | --- | --- | --- |
| extension-development · `ports.extensionTools` | Werkzeuge „extensions“ als Operationen unter `extensionDevelopment.*`; `events.since` für das Lesen der Ereignisse | erweiterungen/82; erweiterungen/54 | erweiterungen/82 |
| extension-development · `extensionToolAnswers` | die Handler dieser Operationen | erweiterungen/82 | erweiterungen/82 |
| design-studio · `ports.studioTool` | `studio.reportResult` (das Werkzeug `report_result`) | erweiterungen/83 | erweiterungen/83 |
| design-studio · `cli` | entfällt: Das Tor kennt den Aufrufer am Token | erweiterungen/83; agenten-zugriff/41 | erweiterungen/83 |
| inbox · `ports.inboxHttpServer` | die Werkzeuge der Inbox als Operationen `inbox.*` (agent-inbox/62 bis 64 ordnen sie ein) | agent-inbox/63; erweiterungen/84 | erweiterungen/84 |
| inbox · `mcpEndpoint` | entfällt mit dem eigenen Server | agenten-zugriff/41 | erweiterungen/84 |
| inbox · `settings` | entfällt: Den Schalter `mcpServerInbox` liest der Server `minimap` im Kern | app-rahmen/133; agenten-zugriff/41 | erweiterungen/84 |

`extensionDevelopment.*` und `studio.reportResult` sind Vorschläge dieser Fassung nach E146; kein Gruppenticket nennt sie. Dasselbe gilt für jede Kennung, die in den Tabellen neben einer Lücke steht.

### Lücken

Für diese Methoden gibt es weder einen Eintrag des Fenstervertrags noch ein Kriterium in einem Gruppenticket.

| Nr. | Was fehlt | Wer braucht es | Beleg am Code | Vorschlag | Ticket |
| --- | --- | --- | --- | --- | --- |
| L1 | Eine Arbeitskopie für die Dauer einer schreibenden Aktion belegen | git, pull-requests | `claimWriter(path, path, { kind: 'git', confirmGitWrite })` in `git/routes/git-writer.ts:60` | `sessions.claimFolder`, schreibend, antwortet mit einer Freigabe, die mit dem Bereich endet. sessions/71 reserviert je Session, nicht je Ordner. | neu: sessions/92 |
| L2 | Eine Session für Hintergrundarbeit leihen und ein Terminal übernehmen | inbox, studio-assistants | `withBackgroundLease` (`inbox/parts.ts:93`), `stopSession` mit `closeTerminal` und `forgetLocation` (`inbox/take-over.ts:22-30`), `isAttached` (`parts.ts:174`) | `sessions.lease` (leihen, endet mit dem Bereich) und `sessions.takeOver` (Terminal trennen, Prozess beenden, Liste auffrischen), beide schreibend. `pushNow`, `forgetLocation` und `schedulePush` fallen in den Handler. | neu: sessions/92 |
| L3 | Prozessbäume und Ort der Terminals lesen; einen Auftrag in die Eingabe einer Terminal-Session tippen | system-monitor; design-studio | `processTrees()`, `terminalToShow(id)`; `terminalForInput(id)`, `beginPrompt`, `endPrompt` (`studio-handoffs.ts:116-119`) | `sessions.processes` (lesender Strom, je Terminal Art, Prozesse und `PageRef`), `sessions.typePrompt` mit dem Merkmal „nur der Mensch“ (E92, E127) und der Tippsperre. design-studio/39 will den Weg `terminals.beginPrompt` behalten, erweiterungen/78 entfernt das Glied; die Operation löst beides. | neu: sessions/93 |
| L4 | Entscheidungen und Rückfragen der Autopilot-Läufe lesen und fortschreiben | inbox | `list`, `register`, `find`, `update` in `inbox/autopilot.ts`, `inbox/autopilot-asks.ts`; der Kern liest dieselben Bestände in `src/main/autopilot/deciding-sessions.ts` | `autopilots.decisions.list`, `autopilots.decisions.record`, `autopilots.questions.list`, `autopilots.questions.record` im Katalog des Kerns (E165) | neu: always-on-agents/35 |
| L5 | Aufbewahrung der Protokolle anmelden, gespeicherte Diffs aufräumen | harness-details | `logBusy`, `retainRunLogs`, `saveLinks` | `sessions.retainLogs` (meldet die Regel an) und `sessions.pruneLinks` (räumt gespeicherte Diffs auf), beide schreibend, neben `harnessDetails.storage` (sessions/88) | erweiterungen/76 (Kriterium vorhanden) |
| L6 | Laufzeiten und Wächter einer Umgebung lesen | design-studio | `studioInventory(root)`; im Fenstervertrag nur die eigene Route `studio.inventory` (design-studio/33) | `app.inventory`, lesend, Stufe `see` | erweiterungen/85 (Kriterium neu) |
| L7 | Prüfnotiz und Inbox-Chat verknüpfen | inbox | `reviewProfile.links`, `saveLink`, `documents.journals` | `workflow.reviewLinks` (lesend) und `workflow.linkReview` (schreibend) neben `workflow.reviewNotes` | erweiterungen/81 (Kriterium vorhanden) |
| L8 | Ob „Vorbereiten“ Befehle aus dem Repo ausführen darf | git | `setupPolicy` in `src/main/ipc/routes/setup-policy.ts:7-16`: Richtlinie für Stamm und Ordner, dazu der Anbieter | Die Prüfung wandert hinter `git.prepareWorktree`; Git liest sie nicht mehr selbst. | erweiterungen/80 (Kriterium vorhanden, berichtigt) |
| L9 | Einzelne lesende Felder: Kennung eines Worktrees (`git.checkout.idOfWorktree`), Art eines Eintrags (`gitFiles.kind`), `trackedInbox`, `tip`, `projectId`, `providers.agent(id)`, Anmeldestand (`authStatus`), `hold` und `stopIn` am Konto | worktrees, inbox, pull-requests, git | Spalte „Genutzte Methoden“ in Abschnitt 1 | Felder der genannten lesenden Operationen (`git.watchWorktrees`, `providers.targets`, `providers.preferences`, `workContexts.read`), keine neuen Operationen | erweiterungen/58, 80, 81 (je ein Kriterium) |
| L10 | Zwei Operationen zwischen Erweiterungen ohne Kennung: die Entscheidung einer Interaktionsseite, die Session eines Prototyps | inbox, interactions | `contributions` (`workflowDecisions`), `studioProfile` | `interactions.decision` und `studio.sessionOf`, beide lesend | erweiterungen/84, erweiterungen/83 (Kriterium vorhanden) |

Die erste Prüfung nannte zwei Lücken beim Namen. Das Leihen ist L2. `prompts.texts` ist keine Lücke mehr: Der zweite Schnitt baut sie in app-rahmen/128, und `viewTexts` (`src/shared/prompts/text-of.ts:42-49`) liefert dasselbe wie `prompts.filled` heute: Beide nehmen die Abweichung des Nutzers, sonst die Vorgabe (`promptTextViews` und `effectivePromptText` in `src/shared/prompts/prompt-file.ts:81-116`), und setzen die Bausteine mit `withBlocks` ein.

### Blocker, die fehlten

| Ticket | Fehlte | Warum |
| --- | --- | --- |
| erweiterungen/58 | sessions/92 (neu), sessions/81, sessions/88 | `claimWriter` und die Ordner der Sessions in `pull-requests` |
| erweiterungen/57 | agenten-zugriff/54 | Der Anfragekontext nimmt Aufrufer und Umgebung aus dem Auflöser |
| erweiterungen/71 | erweiterungen/67, agenten-zugriff/48, workflow-board/71 | Worktree als Wurzel statt `folderAt`; Vorlagen über `workflow.templates` |
| erweiterungen/74 | agenten-zugriff/48 | das Feld `calls` |
| erweiterungen/76 | sessions/92 (neu) | `claimWriter` in `git` |
| erweiterungen/78 | sessions/92 und sessions/93 (neu), design-studio/39 | Leihen, Prozessbäume, Tippen |
| erweiterungen/79 | sessions/92 (neu) | Leihen im Bündel `assistants` |
| erweiterungen/80 | git/18 | die Prüfung für „Vorbereiten“ hinter `git.prepareWorktree` (L8) |
| erweiterungen/81 | always-on-agents/35 (neu), erweiterungen/40, git/14, git/19, agenten-zugriff/42 | Bücher des Autopiloten, `prProfile`, Ereignis `pull-requests.changed` |
| erweiterungen/82 | app-rahmen/122, app-rahmen/140 | Entwicklungsordner als Einstellung |
| erweiterungen/84 | app-rahmen/133 | Schalter `mcpServerInbox` |
| erweiterungen/85 | (app-rahmen/127 entfällt) | `environments.recent` und das Inventar sind lesend (app-rahmen/126); app-rahmen/127 sind Operationen nur für den Menschen, die keiner der drei Einträge ruft |

Befund 11 nannte `app-rahmen/122` gegen `127`: `app-rahmen/122` (die Operationen der Einstellungen) braucht nur erweiterungen/82, `app-rahmen/127` keines der Tickets des Schritts 10.

## 10 · Zwei Zeilen nach E161

**Das Studio tippt nur für Aufträge, die `owner` eingereiht hat.**

- Heute: Die Warteschlange (`src/main/studio/handoff-queue.ts:168-178`) prüft je Takt, ob die Session frei ist, und tippt den Verweis mit `terminal.write(prompt)` und `terminal.write('\r')`. Aufträge entstehen nur aus dem Fenster: `send` und `apply` in `design-studio/studio-handoffs.ts:150-158` sind die einzigen Aufrufer von `queue.send`.
- Nach E127 geht „Auftrag anlegen“ künftig auch mit `control`, also auch von einem Agenten. Getippt wird nach E92 nur für das Fenster und ein Gerät mit `control`.
- `HandoffRecord` (`src/shared/studio/handoff.ts:45`) hat kein Feld für den Aufrufer. Es bekommt eines: `queuedBy?: { kind: CallerKind; id: string }`, geschrieben beim Einreihen der Zustellung, im Journal gespeichert und nach einem Neustart gelesen (E161).
- Der Takt ruft `sessions.typePrompt` (L3) mit dem gespeicherten Aufrufer. Das Tor nimmt den Aufruf nur für `owner` an. Ein Auftrag eines anderen Aufrufers bleibt im Journal, bis der Mensch ihn im Fenster zustellt (`studioHandoffs.deliver`).
- Ein Auftrag ohne das Feld stammt aus der Zeit, in der nur das Fenster einreihen konnte, und gilt als von `owner` eingereiht.
- Baut: design-studio/39 (das Feld und die Regel), sessions/93 (die Operation), erweiterungen/78 (das Glied fällt).

**`opener.recentEnvironments()` läuft mit dem Aufrufer des Starts.**

- Heute: `placesOf` (`interactions/parts.ts:121-127`) nimmt die offenen Umgebungen und die zuletzt geöffneten als Kandidaten. `environmentOfRun(cwd, places(), platform)` (`parts.ts:224`, `src/main/interaction-mcp/environment-of.ts:23`) ordnet damit einen Arbeitsordner einer Umgebung zu. Gerufen wird das an zwei Stellen: beim Start einer Session (`src/main/interaction-mcp/launch.ts:66`) und beim Abgleich der Werkzeuge einer Session (`src/main/interaction-mcp/session-tool.ts:101,133`).
- Beim Start gibt es eine Anfrage: Der Handler ruft `environments.recent` (app-rahmen/126) mit dem Aufrufer des Starts (E161). Trägt der Aufrufer seine Umgebung selbst, braucht es die Kandidaten nicht.
- Der Abgleich hat keinen Aufrufer und läuft als `plugin` mit der Kennung der Erweiterung (E161). `environments.recent` ist lesend und für `plugin` erreichbar, sobald `interactions` sie unter `calls` nennt.
- Wer die zwei Stellen auslöst, habe ich nur bis zu diesen Zeilen verfolgt, nicht bis zur Route.
- Baut: erweiterungen/85.

## Offene Fragen an den Nutzer

| Nr. | Frage | Geprüfte Tatsache | Empfehlung |
| --- | --- | --- | --- |
| 1 | Bekommen Nutzer-Plugins über `services` überhaupt etwas über die API v1 hinaus? | E137 nennt `settings` und `platform` „für beide gleich“. E163 begrenzt die geteilten Dienste auf die Fläche der API v1; `settings.watch` und `platform.id` stehen weder in der API v1 (`src/shared/extension-api/api.ts`) noch in der Liste dessen, was E163 dem Kern vorbehält. | Ja, genau diese zwei: Beide lesen nur, was die Erweiterung ohnehin erreicht. `system` bleibt ganz beim Kern. |
| 2 | Ist `events.publish` ein zwölfter Dienst? | E128 nennt `publish` einen Host-Dienst, E137 zählt elf ohne ihn. Das Manifest hat schon das Feld `events` (`manifest.ts:146-213`), der Host prüft Kennung und Manifest. | Nein. `publish` bleibt Teil der Grundfläche und hängt am Feld `events`, wie `intercept` an `intercepts`. |
| 3 | Gilt die Sperre am Dienst `files` in der Breite von `guards.ts` oder nur für die drei Namen aus E163? | `guards.ts` sperrt auch `.claude-plugin`, `claude.local.md`, `.minimap/extensions` und `.minimap/extension-settings`. In den Haupt-Teilen der Kern-Erweiterungen schreibt heute nichts dorthin. `src/shared/interactions/document-target.ts:37-62` führt für Dokumente der Interaktionen eine eigene, breitere Sperrliste (auch `.codex/`, `.gemini/`). | Die Breite von `guards.ts`, für alle. Die zwei Listen zu einer zu machen, ist ein eigenes kleines Ticket und kein Teil dieses Entwurfs. |
| 4 | Wo liegt der Handler einer Operation, deren Präfix eine bestehende Kern-Erweiterung ist, deren Fachcode aber im Kern liegt? | `scripts/quality/plugin-removal.json` führt unter `src/main` außerhalb von `ipc/plugins` nur `src/main/studio-assistants` und `src/main/system-monitor` als eigene Ordner. `src/main/git`, `src/main/pull-requests`, `src/main/agent-inbox`, `src/main/studio` und `src/main/interaction-mcp` sind Kern. Sechs Zeilen der Tabelle in Abschnitt 9 tragen deshalb „Handler“. | Der Handler liegt beim Fachcode, also im Kern, solange der Ordner nicht der Erweiterung gehört. Dann erreicht er die Ports aus E165 ohne Umweg, und der Haupt-Teil hält nur, was ihm gehört. Den Umzug eines Ordners in eine Erweiterung entscheidet kern-und-ports/08 für Git; für die anderen gibt es kein Ticket. |
| 5 | Soll der Entwicklungsordner eine Einstellung der Schicht sein, die der Handler der Erweiterung mit dem Aufrufer `owner` setzt? | E88 zählt den Entwicklungsmodus zu den Einstellungen, die Rechte tragen; app-rahmen/140 zieht `extension-development.json` in die Schicht. Die Fähigkeit `trust-exemption` (`src/shared/capabilities/trust-exemption.ts`) hat nur die Abfragen `covers` und `folder`, keinen Meldeweg. | Ja. Der Lader beobachtet die Einstellung; die Fähigkeit bleibt, wie sie ist, und kein neues Signal entsteht. |
| 6 | Bekommt der Katalog eine Operation, die für `owner` in ein Terminal tippt (`sessions.typePrompt`)? | E92: In eine Terminal-Session schreiben nur das Fenster und ein Gerät mit `control`; für Agenten gilt ADR `0034`. E117: Die 17 Einträge von Terminal und Shell bleiben beim Fenster. Das Studio tippt heute im Hauptprozess, im Takt seiner Warteschlange (`src/main/studio/handoff-queue.ts:168-178`), nicht im Fenster. E177: Der Kern hält künftig die PTY, und eine Terminal-Session überlebt das Schließen ihres Fensters. | Ja, mit dem Merkmal „nur der Mensch“ und der Tippsperre. Sonst müsste das Zustellen ganz ins Fenster wandern, und ein Auftrag bliebe liegen, solange kein Fenster offen ist. |

## Befunde der ersten Prüfung

| Nr. | Stufe | Stand | Wodurch |
| --- | --- | --- | --- |
| 1 | P0 | erledigt | E162 und E183 (Feld `calls`); Regel für das Manifest in Abschnitt 3; agenten-zugriff/48 baut es |
| 2 | P0 | erledigt, bis auf Frage 6 | E161; Abschnitt 10 mit dem Feld `queuedBy` am Auftrag und der Operation `sessions.typePrompt` (L3) |
| 3 | P1 | erledigt | E165; fünf Zeilen in Abschnitt 1 mit Ziel „Operation“, `profile` nur noch vier Einträge |
| 4 | P1 | erledigt | eigener Port `ports.gitHost` in Abschnitt 3 (`platform`); erweiterungen/66 baut ihn |
| 5 | P1 | erledigt | `RequestContext` mit `caller`, `page`, `current()` und `call`, `windows.environmentOf(page)`; Tabelle der sieben Aufrufstellen |
| 6 | P1 | erledigt | Typ `Root` mit Feldern, Lebensdauer und Neustart; keine vierte Wurzel (Vorlagen über `workflow.templates`); `folderAt` berichtigt |
| 7 | P1 | erledigt | E163; je geteiltem Dienst zwei Spalten in der Zusammenfassung, Tabelle „Zwei Breiten“ für `files` |
| 8 | P1 | erledigt | E164; Regel für das Manifest in Abschnitt 3; erweiterungen/74 |
| 9 | P1 | offen | Betrifft den Plan (L5, Abschnitt „Plugin-Modell“, Zeile zu ADR `0021`), den diese Fassung nicht anfasst; die Sätze stehen im Bericht an den Auftraggeber |
| 10 | P1 | erledigt, bis auf Frage 2 | Tabelle „Die API v1 im Dienstmodell“ und Regel für das Manifest; offen ist nur, ob `publish` ein Dienst heißt |
| 11 | P1 | erledigt | Abschnitt 9: Kennung und Ticket je Eintrag, zehn Lücken mit Ticket, fehlende Blocker; drei neue Tickets (sessions/92, sessions/93, always-on-agents/35) |
| 12 | P1 | zum Teil | Signatur von `guests` und Verbleib von `InteractionStore` in Abschnitt 3. Der Abschnitt „Plugin-Modell“ des Plans steht weiter auf dem alten Stand; die Sätze stehen im Bericht. |
| 13 | P1 | erledigt | E166; erweiterungen/59 hängt nicht mehr an 38 |
| 14 | P1 | erledigt | Tickets erweiterungen/62 bis 93 aus dem zweiten Schnitt; Kriterien nach E161 bis E166, E182 und E183 berichtigt; erweiterungen/59 hat ein Kriterium zu E140 |
| 15 | P2 | erledigt | Abschnitt 3, „Eigene Ports“: `context.ports`, Nachfolge-Regel, „entfernt“ statt „leer“. Den Weg bringt erweiterungen/57, damit die neuen Ports aus 66, 68 und 73 nie Einträge der Liste werden; erweiterungen/93 zieht die sieben alten um. |
| 16 | P2 | erledigt, bis auf Frage 5 | Ziel geändert: kein Signal an der Fähigkeit, der Lader beobachtet die Einstellung; zwei Einträge wandern von „Fähigkeit“ zu „Operation“ |
| 17 | P2 | erledigt, bis auf Frage 5 | E165 und E88: `extensionProfile` bleibt Port des Kerns, der Entwicklungsordner ist eine Einstellung, die nur `owner` setzt |
| 18 | P2 | offen | Die Wörter je Dienst und Operation sind nicht entworfen; erweiterungen/74 legt sie an (Kriterium mit Live-Prüfung in beiden Sprachen). Grund: Die Texte brauchen den Katalog der Operationen, den es noch nicht gibt. |
| 19 | P2 | erledigt | Ein Eigentümer: der Bereich Git (`src/main/git/worktree-holds.ts`, eine Instanz in `src/main/ipc/routes/all.ts:115`); beide Einträge fallen in erweiterungen/58 |
| 20 | P2 | erledigt | Abschnitt 4: erweiterungen/86 wartet auf Ticket 13 von Pull Request #357 (E147) und baut nur die zwei Plätze aus E139 |
| 21 | P2 | offen | erweiterungen/57 bleibt der Pilot mit `canvas`. Ein Spike davor ist nicht geschnitten: `canvas` braucht nur `files`, `log` und den Anfragekontext, also genau die Teile, die Befund 5 und 6 betreffen. Ob das als Probe reicht, entscheidet die zweite Prüfung. |

## Was ich nicht vollständig gelesen habe

- **Aufrufstellen der Erweiterungen:** Die Spalte „Genutzte Methoden“ stammt für interactions, inbox, design-studio, studio-assistants, git, worktrees und pull-requests aus den Berichten lesender Unteragenten der ersten Fassung. Selbst gelesen und in dieser Fassung berichtigt sind die Stellen, die Abschnitt 3, 9 und 10 mit Zeile nennen.
- **Abschnitt 9:** Die Zuordnung Methode zu Kennung stammt aus dem Bericht eines Unteragenten. Geprüft habe ich, dass jede genannte Kennung im genannten Gruppenticket steht, nicht, dass die Antwort der Operation jedes Feld trägt, das die Erweiterung liest (das ist L9).
- **Nicht verfolgt:** die Interna der Adapter; welche Methoden von `internals.cli` und `internals.files` unter `src/main/git/*` genutzt werden; die Aufrufer der Fähigkeiten `message-delivery` und `review-threads`; `policy.turns` im Einzelnen; die einzelnen Operationen von `InteractionStore`; wie der eigene Port `inboxHost` Stämme in `inbox-roots` bindet.
- **Sperre am Dienst `files`:** gesucht mit `grep` nach den Namen, nicht jeder Schreibweg verfolgt; ein Pfad, der zur Laufzeit zusammengesetzt wird, fiele dabei nicht auf.
- **Pull Request #351:** `src/shared/plugins/define.ts` auf `origin/feature/ein-server-minimap` (Feld `operations`, E183) habe ich nicht gelesen.
- **Nur in Auszügen gelesen:** `src/shared/extension-api/manifest.ts`, `api.ts`; ADR `0047` (Kopf und Entscheidung); der Plan `zielarchitektur.md` (Abschnitte „Ein Tor, ein Rechtemodell“ und „Plugin-Modell“, die Zeilen der genannten Entscheidungen, die Tabelle der Tickets), nicht der ganze Text. Von E172 bis E188 habe ich die Zeilen der Tabelle gelesen.
- **Tickets anderer Bereiche:** je Gruppenticket nur die Zeile „Einträge“, nicht die Kriterien.
- **Nicht geprüft:** ob die Dateien der vier Profil-Dokumente sich ohne Migration unter den Dienst `profile` legen lassen. `git.setupApproval` (git/12) trägt L8 nicht: Die Route liefert die Befehle der Freigabe (`routes/git.ts:162-166`), nicht das Ja oder Nein.
