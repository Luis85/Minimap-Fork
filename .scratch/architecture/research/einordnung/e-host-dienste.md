# Einordnung E: Host-Dienste und die 122 Einträge der Erlaubnisliste

Stand: 24. Dezember 2026, Worktree `feature-zielarchitektur-umbau-tickets` auf `94bcb55c0`. Nur gelesen, nichts geändert. Vorarbeit für erweiterungen/56 („Entwurf der Host-Dienste“), 57, 58 und 59 (Schritt 10 des Plans `.scratch/architecture/specs/zielarchitektur.md`, A10).

## Zusammenfassung

### Zahlen je Ziel

Die Liste `ALLOWED` in `tests/lint/core-glieder-erlaubt.ts` hat 122 Einträge in 11 Kern-Erweiterungen (`git-control-center`, `github-control-center` und `diagrams` stehen mit leerer Liste darin). Ein Skript hat geprüft, dass jeder Eintrag in der Tabelle unter Abschnitt 1 genau einmal steht und die Ziele sich zu 122 summieren.

| Ziel | Einträge | Was das heißt |
| --- | --- | --- |
| Host-Dienst | 62 | Technik ohne fachlichen Zustand; die Erweiterung fordert den Dienst im Manifest an |
| Operation eines Bereichs im Katalog | 41 | Der Zustand gehört einem anderen Bereich; die Erweiterung ruft dessen Operation durch das Tor (Art `plugin`) |
| Eigene Operation, das Glied entfällt | 7 | Eigener MCP-Server, Pipe oder Schalter der Erweiterung; mit dem einen Server `minimap` (ADR 0047) werden daraus Operationen der Erweiterung, und das Glied braucht niemand mehr |
| Eigener Port der Erweiterung | 7 | Bleibt unter `ports.*` (`Parts.ports`); nur diese Erweiterung braucht den Adapter |
| Fähigkeit (bestehender Katalog) | 3 | Der Kern fragt die Erweiterung, nicht umgekehrt |
| Entfällt sofort | 2 | Toter Pfad in `git` |
| Bleibt | 0 | Kein Eintrag muss mit Begründung in der Liste bleiben |

In den fünf Zielen der Aufgabe gezählt: **Operation 48** (41 fremde und 7 eigene), **Host-Dienst 62**, **Fähigkeit 3**, **eigener Port 7**, **bleibt 0**; 2 Einträge entfallen ersatzlos.

Die 62 unter „Host-Dienst“ sind nicht alle ein Dienst für jeden:

- 13 brauchen nach diesem Vorschlag gar keinen Dienst: 12 sind reiner Anfragekontext, 1 ist der Grund des Endes. Das gilt nur, wenn Frage 1 mit Ja beantwortet wird; sonst sind es 13 Einträge eines Dienstes `windows`.
- 8 landen in Diensten nur für den Kern (`appFiles` 4, `attention` 2, `pty` 1, `guests` 1). In den Worten von Ticket 38 ist das „bleibt Kern“: Die Liste wird leer, aber eine Nutzer-Erweiterung bekommt diese Dinge nicht.
- 41 landen in Diensten, die Kern- und Nutzer-Erweiterungen gleich bekommen (`files` 10, `profile` 9, `log` 5, `platform` 5, `system` 5, `windows` 5, `settings` 2); bei `system` und `windows` mit je einer Methode nur für den Kern.

Je Erweiterung (Host-Dienst / Operation / eigene Operation / eigener Port / Fähigkeit / entfällt):

| Erweiterung | Einträge | Host-Dienst | Operation | eigene Operation | eigener Port | Fähigkeit | entfällt |
| --- | --- | --- | --- | --- | --- | --- | --- |
| harness-details | 3 | 2 | 1 | | | | |
| git | 16 | 6 | 8 | | | | 2 |
| system-monitor | 6 | 3 | 1 | | 2 | | |
| canvas | 5 | 5 | | | | | |
| worktrees | 6 | 2 | 4 | | | | |
| extension-development | 11 | 7 | | 2 | | 2 | |
| design-studio | 17 | 10 | 3 | 2 | 1 | 1 | |
| studio-assistants | 4 | 3 | 1 | | | | |
| inbox | 30 | 12 | 13 | 3 | 2 | | |
| interactions | 13 | 9 | 4 | | | | |
| pull-requests | 11 | 3 | 6 | | 2 | | |
| **Summe** | **122** | **62** | **41** | **7** | **7** | **3** | **2** |

Dazu kommt Fläche, die die Liste nicht sieht (Abschnitt 8): neun Ports der Interaktionen, die Hintertür `bindGit(internals)`, `openMonitor`, das Bündel `assistants` mit zehn Teilen unter einem Eintrag und direkte Importe von Kern-Modulen. Eine leere Liste hieße heute noch nicht, dass A10 erfüllt ist.

### Der vorgeschlagene Satz Host-Dienste

Elf neue Dienste, als zwölfter `workflows.intercept`, den es schon gibt, und zwei Dinge, die jede Erweiterung ohne Anforderung bekommt (Anfragekontext, Grund des Endes). Die Spalte „Einträge“ zählt, wie viele der 62 der Dienst ablöst.

| Dienst | Ein Satz | Einträge | Erweiterungen | Nutzer-Erweiterung heute (API v1) | Empfehlung für Nutzer-Erweiterungen |
| --- | --- | --- | --- | --- | --- |
| Anfragekontext (kein Dienst) | Jeder Handler bekommt Ordner und Bereich des Aufrufers: `environment` und `scope`. | 12 (ganz) + 5 (zum Teil) | alle 11 | `environment.active()`; kein Bereich je Fenster | ja, ohne Anforderung |
| `windows` | Fenster einer Umgebung nennen, das Fenster mit Fokus, sichtbar ja oder nein, ein Fenster nach vorn holen. | dieselben 5 (Rest von `registry`) | git, system-monitor, design-studio, inbox, interactions | nichts | lesend ja, `focus` nein |
| `files` | Dateien einer Wurzel lesen, mit erwarteter Fassung schreiben, anlegen, entfernen, beobachten, Bildadressen ausstellen. | 10 | canvas, extension-development, design-studio, studio-assistants, inbox, interactions, pull-requests | `files.read`, `update`, `follow`, `poll`: nur Text, nur offene Ordner, gesperrte Pfade | ja, in den Grenzen von heute |
| `appFiles` | Pfade in den App-Daten und im App-Ordner nennen, sagen ob die App paketiert läuft. | 4 | extension-development, design-studio, inbox, interactions | `data.loadData`/`saveData` (eine Datei, 1 MB), keine Pfade | nein; `data` bleibt |
| `profile` | Eigene Dokumente der Erweiterung im Profil, je App oder je Ordner, mit Schema gelesen. | 9 | git, extension-development, design-studio, studio-assistants, inbox (3), interactions, pull-requests | `data` (ein Dokument) | ja, eigener Namensraum |
| `settings` | Eigene Einstellungen lesen, setzen, beobachten (`get`, `set`, `watch`). | 2 | harness-details, interactions | `settings.get`, `set`; kein `watch` | ja, `watch` kommt dazu |
| `log` | Einen Fehler mit Vorgang ins Protokoll schreiben. | 5 | system-monitor, canvas, design-studio, inbox, interactions | `logger.error`, `warn`, `info`, `debug` | ja, wie heute |
| `platform` | Die Kennung der Plattform, aus der die Pfadregeln folgen. | 5 | git, extension-development, design-studio, inbox, interactions | nichts (Node kennt `process.platform`) | ja, harmlos |
| `system` | Dialoge des Systems (Meldung, Ordner, Datei, Speichern) und einen Pfad im System öffnen. | 5 | git, worktrees, extension-development, design-studio, interactions | nichts | Dialoge ja, `openPath` nein |
| `pty` | Ein Programm im PTY starten und seine Ein- und Ausgabe führen. | 1 | git | „nicht in v1“ | nein |
| `guests` | Gast-Ansichten (eingebettete Browser) anmelden und steuern. | 1 | design-studio (Interaktionen über eigenen Port) | nichts | nein |
| `attention` | Systemhinweis, Tray neu zeichnen, Wartendes an Titel und Dock melden. | 2 (+ Teil von `registry`) | inbox | `status.set(wort)`; Benachrichtigungen „nicht in v1“ | vorerst nein |
| Grund des Endes (kein Dienst) | Der Bereich der Erweiterung sagt, ob er wegen Abschalten oder Beenden endet. | 1 | extension-development | `deactivate()` ohne Grund | ja, ohne Anforderung |
| `workflows.intercept` | In Lauf oder Aufgabe eines Workflows eingreifen; steht schon im Kontext, wird vom Import zum Dienst. | 0 (außerhalb der Liste) | heute keine Kern-Erweiterung (keine erklärt `intercepts`) | `workflows.intercept`, Manifest `intercepts`, Freigabe je Lauf | ja, wie heute (ADR 0040) |

Signaturen stehen in Abschnitt 3.

### Entscheidungen für den Menschen

Jede Frage mit Empfehlung. Die Reihenfolge folgt der Wirkung auf den Schnitt.

1. **Gehören Ordner und Bereich des Aufrufers in den Aufruf statt in einen Dienst?** `registry.environmentOf(sender)` steht in allen 11 Erweiterungen, `scopes.scopeOf(sender)` in 6; zusammen 17 Einträge, 12 davon brauchen nichts anderes. **Empfehlung: ja.** Der Host reicht jedem Handler `{ environment, scope }`; das ist derselbe Kontext, den das Tor für die Art `plugin` ohnehin bildet. Der Dienst `windows` bleibt dann klein und nur für fünf Erweiterungen.
2. **Wie bekommt eine Nutzer-Erweiterung einen Dienst: durch das Vertrauen in die Erweiterung oder durch eine eigene Freigabe je Dienst?** Ticket 57 verlangt „erst nach der Freigabe des Nutzers“. Heute gibt es kein Recht je Dienst: Vertrauen gilt je Ordner und Inhalts-Hash (`extension-trust.json`), nur Eingriffe in Workflows haben eine Freigabe je Lauf (ADR 0040). **Empfehlung: Das Manifest nennt `services`, die Vertrauensfrage und die Liste der Erweiterungen zeigen sie, und das Vertrauen deckt sie.** Ein geändertes Manifest ändert den Hash und fragt neu. Das passt zu E86 (vertrauen heißt Besitzerrechte geben) und zu „Gurte, keine Grenze“: Der Haupt-Teil einer Nutzer-Erweiterung läuft mit Node und erreicht `node:fs` ohnehin. Eine Freigabe je Dienst wäre eine Grenze, die es nicht gibt.
3. **Welche Dienste bekommt eine Nutzer-Erweiterung nie?** **Empfehlung: `pty`, `guests`, `appFiles`, `attention`, `system.openPath` und `windows.focus` nur für Kern-Erweiterungen**; das Manifest einer Nutzer-Erweiterung, das sie nennt, lädt nicht. Begründung in Abschnitt 3. `files`, `profile`, `settings`, `log`, `platform`, `windows` lesend und die Dialoge aus `system` bekommen beide gleich.
4. **Welche Wurzeln darf `files` ansprechen?** Kern-Erweiterungen lesen und schreiben heute auch in Worktrees von Sessions (design-studio, pull-requests), in einem gewählten Ordner, der keine Umgebung ist (extension-development), in einer Datei aus dem Dateidialog (`readTextAt`, design-studio) und im Nutzerdatenordner (inbox, Vorlagen). **Empfehlung: Eine Wurzel ist ein Wert, den der Host ausstellt**, nie ein freier Pfad: die Umgebung des Aufrufers, ihre Worktrees (über eine Operation von Git), die Antwort eines Dialogs aus `system` und ein Ordner aus `appFiles`. Für Nutzer-Erweiterungen bleiben offene Ordner mit den gesperrten Pfaden von heute.
5. **Bekommt jede Erweiterung einen Profilspeicher, oder bleiben die neun getypten Profil-Ports im Kern?** Neun Einträge sind Dokumente, die nur ihre Erweiterung liest und schreibt. **Empfehlung: ein Dienst `profile`** mit Dokumenten im Namensraum der Erweiterung; die Dateien bleiben, wo sie liegen (eine Tabelle Name zu Pfad im Host). Liest eine fremde Erweiterung mit, wird das eine Operation des Eigentümers: `reviewProfile` (inbox liest Prüfnotizen des Workflows) und `studioProfile` (interactions liest die Zuordnung des Studios).
6. **Startet Git seine sichtbaren Läufe weiter selbst im PTY, oder über eine Operation des Plugins Terminal?** **Empfehlung: Dienst `pty` nur für den Kern, jetzt.** Git ist ein festes Kern-Plugin; eine Operation „Programm sichtbar ausführen“ wäre für jeden Aufrufer mit `control` eine neue Fläche und widerspräche E92. Ein späterer Umzug bleibt möglich.
7. **Was wird aus den Beiträgen zwischen Inbox und Interaktionen?** Der Behälter `contributions` trägt eine Abhängigkeit in beide Richtungen (`handoverInbox` und `decisionWaits` von der Inbox, `workflowDecisions` und `interactionSessions` von den Interaktionen). **Empfehlung:** `handoverInbox` wird eine Operation der Inbox (Empfänger lesen, zustellen); `workflowDecisions` eine lesende Operation der Interaktionen; `decisionWaits` ein Ereignis der Interaktionen, das die Inbox abonniert; `interactionSessions.wake` geht in der bestehenden Fähigkeit `session-tools` auf, die die Inbox schon vor jedem Wecken fragt.
8. **Werden die drei Slots mit einem Zweck Fähigkeiten oder Operationen?** **Empfehlung:** `studioFrame` wird eine Fähigkeit des Fensters `design-studio.frame` (Regel „einer“); `openQuestion` eine Operation der Inbox, die das Fenster ausführt (`inbox.question.show`); `askAutopilotQuestion` eine Fähigkeit im Hauptprozess `autopilot-questions` (Regel „einer“, bietet die Inbox, fragt der Autopilot). Begründung in Abschnitt 4.
9. **Dürfen die Listen der Kern-Erweiterungen erzeugt werden?** Der Plan will einen Ordner statt drei Teile und vier Listeneinträge. **Empfehlung: ein erzeugtes, eingechecktes Verzeichnis je Prozess** (`npm run plugins:build`, ein Lint-Test vergleicht, wie bei `diagrams.mjs`), weil `satisfies MainPartsById<…>` und drei Bundler statische Importe brauchen; `import.meta.glob` gäbe die Typprüfung der Reihenfolge und Vollständigkeit auf. Die Reihenfolge (Rang der Interceptors, Reihenfolge im Fenster) steht dann als Zahl in den Daten der Erweiterung.
10. **Zählt die Fläche außerhalb der Liste zu Ticket 59?** **Empfehlung: ja, als eigene Kriterien:** Die Lint-Regel löst auch importierte Schnittstellen auf (dann erscheinen die neun Ports der Interaktionen), Argumente von Haupt-Teilen (`bindGit(internals)`, `openMonitor`) werden eigene Ports, und eine Grenze in fallow verbietet einem Haupt-Teil jeden Import aus `src/main` außer Plugin-API und eigenen Ordnern. Sonst ist die Liste leer und die Kopplung bleibt.
11. **Dürfen die zwei toten Einträge von Git sofort weg?** `terminals` und `sessions` erreicht in `git` nur ein Rückfall, den der Zusammenbau nie nimmt. **Empfehlung: ja, als erstes kleines Ticket**, zusammen mit der Korrektur von `docs/erweiterungs-api.md:281` (der Satz „ein eigenes Recht gibt es nicht“ widerspricht ADR 0040 und dem Code).

### Vorschlag für den Schnitt in Bautickets

Der Schnitt verfeinert 57, 58 und 59, statt neben ihnen zu zählen. Jedes Ticket ist auf eine Session ausgelegt: höchstens rund 15 Einträge oder ein neuer Mechanismus mit einem Piloten. Die Zahlen in Klammern sind Einträge der Liste.

**Vorab, ohne Blocker**

- **V1 · Liste ehrlich machen (2 raus, 9 sichtbar).** `git`: `terminals`, `sessions` und den toten Rückfall in `routes/git.ts` streichen. Lint-Regel: Schnittstellen aus importierten Dateien auflösen; die neun Ports der Interaktionen kommen mit Begründung in die Liste (Zähler danach 129). Satz in `docs/erweiterungs-api.md:281` berichtigen.

**57 · Host-Dienste bauen (62)**, nach 56 und workflow-board/68

- **57a · Mechanismus und Pilot `canvas` (5).** `services` in den Daten der Erweiterung, der Host reicht nur Angefordertes; Anfragekontext `{ environment, scope }`; Dienste `files` (mit `watch` und `imageUrl`) und `log`. `canvas` hat danach eine leere Liste und kein `Core`. Probe: `npm run probe:remove -- canvas`.
- **57b · `windows`, `platform`, `system`, `settings`, `appFiles`, Grund des Endes; sieben kleinere Erweiterungen (21).** harness-details (2: `settings`, `registry`), system-monitor (3: `registry`, `scopes`, `log`), worktrees (2: `registry`, `system`), git (4: `registry`, `system`, `scopes`, `platform`), studio-assistants (2: `files`, `registry`), pull-requests (2: `files`, `registry`), extension-development (6: `appFiles`, `files`, `platform`, `registry`, `system`, `quitting`). Teilbar in „Dienste mit harness-details, system-monitor, worktrees“ und „git, studio-assistants, pull-requests, extension-development“.
- **57c · `profile` (9).** git `reviewProfile`, extension-development `extensionProfile`, design-studio `studioProfile`, studio-assistants `research`, inbox `inboxProfile`, `autopilotDecisions`, `autopilotQuestions`, interactions `interactionProfile`, pull-requests `prProfile`. Davor erweiterungen/40 entscheiden (Port `autopilotQuestions` prüfen oder entfernen).
- **57d · design-studio, Technik (9).** `appFiles`, `files`, `watcher`, `registry`, `log`, `platform`, `scopes`, `system`, `guests` (Dienst `guests` nur Kern).
- **57e · inbox, Technik (9).** `appFiles`, `files`, `watcher`, `log`, `platform`, `registry`, `scopes`, `tray`, `ports.systemNotice` (Dienst `attention` nur Kern).
- **57f · interactions, Technik (8).** `platform`, `appFiles`, `log`, `registry`, `scopes`, `settings`, `files`, `system`; dazu die neun Ports aus `parts.ts`, die als eigene Ports bleiben und in `ports` angemeldet werden.
- **57g · `pty` für Git (1) und die Hintertür.** Dienst `pty` nur Kern; `bindGit(internals)` wird zu eigenen Ports von Git (`ports.gitCli`, `ports.gitFiles`); `openMonitor` wird ein eigener Port des System-Monitors.
- **57h · Nutzer-Seite.** `services` im Manifest von API v1, Vertrauensfrage und Liste zeigen sie, Kern-Dienste werden für Nutzer-Erweiterungen abgewiesen, `settings.watch`, `profile`, Typen in `packages/extension-api`, `docs/erweiterungs-api.md`, `docs/breaking-changes.md`. Hängt an Frage 2 und 3.
- **57i · Interceptors als Dienst.** `Interceptors` wandert als Port in den Plugin-Host, `workflows` liefert den Adapter; die Ausnahme `plugin-host → workflows` in `.fallowrc.main.jsonc` fällt. Unabhängig von den übrigen.

**58 · Fachliches über den Katalog (41 + 7 + 3)**, nach 56, agenten-zugriff/48 und dem schreibenden Ticket des jeweiligen Bereichs

- **58a · Git und Worktrees (8)**, nach git/09: worktrees `worktrees`, `worktreeHolds`, `git`, `gitFiles`; inbox `gitFiles`, `git`; interactions `worktrees`; pull-requests `git`.
- **58b · Sessions und Terminal (12)**, nach sessions/73, dazu sessions/71 (ein Schreiber je Session) und agent-harness/11 (`send`, `steer`, `interrupt`), die in den Blockern von 58 fehlen: harness-details `nativeSessions`; git `nativeSessions`, `list`, `worktreeHolds`; system-monitor `terminals`; design-studio `list`, `terminals`; studio-assistants `assistants` (das Bündel auflösen); inbox `agentProvider`, `terminals`, `sessionTools`, `list`. Die vier der Inbox sind der schwerste Teil; wenn nötig als 58b2 abtrennen.
- **58c · Anbieter, Konten, Prompts (8)**: git `setupAllowed`, `unattendedAccount`, `claudeCalls`, `prompts`; inbox `policy`, `providers`, `unattendedAccount`, `prompts`. Hängt an kosten/22 („Anbieter und Kosten schreibend im Katalog“); in den Blockern von 58 fehlt es.
- **58d · Board, Workflows, Arbeitsstände, Autopilot (7)**, nach workflow-board/72, dazu always-on-agents/33 und native-agent-sessions/105 (fehlen in den Blockern von 58): pull-requests `workflows`, `workContexts`, `board`, `boardConfig`, `autopilot`; inbox `autopilot`, `reviewProfile`.
- **58e · Inbox, Interaktionen, Studio untereinander (3 + 7 + 3)**, nach agent-inbox/63, design-studio/31, erweiterungen/55: inbox `contributions`; interactions `contributions`, `studioProfile`; die sieben Einträge „eigene Operation“ (extension-development `ports.extensionTools`, `extensionToolAnswers`; design-studio `ports.studioTool`, `cli`; inbox `ports.inboxHttpServer`, `mcpEndpoint`, `settings`); die drei Fähigkeiten (extension-development `userExtensions`, `extensionHost`; design-studio `localTools`); die Slots `studioFrame`, `openQuestion`, `askAutopilotQuestion`. Nach Erweiterung in drei Tickets teilbar (Erweiterungen, Studio, Inbox mit Interaktionen).
- **58f · App (3)**, nach app-rahmen/127 und dateien/94 (fehlen in den Blockern von 58): design-studio `studioInventory`, interactions `opener`, git `previews`.

**59 · Die Liste ist leer**, nach 57, 58, 38

- **59a · `CoreContext.core` entfernen**, `coreFields`, `Core`-Schnittstellen und `core-glieder.test.ts` samt Liste; Grenze in fallow für Haupt-Teile; die sieben eigenen Ports bleiben unter `ports`.
- **59b · Ein Ordner je Erweiterung**: erzeugte Verzeichnisse statt vier Listen, `plugin-removal.json` aus dem Ordner, Beispiel-Erweiterung in einem Ordner ohne Listeneintrag, `docs/howto/neue-kern-erweiterung.md`.
- **38** wird durch diese Einordnung weitgehend erfüllt (Tabelle Glied × Erweiterung × Ziel); offen bleibt dort die Entscheidung zu Fähigkeiten im eigenen Namensraum.

Reihenfolge: V1 → 57a → 57b, 57c, 57i nebeneinander → 57d, 57e, 57f, 57g → 58a bis 58f nach ihren Bereichen → 57h → 59a → 59b.

## Regel der Einordnung

Eine Frage entscheidet: **Wem gehört der Zustand hinter dem Glied?**

- Er gehört einem anderen fachlichen Bereich (Sessions, Terminal, Git, Board, Workflows, Autopilot, Anbieter, Prompts, Arbeitsstände, App, eine andere Erweiterung): **Operation** dieses Bereichs, lesend oder schreibend.
- Er gehört niemandem Fachlichem; es ist eine Einrichtung von Prozess, System oder Host (Dateien, Fenster, Dialoge, Protokoll, PTY, Profil als Ablage): **Host-Dienst**.
- Der Kern oder eine andere Erweiterung fragt etwas von dieser Erweiterung: **Fähigkeit** im Katalog `src/shared/capabilities/`.
- Nur diese Erweiterung braucht den Adapter, und er hält keinen Zustand des Kerns: **eigener Port** (`Parts.ports`).
- Das Glied trägt einen eigenen MCP-Server, eine Pipe oder deren Schalter: **eigene Operation**; das Glied entfällt mit ADR 0047.

Urteile, die auch anders ausfallen könnten, stehen als Fragen oben (1, 5, 6, 7). Die Liste hat 66 verschiedene Glieder. Die Tabelle der zwei Klassen im Plan deckt 32 davon (21 Namen und `ports.*`); 34 stehen dort nicht (neun Profil-Ports, `contributions`, `guests`, `images`, `tray`, `mcpEndpoint`, `localTools`, `quitting`, `extensionHost`, `worktreeHolds`, `list`, `gitFiles`, `assistants` und andere). Für sie gilt die Regel oben.

## 1 und 2 · Die 122 Einträge mit Nutzung und Ziel

**Was die Spalte „Zugriffe in `index.ts`“ zählt:** die Zahl der Zugriffe auf das Glied in `src/main/ipc/plugins/<id>/index.ts`, gezählt mit der Funktion der Lint-Regel (`coreMembers` aus `tests/lint/core-glieder.test.ts`, ohne Entdoppeln). Ein ganz weitergereichtes `core` zählt als ein Zugriff auf jedes Glied der Schnittstelle. Die Zahl sagt deshalb, wie oft der Haupt-Teil das Glied anfasst oder weiterreicht, nicht wie oft Code dahinter es aufruft; bei `interactions` wird `core` zwölfmal ganz weitergereicht, deshalb steht dort überall 12; und `watcher` im Studio hat 3 Zugriffe in `index.ts`, aber 8 Aufrufe von `watch` in den Dateien dahinter. Was hinter dem Weiterreichen geschieht, steht in der Spalte „Genutzte Methoden“; sie stammt aus dem Lesen der Aufrufstellen in den Dateien der Erweiterung.

**Lesart der Zielspalte:** „Host-Dienst“, „Operation“ (mit Bereich und lesend/schreibend), „eigene Operation“ (Glied entfällt), „eigener Port“, „Fähigkeit“, „entfällt“.

### harness-details (3)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.settings` | 3 | `get('harnessRules')`, `get('alwaysSaveLogs')`, `set('harnessRules', …)` | Liest die Aufbewahrungsregeln und den Schalter „immer speichern“ und schreibt geänderte Regeln zurück. | Host-Dienst | `settings` (eigene Schlüssel, in den Daten der Erweiterung erklärt) |
| `core.registry` | 4 | `environmentOf(sender)?.path` | Bindet jede Lesung an den Ordner des anfragenden Fensters. | Host-Dienst | `windows` (Anfragekontext) |
| `core.nativeSessions` | 5 | `relations`, `find(…).evidence`, `runningCount`, `logBusy`, `retainRunLogs`, `saveLinks` | Liest gespeicherte Züge und Belege des Projekts, meldet die Aufbewahrungsregel an und räumt gespeicherte Diffs auf. | Operation | Sessions · lesend (Züge, Belege, Zähler), schreibend (Aufbewahrung, Aufräumen) |

### git (16)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.registry` | 1 | `environmentOf`, `pages()`, `environmentPages()` | Bindet jede Anfrage an den Ordner des Fensters und meldet Git-Installation und Checkout an alle Fenster. | Host-Dienst | `windows` (Anfragekontext und Fensterliste; das Melden besser als Ereignis) |
| `core.system` | 1 | `shell.openPath(path)`, `dialog.message(page, …)` | Öffnet eine Datei eines Worktrees im System und fragt vor einem Git-Schreiben nach, wenn Sessions im Ordner arbeiten. | Host-Dienst | `system` |
| `core.scopes` | 1 | `scopeOf(sender)` → `own`, `alive` | Lässt Wächter, Rückfragen und laufende Aktionen mit dem Fenster enden. | Host-Dienst | `windows` (Anfragekontext) |
| `core.platform` | 2 | `id`, `gitSupport.check/onChange`, `gitTerminal()` | Liefert Pfadregeln, den Stand der Git-Installation und das `git`-Programm samt Shell-Umgebung für sichtbare Läufe. | Host-Dienst | `platform` (`id`); `gitSupport` und `gitTerminal` gehören zum eigenen Port von Git |
| `core.nativeSessions` | 1 | `claimWriter(path, path, { kind: 'git', confirmGitWrite })` | Belegt die Arbeitskopie für die Dauer einer schreibenden Git-Aktion, damit keine native Session gleichzeitig schreibt. | Operation | Sessions · schreibend (Schreibreservierung, A24) |
| `core.pty` | 1 | `spawn(request)` → `write`, `resize`, `kill`, `onData`, `onExit` | Startet `git` (fetch, pull, push, commit) sichtbar im PTY, damit Credential-Helper im Terminal fragen können. | Host-Dienst | `pty` (nur Kern; Alternative: Operation des Plugins Terminal, Frage 6) |
| `core.list` | 2 | `environmentSessions(path, { fresh: true })` | Zeigt der Git-Leiste, welche Sessions im Hauptordner arbeiten. | Operation | Sessions · lesend |
| `core.reviewProfile` | 1 | `files.read(root, scope)`, `files.save(root, change)` | Liest und speichert die Prüfstände der Dateien eines Diffs. | Host-Dienst | `profile` (eigenes Dokument der Prüfstände; der Rest von `ReviewProfile` gehört dem Workflow) |
| `core.terminals` | 1 | kein Aufruf auf dem lebenden Pfad (nur toter Rückfall in `routes/git.ts:80-92`) | Wird nur durchgereicht; was Terminals über einen Worktree sagen, kommt über `worktreeHolds`. | entfällt | Eintrag und Rückfall streichen |
| `core.sessions` | 1 | kein Aufruf auf dem lebenden Pfad (`stop` nur im toten Rückfall) | Wird nur durchgereicht; das Beenden freier Sessions läuft über `worktreeHolds.activity.end`. | entfällt | Eintrag und Rückfall streichen |
| `core.worktreeHolds` | 1 | `prepareAgain.run(…)`, `held` als Argument von `discardIncomplete` | Bereitet einen Worktree nachträglich vor und prüft vor dem Verwerfen, was ihn hält. | Operation | Sessions und Terminal · lesend (wer hält den Ordner), schreibend (freie Session beenden); die Vorbereitung selbst gehört Git |
| `core.setupAllowed` | 1 | `setupAllowed(root, folder, providerId?)` | Entscheidet, ob „Vorbereiten“ Befehle aus dem Repo ausführen darf. | Operation | Anbieter · lesend (Richtlinie) |
| `core.previews` | 1 | `begin(sender, slot)`, `showPreview(folder, slot, file, sender)` | Zeigt eine Datei eines Worktrees nur lesend in der Vorschau des Fensters. | Operation | Dateien (Vorschau) · schreibend auf das Fenster |
| `core.unattendedAccount` | 1 | `of(folder)`, `stopIn(folder, account)` | Bestimmt das Standardkonto des Ordners für den Commit-Vorschlag und ob es dort gesperrt ist. | Operation | Anbieter (Konten) · lesend |
| `core.claudeCalls` | 1 | `forAccount`, `pipes`, `start('claude.commit-suggestion', …)` | Startet `claude -p` für den Commit-Vorschlag im Hauptordner, ohne PTY. | Operation | Anbieter (CLI-Aufrufe) · schreibend |
| `core.prompts` | 1 | `filled('commit.suggest')` | Holt den Prompttext des Commit-Vorschlags mit den Abweichungen des Nutzers. | Operation | Prompts · lesend |

### system-monitor (6)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.ports.processMetrics` | 1 | `appProcesses()`, `systemMemory()` | Misst CPU und Speicher der Electron-Prozesse und den Arbeitsspeicher des Rechners. | eigener Port | eigener Port (Adapter braucht Electron) |
| `core.ports.systemProcesses` | 1 | `list()` | Liefert die Prozessliste des Systems für die Schätzzeile „Claude Code“. | eigener Port | eigener Port |
| `core.terminals` | 1 | `processTrees()`, `terminalToShow(id)` | Liest die Prozessbäume der Terminals und findet Fenster und Feld für „Zeigen“. | Operation | Terminal · lesend |
| `core.registry` | 1 | `environmentOf`, `pageShown(pageId)`, `focusPage(pageId)` | Gruppiert Terminals nach Ordner, misst nur für sichtbare Fenster und holt ein Fenster nach vorn. | Host-Dienst | `windows` (Anfragekontext, sichtbar, Fokus) |
| `core.scopes` | 1 | `scopeOf(page)` | Beendet das Abo eines Fensters mit dessen Verbindung. | Host-Dienst | `windows` (Anfragekontext) |
| `core.log` | 1 | `error(text, error)` | Protokolliert eine gescheiterte Messung. | Host-Dienst | `log` |

### canvas (5)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.files` | 2 | `readText`, `kind`, `stat`, `readBytes`, `update` mit `expect`, `hash.sha1OfBytes` | Liest und speichert die Canvas-Datei und liest die Vorschau ihrer Dateiknoten samt Stand. | Host-Dienst | `files` |
| `core.images` | 1 | `forPage(page)` → `issue({ root, entry })`, `revoke(url)` | Stellt Bildadressen für Bild-Dateiknoten aus und widerruft sie. | Host-Dienst | `files` (Methode `imageUrl`; heute eigenes Glied `images`) |
| `core.registry` | 1 | `environmentOf(sender).path` | Bindet Zeigen und Speichern an den Ordner des Fensters. | Host-Dienst | `windows` (Anfragekontext) |
| `core.scopes` | 2 | `scopeOf(sender)` | Beendet die Wächter eines Fensters mit dessen Verbindung. | Host-Dienst | `windows` (Anfragekontext) |
| `core.log` | 2 | `error(text, error)` | Protokolliert Fehler beim Nachsehen nach Canvas und Dateiknoten. | Host-Dienst | `log` |

### worktrees (6)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.worktrees` | 2 | `rootsOf`, `commitContent`, `cleanUpPreview`, `cleanUp`, `removeWorktree`, `deleteKeptBranch`, `removeEntriesPreview`, `removeEntries`, `hasViews`, `viewsOf`, `onViewsChanged` | Räumt Worktrees auf, entfernt sie und leitet aus der Liste der Wächter `worktrees.added` und `worktrees.removed` ab. | Operation | Git (Worktrees) · lesend und schreibend |
| `core.registry` | 1 | `environmentOf(sender).path` | Bindet jede Anfrage an den Ordner des Fensters. | Host-Dienst | `windows` (Anfragekontext) |
| `core.system` | 1 | `shell.openPath(path)` | Öffnet den Hauptordner oder einen bekannten Worktree im Dateimanager. | Host-Dienst | `system` |
| `core.worktreeHolds` | 1 | `held` als Argument von `cleanUp` und `removeWorktree` | Verhindert Aufräumen und Entfernen, solange Sessions, Shells, ein Start oder eine Vorbereitung den Worktree halten. | Operation | Git (Worktrees) · lesend; die Prüfung wandert hinter die Operation zum Entfernen |
| `core.git` | 1 | `checkout.idOfWorktree(environment, folder)` | Liest die Kennung eines Worktrees für die Ereignisse. | Operation | Git · lesend |
| `core.gitFiles` | 1 | `kind(environmentPath)` | Prüft, ob der Ordner der Umgebung noch da ist, bevor eine leere Liste als Entfernen gilt. | Operation | Git · lesend |

### extension-development (11)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.extensionProfile` | 2 | `development()`, `saveDevelopment`, `grants()`, `grant(key, grant)` (4 von 10) | Speichert den Entwicklungsordner und die Grants der Werkzeuge „extensions“. | Host-Dienst | `profile` (eigene Dokumente; der Rest von `ExtensionProfile` bleibt beim Lader des Hosts) |
| `core.appFiles` | 2 | `file('extensions')`, über den Port `file('extension-tools')`, `info().packaged`, `bundled(…template)` | Nennt `userData/extensions`, den Ordner der Werkzeug-Dateien und die Vorlage im App-Ordner. | Host-Dienst | `appFiles` |
| `core.files` | 1 | `readText(chosen, 'extension.json', { maxBytes })` | Prüft, ob im gewählten Ordner, der kein offener Ordner sein muss, eine `extension.json` liegt. | Host-Dienst | `files` (Wurzel außerhalb einer Umgebung, Frage 4) |
| `core.platform` | 1 | `id` → Pfadregeln | Vergleicht Ordner nach den Pfadregeln der Plattform. | Host-Dienst | `platform` |
| `core.registry` | 1 | `!!environmentOf(sender)` | Sagt, ob das Fenster einen Ordner zeigt. | Host-Dienst | `windows` (Anfragekontext) |
| `core.system` | 1 | `dialog.chooseFolder(sender)` | Lässt den Nutzer den Entwicklungsordner im Ordnerdialog wählen. | Host-Dienst | `system` |
| `core.userExtensions` | 1 | `exemptionChanged()` | Lässt die Ausnahme von der Vertrauensfrage nach einer Wahl sofort gelten. | Fähigkeit | `trust-exemption` (bestehend): der Anbieter meldet den Wechsel, der Host gleicht selbst ab |
| `core.extensionHost` | 1 | `refresh()` | Lässt den Erweiterungs-Host nach der Wahl neu abgleichen. | Fähigkeit | `trust-exemption` (bestehend): derselbe Wechsel, der Host ruft `refresh` selbst |
| `core.ports.extensionTools` | 1 | `listen`, `server`, `writeConfig` (Pipe und `--mcp-config`) | Öffnet die Pipe und schreibt die Konfigurationsdateien der Werkzeuge „extensions“. | eigene Operation | Erweiterungen · eigene Operationen im Katalog (erweiterungen/54, 55); bis dahin eigener Port |
| `core.extensionToolAnswers` | 1 | `answer(grant, op, since)`, `folderOf`, `keyOf` | Beantwortet Fragen der Werkzeuge nach den Regeln des Kerns und benennt Ordner und Schlüssel eines Grants. | eigene Operation | Erweiterungen · eigene Operationen im Katalog; die Regeln der Antworten werden ihre Handler |
| `core.quitting` | 1 | `quitting()` | Lässt beim Beenden die Grant-Dateien stehen; nur Abschalten schreibt `switched-off`. | Host-Dienst | Bereich der Erweiterung (`scope`): Grund des Endes (`quit` oder `switched-off`) |

### design-studio (17)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.studioInventory` | 3 | `studioInventory(root)` | Zeigt dem Fenster die Laufzeiten und Wächter seiner Umgebung. | Operation | App (Laufzeit-Inventar) · lesend |
| `core.ports.captureStore` | 4 | Fabrik `captureStore(file)`; das Objekt geht an `guests.register` | Gibt den Gästen des Kerns die Ablage der Aufnahmen in den App-Daten. | eigener Port | eigener Port (aus `appFiles` gebaut) |
| `core.ports.studioTool` | 4 | `listen`, `server`, `writeConfig` (Pipe und `--mcp-config`) | Pipe und Konfigurationsdateien für das Werkzeug `report_result` einer aus dem Studio gestarteten Session. | eigene Operation | Studio · eigene Operation im Katalog (design-studio/31); bis dahin eigener Port |
| `core.studioProfile` | 4 | `assignments.of/assign`, `journal.of/put/patch`, `activeRule`, `selectRule`, `sessions()`, `remember` | Hält Zuordnung Prototyp zu Session, Journal der Aufträge, gewählte Regel und gemerkte Werkzeug-Sessions im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.appFiles` | 4 | `file('studio-captures', …)`, `file('studio-tool')`, `info().packaged` (über die Ports) | Nennt die Ordner der App-Daten für Aufnahmen und Werkzeug-Konfigurationen. | Host-Dienst | `appFiles` |
| `core.files` | 4 | `readText`, `readTextAt`, `update`, `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder`, `list`, `kind`, `hash.sha256OfText` | Liest und schreibt Prototypen, Notizen, Aufträge, Designsysteme und Produktmodell unter `.minimap/studio/`, auch in Worktrees von Sessions und in einer Datei aus dem Dateidialog. | Host-Dienst | `files` (mehrere Wurzeln, Frage 4) |
| `core.watcher` | 3 | `watch(root, rule, on, source?)` → `close()` an 8 Stellen | Beobachtet je Fenster die Ordner des Studios und meldet nach einer Änderung den Stand neu. | Host-Dienst | `files` (Methode `watch`) |
| `core.registry` | 4 | `environmentOf`, `environmentPages()`, `focusedPage()` | Nennt den Ordner des Fensters je Anfrage und für den Dev-Browser die Fenster einer Umgebung und das mit Fokus. | Host-Dienst | `windows` (Anfragekontext und Fensterliste) |
| `core.log` | 3 | `error(operation, error)` | Schreibt Fehler beim Lesen, Schreiben, Beobachten und Zustellen ins Protokoll. | Host-Dienst | `log` |
| `core.list` | 6 | `environmentSessions`, `listedNow`, `listedAfresh`, `lastTurnInterrupted` | Liest die Sessions der Umgebung für Zuordnung, Worktree-Wurzel und die Frage, ob eine Session frei ist. | Operation | Sessions · lesend |
| `core.terminals` | 3 | `terminalForInput(id)` → `screen()`, `write(data)`; `isChanging`, `beginPrompt`, `endPrompt` | Tippt den Verweis auf einen Auftrag in die Eingabe einer laufenden Terminal-Session, mit Tippsperre. | Operation | Terminal · schreibend (E92: nur als `owner`) |
| `core.platform` | 4 | `id` → Pfadregeln | Vergleicht Ordner und bildet relative Pfade nach den Regeln der Plattform. | Host-Dienst | `platform` |
| `core.cli` | 3 | `listAgents()` → `sessionId`, `pid` | Liest die PID einer Session, damit das Gateway den MCP-Prozess seiner Session zuordnet. | eigene Operation | Studio · entfällt mit dem Werkzeug im Server `minimap` (das Tor kennt den Aufrufer am Token) |
| `core.scopes` | 5 | `scopeOf(connection)` → `own`, Schlüssel für Zustand je Fenster | Lässt Wächter, Prüftab-Freigaben und gemerkte Dateiwahl mit dem Fenster enden. | Host-Dienst | `windows` (Anfragekontext) |
| `core.system` | 4 | `dialog.chooseFile(sender, { name: 'DESIGN.md', extensions: ['md'] })` | Öffnet die Dateiwahl des Systems beim Importieren eines Designsystems. | Host-Dienst | `system` |
| `core.guests` | 4 | `register(…)`, `isChat(id)`, `studio.checkTab/closeTab/runCheck/onHostEvent/navigate/discardCapture/linkCapture/removeNoteCaptures` | Meldet Quellen und Ablage des Studios bei den Gästen an und steuert den Prüftab. | Host-Dienst | `guests` (nur Kern, Frage 3) |
| `core.localTools` | 4 | `offerStudio(tool.inProcess)` | Bietet das Werkzeug `report_result` im Prozess der Ollama-Schleife an, solange das Studio läuft. | Fähigkeit | `session-tools` (bestehend): um das Werkzeug im Prozess ergänzen |

### studio-assistants (4)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.assistants` | 1 | Bündel aus zehn Teilen: `provider.turns.startTurn`, `lease`, `promptText`, `providers.resolve`, `policy.allows`, `accounts.of`, dazu `registry`, `files`, `dialog`, `scopeOf` | Führt die Züge der Interviews, Clickdummy und Recherche einer Idee und die Modellvorschläge über den Anbieter, mit Rückfrage und Terminal-Leasing. | Operation | Sessions und Anbieter · schreibend (Züge), Prompts · lesend; `registry`, `files`, `dialog`, `scopeOf` aus dem Bündel werden Host-Dienste |
| `core.research` | 3 | `interviews()`, `research()`, `drafts()`, `evidence()` je mit `.value` und `.save()` | Liest und speichert Interviews, Recherche-Pool, Persona-Entwürfe und Belege im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.files` | 1 | `list`, `readText`, `makeFolder`, `createExclusive`, `update` | Liest und schreibt Personas unter `.minimap/studio/personas/` mit Versionsprüfung. | Host-Dienst | `files` |
| `core.registry` | 2 | `environmentOf(sender)?.path` | Prüft, dass die Anfrage zur Umgebung des Fensters gehört. | Host-Dienst | `windows` (Anfragekontext) |

### inbox (30)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.ports.systemNotice` | 6 | Funktion `({ title, body })` | Zeigt einen stillen Systemhinweis mit der Zahl neuer Inbox-Aktionen. | Host-Dienst | `attention` (nur Kern, Frage 3) |
| `core.ports.inboxHost` | 5 | `journal(kind)`, `elect`, `inspectJournal`, `canonical`, `bind`, `issueTurn` | Bindet den Inbox-Stamm, wählt den einen Schreiber je Stamm und öffnet die geschützten Journale. | eigener Port | eigener Port (auch vom Prozess `inbox-stdio` genutzt) |
| `core.ports.inboxJournal` | 6 | Fabrik, `inspect()`, Journal `lines/append/close/backup` | Liest vor dem Start die Sessions aus den Journalen und dient ohne Host als Zustelljournal. | eigener Port | eigener Port |
| `core.policy` | 3 | `turns(…)`, `accountStop`, `automation` | Legt die Regeln des Ordners um die Turns und prüft vor dem Fortsetzen Konto und Automatik. | Operation | Anbieter (Richtlinie) · lesend; die Regeln um einen Turn greifen im Tor |
| `core.inboxProfile` | 6 | alle 18 Methoden (`access`, `role`, `setup`, `templates`, `background`, `view`, `deferrals`, `draft`, je mit Speichern) | Speichert Freigaben, Rollen, Einrichtung, Ansicht, Zurückgestelltes und Entwürfe der Inbox im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.reviewProfile` | 5 | `documents.notes`, `documents.journals`, `links`, `saveLink` | Verknüpft Prüfnotizen der Tickets mit ihren Inbox-Chats. | Operation | Workflow (Prüfung) · lesend (Notizen), schreibend (Verknüpfung) |
| `core.appFiles` | 5 | `file()`, `file('templates')`, `info().packaged`, `bundled(…minimap-inbox)` | Liefert den Nutzerdatenordner für Journale und lokale Vorlagen und den Pfad des Programms `minimap-inbox`. | Host-Dienst | `appFiles` |
| `core.files` | 4 | `readText`, `readBytes`, `list`, `kind`, `childNames`, `checkReference`, `makeFolder`, `createExclusive`, `update`, `remove`, `hash.sha256OfText`, `folderAt` | Liest und schreibt Chats, Profile und Einrichtung unter `.minimap/`, dazu Vorlagen im Nutzerdatenordner. | Host-Dienst | `files` (mehrere Wurzeln, Frage 4) |
| `core.gitFiles` | 3 | `kind(path)`, `readText(path)` | Liest `.git`-Dateien für den Stamm der Inbox und prüft, ob das Inbox-Programm installiert ist. | Operation | Git · lesend |
| `core.git` | 3 | `checkout.settled`, `inbox.listWorktrees`, `inbox.trackedInbox` | Liest den festen HEAD, die Worktrees und die verfolgten Inbox-Dateien. | Operation | Git · lesend |
| `core.watcher` | 3 | `watch(root, inboxWatchRule, cb)` | Beobachtet `.minimap/chats` je Stamm für Lesemodell und Warten über MCP. | Host-Dienst | `files` (Methode `watch`) |
| `core.log` | 6 | `error(operation, error)` | Meldet Fehler der Inbox mit Fehlerobjekt ins Protokoll. | Host-Dienst | `log` |
| `core.agentProvider` | 3 | `turns.startTurn`, `authStatus()`, `sessions.backgroundTurns` (`stop`, `resume`), `sessions.listAgents`, `sessions.accountOf` | Startet die Turns der Zustellung und hält oder weckt Hintergrund-Sessions für Rückfragen. | Operation | Sessions (Harness) · schreibend |
| `core.providers` | 3 | `agent(id)` | Findet je Profil-Anbieter oder Konto den passenden Anbieter. | Operation | Anbieter · lesend |
| `core.unattendedAccount` | 3 | `of(root)`, `hold(account, root)` | Nennt das Standardkonto des Ordners und ob es gerade gesperrt ist. | Operation | Anbieter (Konten) · lesend |
| `core.platform` | 6 | `id` | Vergleicht Ordnerpfade nach System und wählt `minimap-inbox.exe` unter Windows. | Host-Dienst | `platform` |
| `core.terminals` | 3 | `isAttached`, `withBackgroundLease`, `stopSession`, `closeTerminal`, `isTyping` | Leiht eine Session für Hintergrundarbeit und trennt ihr Terminal, ohne dass zwei Prozesse schreiben. | Operation | Terminal und Sessions · schreibend (Leasing, Übernahme) |
| `core.sessionTools` | 4 | `all('session-tools')` → `wake({ sessionId })` | Frischt die Werkzeugsätze einer gestoppten Session vor dem Wecken auf. | Operation | Sessions · schreibend: Das Auffrischen gehört in die Operation zum Fortsetzen; das Glied entfällt |
| `core.list` | 5 | `listedAfresh`, `cwdInEnvironment`, `inRemovedWorktree`, `whereabouts`, `continuationOf`, `sessionIdOfAttachId`, `sessionHistory`, `pushNow`, `forgetLocation`, `schedulePush` | Prüft, ob eine Session belegt, bekannt oder gestoppt ist, und liest ihren Verlauf. | Operation | Sessions · lesend, drei Aufrufe schreibend (Liste auffrischen) |
| `core.registry` | 8 | `focusedPage()`, `environmentOf`, `environmentPages()`, `showPluginAttention(root, ids)` | Bindet jede Anfrage an den Ordner ihres Fensters und meldet Wartendes an Titel und Dock. | Host-Dienst | `windows` (Anfragekontext, Fensterliste) und `attention` |
| `core.scopes` | 4 | `scopeOf(sender)` | Hängt die Abos einer Seite an den Bereich ihrer Verbindung. | Host-Dienst | `windows` (Anfragekontext) |
| `core.tray` | 5 | `available()`, `refresh()` | Fragt, ob es einen Tray gibt, und lässt ihn neu zeichnen. | Host-Dienst | `attention` (nur Kern; der Abschnitt selbst bleibt der Beitrag `tray`) |
| `core.ports.inboxHttpServer` | 5 | Fabrik `(parts) => server`, `dispose()` | Baut den Server `/mcp/inbox` für den MCP-Endpunkt der App. | eigene Operation | Inbox · eigene Operationen im Katalog (agent-inbox/63) |
| `core.mcpEndpoint` | 4 | `mount('inbox', server)` | Hängt den Server `/mcp/inbox` am Endpunkt ein und wieder aus. | eigene Operation | Inbox · entfällt mit den Operationen im Server `minimap` |
| `core.settings` | 4 | `get('mcpServerInbox')`, `onSet(listener)` | Folgt dem Schalter `mcpServerInbox`, einem Schlüssel des Kerns. | eigene Operation | Inbox · entfällt mit dem eigenen Server; sonst `settings` mit eigenem Schlüssel |
| `core.contributions` | 5 | `workflowDecisions().verdict(…)`, `interactionSessions.wake(id)` | Holt Entscheidungen der Interaktionsseiten und frischt deren Token vor dem Wecken auf. | Operation | Interaktionen · lesend (Entscheidung); das Wecken gehört in die Operation zum Fortsetzen (Frage 7) |
| `core.autopilot` | 5 | `stateOf(root).runs` | Liest die Läufe des Autopiloten, um wartende und beendete Läufe zu erkennen. | Operation | Autopilot · lesend |
| `core.autopilotDecisions` | 4 | `list`, `update`, `register` | Führt Buch über Läufe, die auf eine benannte Entscheidung warten. | Host-Dienst | `profile` (eigenes Dokument; nur die Inbox liest und schreibt es) |
| `core.autopilotQuestions` | 5 | `list`, `register`, `find`, `update` | Führt Buch über die Rückfragen der Autopilot-Läufe. | Host-Dienst | `profile` (eigenes Dokument; erweiterungen/40 prüft den Port) |
| `core.prompts` | 3 | `filled(id)` für `inbox.*` und `turn.decision` | Liefert die Prompttexte der Turns in der Sprache der App. | Operation | Prompts · lesend |

### interactions (13)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.platform` | 12 | `id` → Pfadregeln | Vergleicht Ordner von Umgebung, Worktree und Lauf nach den Pfadregeln des Systems. | Host-Dienst | `platform` |
| `core.interactionProfile` | 12 | `questions(…)`, `settings`, `templates`, `components`, `sessions`, `pins`, `links` je mit `read` und `update` | Hält Fragen, Wahl je Umgebung, Vorlagen, Komponenten, Pins, Verknüpfungen und Session-Dateien im Profil. | Host-Dienst | `profile` (eigene Dokumente) |
| `core.studioProfile` | 12 | `assignments.of(environment)[prototypeId]` | Findet die Session, der ein Studio-Prototyp zugeordnet ist. | Operation | Studio · lesend |
| `core.appFiles` | 12 | über die Ports: `file('interaction-packages')`, `file('interactions-tool')`, `info().packaged` | Nennt den Adaptern die Ordner der Pakete und des Werkzeugs in den App-Daten. | Host-Dienst | `appFiles` |
| `core.log` | 12 | `error(operation, error)` | Schreibt Fehler von Pipe, Paketen, Gästen und Session-Dateien ins Protokoll. | Host-Dienst | `log` |
| `core.registry` | 12 | `environmentOf(sender)?.path`, `environmentPages()` | Ordnet jede Anfrage dem Ordner ihres Fensters zu und nennt die offenen Umgebungen für einen Lauf. | Host-Dienst | `windows` (Anfragekontext und Fensterliste) |
| `core.opener` | 12 | `recentEnvironments()` | Nimmt die zuletzt geöffneten Umgebungen als Kandidaten für die Umgebung eines Laufs. | Operation | App (Umgebungen) · lesend |
| `core.worktrees` | 12 | `rootsOf(environmentPath)` | Zählt die Worktrees einer Umgebung mit zu ihr, bei Läufen und bei jeder Fensteranfrage. | Operation | Git (Worktrees) · lesend |
| `core.scopes` | 12 | `scopeOf(window)` → `own` | Schließt die Gäste eines Fensters, wenn dessen Verbindung endet. | Host-Dienst | `windows` (Anfragekontext) |
| `core.settings` | 12 | `get('interactionsDefault')`, `get('interactionsSkill')`, `onSet` | Liest Vorgabe und Skill-Schalter und reagiert sofort, wenn die Vorgabe wechselt. | Host-Dienst | `settings` (eigene Schlüssel, mit `watch`) |
| `core.files` | 12 | `list`, `readText`, `update`, `makeFolder`, `createExclusive`, `remove` | Liest und schreibt Spezifikation, Teamvorlagen unter `.minimap/templates/` und die Kopie ins Studio. | Host-Dienst | `files` |
| `core.contributions` | 12 | `handoverInbox()` → `recipients`, `deliver`; `decisionWaits(wait)` | Übergibt eine Frage über die Inbox an einen Agenten und meldet jedes Warten einer Session weiter. | Operation | Inbox · lesend (Empfänger), schreibend (Zustellung); das Warten wird ein Ereignis der Interaktionen (Frage 7) |
| `core.system` | 12 | `dialog.chooseSaveFile(page, { suggestedName, extension })` | Fragt im Speicherdialog nach der Zieldatei eines Exports. | Host-Dienst | `system` |

### pull-requests (11)

| Glied | Zugriffe in `index.ts` | Genutzte Methoden | Wofür | Ziel | Wohin genau |
| --- | --- | --- | --- | --- | --- |
| `core.git` | 3 | `workflow.listWorktrees/tip/currentBranch`, `nativeFolders.list`, `nativeFolders.claimWriter`, `worktrees.create` | Ordnet Branches ihren Arbeitskopien zu, legt den Worktree eines neuen PR an und belegt Arbeitskopien vor Push, Merge und Ticket-Kopie. | Operation | Git · lesend und schreibend (Worktree anlegen); die Schreibreservierung gehört zu Sessions |
| `core.files` | 3 | `list`, `readText`, `kind`, `makeFolder`, `writeText`, `createExclusive`, `hash.sha256OfText` | Liest und schreibt die PR-Datensätze unter `.minimap/pull-requests/` und kopiert freigegebene Tickets in die Arbeitskopie des PR. | Host-Dienst | `files` (Umgebung und verknüpfte Worktrees, Frage 4) |
| `core.prProfile` | 3 | `records.read()`, `records.change(fn)` | Hält Rangfolge, Favoriten, Befunde, Freigaben und die Bindung der persönlichen Arbeitskopie je Projekt. | Host-Dienst | `profile` (eigenes Dokument) |
| `core.workflows` | 3 | `runs.read()` über `createWorkflowRuns(…).list()` | Liest die Workflow-Läufe, um den Stand der Prüfkriterien der Tickets eines PR zu bewerten. | Operation | Workflows · lesend |
| `core.workContexts` | 3 | `projectId`, `as(user).read/create`, `assign`, `assignments`, `links` | Bindet einen PR an seinen Arbeitsstand und dessen Arbeitskopie und legt den Stand der persönlichen Arbeitskopie an. | Operation | Arbeitsstände · lesend und schreibend |
| `core.ports.pullRequestGit` | 4 | `workflows?`, `run`, `inspect`, `interact?`, `sync` | Führt Abgleich, Vergleich, Push, Veröffentlichen und Merge über Git und GitHub aus. | eigener Port | eigener Port (`gh` und Git) |
| `core.ports.prPersonalGit` | 3 | `once`, `username`, `checkout`, `advance` | Richtet die persönliche Arbeitskopie `workspaces/<user>` ein und zieht sie auf `main` nach. | eigener Port | eigener Port |
| `core.board` | 3 | `read(root, config.root)` | Liest das Board, um nur Tickets freizugeben, die das Paket nennt und die dort stehen. | Operation | Board · lesend |
| `core.boardConfig` | 3 | `read(environmentPath, defaults)` | Liefert den Basisordner des Boards, wenn das Repo keine eigene Konfiguration hat. | Operation | Board · lesend |
| `core.autopilot` | 4 | `touch(path)` | Weckt den Autopiloten, wenn sich ein PR geändert hat. | Operation | Autopilot · schreibend; besser ein Ereignis `pull-requests.changed`, auf das der Autopilot hört |
| `core.registry` | 5 | `environmentOf(sender)` → `.path`, `.sandbox` | Bindet jede Anfrage an den Ordner des Fensters und lehnt die persönliche Arbeitskopie in einer Sandbox ab. | Host-Dienst | `windows` (Anfragekontext) |

## 3 · Der kleinste Satz Host-Dienste

Die Signaturen sind aus den Aufrufen abgeleitet, die die Erweiterungen heute machen; was kein Aufrufer nutzt, fehlt. `Refused<…>` und `{ value } | { reason }` folgen dem Muster des Projekts (Ergebnis statt Ausnahme). Die Typen der Ports stehen heute in `src/main/ports/` (`environment-files.ts:227`, `file-watcher.ts:103`, `host-dialog.ts:27`, `host-shell.ts:5`, `pty.ts:168`, `window-registry.ts:40`, `logger.ts`, `host-platform.ts:43`), `src/main/host/app-files.ts:41`, `src/main/page/connection-scope.ts` und `src/main/settings/settings.ts:87`.

### Anfragekontext (kein Dienst, jeder Handler bekommt ihn)

```ts
interface RequestContext {
  /** Der Ordner des Aufrufers; `null`, wenn sein Fenster keinen Ordner zeigt. */
  environment: { path: AbsolutePath; name: string; sandbox: boolean } | null
  /** Endet mit der Verbindung des Aufrufers. */
  scope: { own<D extends Disposable>(part: D): D; readonly alive: boolean }
}
```

Ersetzt `registry.environmentOf(sender)` (alle 11 Erweiterungen; gelesen werden `.path`, in der Inbox und im Studio auch `.name`, in pull-requests `.sandbox`) und `scopes.scopeOf(sender)` (git, system-monitor, canvas, design-studio, inbox, interactions; studio-assistants über das Bündel). Zustand je Fenster hängt heute an `WindowPart.of(scope)`; dafür reicht `scope` als Schlüssel.

### `windows`

```ts
interface WindowsService {
  /** Die Fenster, die einen Ordner zeigen. */
  environmentPages(): { page: PageRef; environment: AbsolutePath }[]
  /** Alle Fenster, auch die Startseite (nur git: Stand der Git-Installation melden). */
  pages(): PageRef[]
  focused(): PageRef | null
  shown(page: PageRef): boolean
  focus(page: PageRef): void
}
```

Nutzer: git (`pages`, `environmentPages`), system-monitor (`shown`, `focus`), design-studio (`environmentPages`, `focused`), inbox (`environmentPages`, `focused`), interactions (`environmentPages`). Git und das Studio brauchen die Listen nur, um an Fenster zu melden (`publish`, `broadcaster` aus `src/main/page/publish`, direkt importiert); als Ereignis der Erweiterung fiele `pages` ganz weg.

### `files`

```ts
interface FilesService {
  readText(root: Root, entry: EntryPath, options?: { maxBytes?: number }): Promise<{ text: string; version: string } | Refused<FileReason>>
  readBytes(root: Root, entry: EntryPath, limit: number): Promise<FileBytes | Refused<FileReason>>
  list(root: Root, folder: EntryPath): Promise<Entry[] | Refused<FileReason>>
  kind(root: Root, entry: EntryPath): Promise<'file' | 'folder' | 'missing' | Refused<FileReason>>
  stat(root: Root, entry: EntryPath): Promise<FileStat | Refused<FileReason>>
  /** Schreibt nur, wenn die Fassung noch die erwartete ist. */
  update(root: Root, entry: EntryPath, text: string, options: { expect?: { version: string } }): Promise<{ version: string } | Refused<FileReason>>
  createExclusive(root: Root, entry: EntryPath, data: string | Uint8Array): Promise<{ version: string } | Refused<FileReason>>
  makeFolder(root: Root, entry: EntryPath, options?: { parents?: boolean }): Promise<'created' | 'exists' | Refused<FileReason>>
  remove(root: Root, entry: EntryPath, options?: { recursive?: boolean }): Promise<void | Refused<FileReason>>
  removeEmptyFolder(root: Root, entry: EntryPath): Promise<void | Refused<FileReason>>
  /** Heute neben `update` (pull-requests); fällt mit kern-und-ports/09 mit `update` zusammen. */
  writeText(root: Root, entry: EntryPath, text: string, expect: WriteExpectation): Promise<WriteTextResult>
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

Nutzer: canvas (`readText`, `kind`, `stat`, `readBytes`, `update`, `hash.sha1OfBytes`, `imageUrl`), design-studio (dazu `readTextAt`, `createExclusive`, `makeFolder`, `remove`, `removeEmptyFolder`, `list`, `watch` an 8 Stellen), studio-assistants (`list`, `readText`, `makeFolder`, `createExclusive`, `update`), extension-development (`readText` mit `maxBytes`), inbox (dazu `childNames`, `checkReference`, `folderAt`, `watch`), interactions (`list`, `readText`, `update`, `makeFolder`, `createExclusive`, `remove`), pull-requests (`writeText`, `list`, `readText`, `kind`, `makeFolder`, `createExclusive`).

Offen im Entwurf: `Root` (Frage 4). Heute ist die Wurzel ein freier `AbsolutePath`; Kern-Erweiterungen übergeben auch Worktrees, einen gewählten Ordner und den Nutzerdatenordner. Zwei Methoden des Ports nehmen heute absolute Pfade und fehlen deshalb in der Skizze; was sie ersetzt:

- `readTextAt(target, maxBytes)` (`environment-files.ts:394`, design-studio: die Datei aus dem Dateidialog): wird `readText(root, entry)`, wenn `system.chooseFile` eine Wurzel für genau diese Datei ausstellt.
- `folderAt(path)` (`:396`, inbox: gibt es den Ordner der Vorlagen in den Nutzerdaten): wird `kind(root, …)` auf einer Wurzel, die der Host für den Ordner der Erweiterung in den App-Daten ausstellt.

`childNames` und `checkReference` bleiben als eigene Methoden; sie arbeiten schon auf Wurzel und Eintrag. `writeText` und `update` sind zwei Wege für dasselbe; kern-und-ports/09 (`claimReplace`) ändert diese Naht.

### `appFiles`

```ts
interface AppFilesService {
  /** Ein Pfad unter den App-Daten. */
  file(...names: string[]): AbsolutePath
  /** Ein Pfad im App-Ordner (mitgelieferte Programme und Vorlagen). */
  bundled(...names: string[]): AbsolutePath
  info(): { packaged: boolean }
}
```

Nutzer: extension-development (`file('extensions')`, `file('extension-tools')`, `bundled('packages', 'extension-api', 'template')`), design-studio (`file('studio-captures', …)`, `file('studio-tool')`), inbox (`file()`, `file('templates')`, `bundled(…minimap-inbox)`, Journale unter `agent-inbox/`, `inbox-roots`, `inbox-identities`, `inbox-owners/`), interactions (`file('interaction-packages')`, `file('interactions-tool')`). `logFolder` nutzt keine Erweiterung. Mit `profile` und den eigenen Operationen bleiben davon nur die Ordner für Aufnahmen, Pakete, Journale und mitgelieferte Programme.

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

Abgeleitet aus `FolderDocument` und `ProfileDocument` in `src/main/ports/interaction-profile.ts:14`, der Form, die die jüngsten Profil-Ports schon haben. Nutzer und was sie halten: git (Prüfstände der Dateien), extension-development (Entwicklungsordner, Grants), design-studio (Zuordnungen, Journal, Regel, gemerkte Sessions), studio-assistants (Interviews, Recherche, Entwürfe, Belege), inbox (18 Methoden: Freigaben, Rollen, Einrichtung, Vorlagen, Ansicht, Zurückgestelltes, Entwürfe; dazu Entscheidungen und Rückfragen des Autopiloten), interactions (Fragen, Wahl je Umgebung, Vorlagen, Komponenten, Sessions, Pins, Verknüpfungen), pull-requests (Rangfolge, Favoriten, Befunde, Freigaben). Die ältere Form mit Schnappschuss (`.value`, `.save()`, studio-assistants) geht darin auf. `InteractionStore` (`questions(sameEnvironment)`) ist mehr als ein Dokument; ob es im Dienst Platz hat oder eigener Port bleibt, habe ich nicht je Operation verfolgt.

### `settings`

```ts
interface SettingsService {
  get<K extends OwnKey>(key: K, environment?: AbsolutePath): OwnSettings[K]
  set<K extends OwnKey>(key: K, value: OwnSettings[K], environment?: AbsolutePath): void
  watch<K extends OwnKey>(key: K, on: (value: OwnSettings[K]) => void): Disposable
}
```

Wie der Plan es festlegt (Abschnitt Einstellungen, Zeile 396): nur eigene Schlüssel. Geprüft, wem die gelesenen Schlüssel gehören:

| Erweiterung | Schlüssel | Erklärt in | Eigener Schlüssel? |
| --- | --- | --- | --- |
| harness-details | `harnessRules`, `alwaysSaveLogs` | `src/shared/plugins/harness-details/index.ts:11-12` | ja |
| interactions | `interactionsDefault`, `interactionsSkill` | `src/shared/plugins/interactions/index.ts:40-41` | ja |
| inbox | `mcpServerInbox` | `src/shared/settings.ts:307` (Kern) | nein; entfällt mit dem eigenen Server (ADR 0047), deshalb „eigene Operation“ |

`watch` ersetzt `onSet` (interactions, inbox). Die Namen sind heute flach, der Plan nennt `<plugin>.<schlüssel>`; das Umbenennen ist Sache von erweiterungen/52, nicht dieses Dienstes.

### `log`

```ts
interface LogService {
  error(operation: string, error: unknown): void
}
```

Alle fünf Nutzer rufen nur `error(vorgang, fehler)`; `warn`, `info`, `debug` und der Ordner des Protokolls kommen nie vor. API v1 hat schon mehr (`logger.error|warn|info|debug`, nur Text); der Dienst kann deren Form übernehmen.

### `platform`

```ts
interface PlatformService {
  readonly id: 'darwin' | 'win32' | 'linux'
}
```

Vier Erweiterungen lesen nur `id` und bilden daraus Pfadregeln (`pathPlatformFor`). Git nutzt dazu `gitSupport.check/onChange` und `gitTerminal()`; das ist Wissen über Git und gehört in Gits eigenen Port, nicht in den Dienst.

### `system`

```ts
interface SystemService {
  message(scope: Scope | null, message: { kind: string; message: string; detail?: string; buttons: string[]; cancelId?: number; defaultId?: number }): Promise<number>
  chooseFolder(scope: Scope | null): Promise<Root | null>
  chooseFile(scope: Scope | null, filter: { name: string; extensions: string[] }): Promise<Root | null>
  chooseSaveFile(scope: Scope | null, options: { suggestedName: string; extension: string }): Promise<Root | null>
  openPath(path: AbsolutePath): Promise<string | null>
}
```

Nutzer: git (`message`, `openPath`), worktrees (`openPath`), extension-development (`chooseFolder`), design-studio (`chooseFile`), interactions (`chooseSaveFile`), studio-assistants über das Bündel (`message`). Von `ShellHost` wird nur `openPath` genutzt, von `DialogHost` vier der acht Methoden.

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

Was das Studio aufruft: `register({ sources, store, … })`, `isChat(id)` und auf `studio`: `checkTab`, `closeTab`, `runCheck`, `onHostEvent`, `navigate`, `discardCapture`, `linkCapture`, `removeNoteCaptures`. Die Interaktionen haben dafür einen eigenen Port (`interactionGuests` → `BrowserHost`: `open`, `close`, `place`, `on`, `isGuest`, `freeze`, `hide`, `thaw`). Zwei Wege zu eingebetteten Ansichten; der Entwurf sollte sagen, ob ein Dienst beide trägt. Die Interna von `GuestTabs` habe ich nicht gelesen, deshalb hier keine Signatur.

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

### Was für Nutzer-Erweiterungen gefährlich wäre

| Dienst | Gefahr | Empfehlung |
| --- | --- | --- |
| `pty` | Startet beliebige Programme mit den Rechten des Nutzers, sichtbar im Fenster und mit dessen Shell-Umgebung. | nur Kern |
| `files` mit freier Wurzel | Liest und schreibt außerhalb des offenen Ordners, auch `.claude/`, `.mcp.json`, `CLAUDE.md` (heute für Nutzer-Erweiterungen gesperrt: `guards.ts`). | Wurzeln nur ausgestellt; Sperrliste bleibt |
| `appFiles` | Nennt Pfade in den App-Daten: Tokens, `extension-trust.json`, Profile anderer Erweiterungen. | nur Kern; `data` und `profile` reichen |
| `system.openPath` | Öffnet eine Datei mit dem Programm des Systems, also auch ein ausführbares. | nur Kern |
| `system`, Dialoge | Eine Erweiterung kann eine Meldung zeigen, die wie eine Frage von Minimap aussieht. | erlaubt, der Titel nennt die Erweiterung |
| `guests` | Eingebettete Webinhalte mit Aufnahmen und Navigation. | nur Kern |
| `windows.focus`, `attention` | Holt Fenster nach vorn, zeigt Systemhinweise, verändert Tray und Dock: aufdringlich, gegen „ruhig statt aufdringlich“. | nur Kern |
| `profile`, `settings` | Nur im eigenen Namensraum harmlos; fremde Dokumente wären ein Leck. | eigener Namensraum, fremdes nur über Operationen |

Der Rahmen dazu: Der Haupt-Teil einer Nutzer-Erweiterung läuft im Erweiterungs-Host mit Node; `node:fs` und `child_process` erreicht er ohne jeden Dienst. Die Gurte der API v1 sind ausdrücklich „kein Sicherheitsrand“. „Nur Kern“ heißt deshalb: Minimap bietet es nicht an und lädt ein Manifest nicht, das es nennt. Es heißt nicht, dass die Erweiterung es nicht könnte.

### Wie API v1 heute Rechte benennt und wie der Nutzer sie erteilt

- **Im Manifest** (`src/shared/extension-api/manifest.ts:146-213`) stehen `capabilities`, `intercepts` (`{ run?, task?: { reasons } }`), `events`, `settings`, `uses`, `activation.events`, `diagnostics` und `contributes`. Ein Feld für Dienste oder Rechte gibt es nicht; jede Erweiterung bekommt die ganze Fläche `ExtensionApi`.
- **Vertrauen** gilt je Ordner und Inhalts-Hash (`userData/extension-trust.json`, `trust.ts`): Eine Erweiterung aus dem Ordner einer Umgebung fragt einmal und nach jeder Änderung neu. Eine Erweiterung in `userData/extensions/` startet ohne Frage. Die Erweiterung im Entwicklungsordner ist ausgenommen (Fähigkeit `trust-exemption`).
- **Gurte statt Rechte** (`guards.ts`): gesperrte Pfade beim Schreiben, eine Liste erlaubter Befehle (`EXTENSION_COMMANDS`), `files` nur in offenen Ordnern und nur Text, `data` höchstens 1 MB.
- **Eine einzige Freigabe je Vorgang:** Eingriffe in Workflows. Das Manifest nennt `intercepts`, die Liste zeigt „greift in Workflows ein“, und der Supervisor gibt die Eingriffe je Lauf frei (ADR 0040; `Interceptor.authorize(environment, run)`, Grund `permission`). Der Satz in `docs/erweiterungs-api.md:281` („ein eigenes Recht gibt es nicht“) ist veraltet.

Für Ticket 57 folgt daraus: „erst nach der Freigabe des Nutzers“ hat heute kein Vorbild außer dem Vertrauen selbst und der Freigabe je Lauf. Das ist Frage 2.

## 4 · Die Slots mit einem Zweck

### `studioFrame` (Fenster)

- **Erklärt** in `src/renderer/src/frame/plugin-slots.ts:106-114` (Typ `StudioFrame`, nicht exportiert) und `:155` (`PluginSlots.studioFrame`, der erste Anbieter gewinnt, `:189`); Feld der Erweiterung in `src/renderer/src/plugins/define.ts`; Speicher `src/renderer/src/stores/plugin-slots.ts:128,147`.
- **Form:** `prototype(id)`, `reveal(id, source)`, `devVersion(prototypeId)`, `sidebar() → { state, switches, stop() }`, `draft()`, `showChat()`, `designStart()`. Sieben Dinge, die nur das Studio kennt.
- **Füllt:** `src/renderer/src/plugins/design-studio/index.ts:32-63`.
- **Liest:** `components/browser/BrowserModeBar.vue:29` (`devVersion`), `components/interactions/InteractionToStudio.vue:59,69` (ob es das Studio gibt), `components/interactions/StudioOfferDialog.vue:23` (`prototype().session`), `stores/studio-exchange.ts:32-38` (`reveal`), `composables/use-design-system-request.ts:13,16` (`designStart`, für `NewSessionDialog.vue:89`), `composables/use-right-draft.ts:23` (`draft`), `stores/right-sidebar.ts:39-201` (`sidebar`, `showChat`).
- **Vorschlag:** Fähigkeit des Fensters `design-studio.frame`, Regel „einer“, neben der bestehenden `design-studio.tabs`. Die Leser sind Rahmen und andere Erweiterungen, die fragen, ob das Studio da ist und was es zeigt; das ist die Richtung „Kern fragt Erweiterung“. `reveal` und `showChat` sind Befehle an das Studio und könnten Operationen sein (`studio.prototype.reveal`); solange sie nur das Fenster betreffen, reicht die Fähigkeit. Die Geschwister `studioOffer`, `studioProposals`, `nativeChat` und `terminalSession` stehen im selben Typ und sind derselbe Fall; sie zählen nicht zu den dreien, gehören aber in denselben Entwurf.

### `openQuestion` (Fenster)

- **Erklärt** in `src/renderer/src/frame/plugin-slots.ts:136` (`type OpenQuestion = (question: RunQuestion) => Promise<boolean>`, der erste gewinnt, `:180`).
- **Füllt:** `src/renderer/src/plugins/inbox/index.ts:39` (`openInboxQuestion`).
- **Liest:** `components/dialogs/AutopilotDialog.vue:72-74,116` und `AutopilotWorkingRow.vue:28`: Der Autopilot-Dialog öffnet die Rückfrage eines Laufs in der Inbox.
- **Vorschlag:** Operation der Inbox, die das Fenster ausführt (`inbox.question.show`, Wirkung „Ansicht“). „Zeige diese Rückfrage“ ist ein Befehl mit Antwort ja oder nein; als Operation erreicht sie auch ein Agent mit der Stufe Ansicht, und der Rahmen braucht kein Feld dafür. Ist die Inbox aus, antwortet das Tor mit `extension-off`; der Dialog zeigt den Knopf dann nicht.

### `askAutopilotQuestion` (Hauptprozess, kein Slot des Fensters)

- **Erklärt** in `src/main/ipc/plugins/contributions.ts:64` (`MainContributions`), gesammelt `:175-178` (der erste Beitrag, sonst `'unavailable'`), `asksAutopilotQuestions()` `:173` sagt nur, ob jemand beiträgt; Fassade `service-contributions.ts:20-29` (ein Aufruf startet die Inbox).
- **Trägt bei:** die Inbox, `inbox/index.ts:270-278` über `autopilotAsks` (`inbox/autopilot-asks.ts:35`), angeboten `:359-360`.
- **Liest:** der Autopilot, `src/main/app/autopilot-parts.ts:84,199,205` → `autopilot/ask-questions.ts:61`; verdrahtet in `src/main/app/phases/work.ts:107` (`questionAsks: contributions`).
- **Vorschlag:** Fähigkeit im Hauptprozess `autopilot-questions`, Regel „einer“, Methode `ask(question) → { value } | { reason: 'unavailable' | … }`, Anbieter vorerst nur Kern. Der Autopilot (Kern, E98) fragt eine Erweiterung; genau dafür ist der Katalog `capabilities` da, und er kennt schon die Regel „einer“ und den Grund „niemand bietet an“. Eine Operation der Inbox ginge auch, hieße aber, dass der Kern eine Erweiterung beim Namen ruft.

Im selben Behälter stehen vier Geschwister mit demselben Muster: `handoverInbox`, `decisionWaits` (von der Inbox, gelesen von den Interaktionen), `workflowDecisions`, `interactionSessions` (von den Interaktionen, gelesen von der Inbox). Sie sind die Abhängigkeit in beide Richtungen aus Frage 7.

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

Das ist ein eigenes kleines Ticket (57i) und hängt an keinem anderen Dienst.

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

- Die vier Listen (1 bis 4): ein Skript liest die Ordner und schreibt je Prozess ein Verzeichnis; ein Lint-Test vergleicht (Frage 9). Die Reihenfolge braucht dann ein Feld in den Daten, weil sie heute den Rang der Interceptors und die Reihenfolge im Fenster trägt.
- Die Liste eigener Dateien (5): die drei Ordner sind Regel; nur was außerhalb liegt (Adapter, Fixtures, Tests), bräuchte noch einen Eintrag. Liegen Adapter und Tests im Ordner der Erweiterung, entfällt die Datei.
- `ALLOWED` (6): entfällt mit Ticket 59.
- Die drei Teile selbst: ein Ordner `plugins/<id>/` mit `data.ts`, `main.ts`, `renderer.ts` ist möglich, verlangt aber, dass die drei Bundler und die Zonen der Grenzprüfung nach Datei statt nach Ordner trennen. Das ist die eigentliche Arbeit hinter „ein Ordner“ und sollte im Entwurf 56 als eigene Entscheidung stehen.
- Der Adapter eines eigenen Ports unter `pluginPorts` in `host-parts.ts`: könnte die Erweiterung selbst mitbringen, sobald die Grenzprüfung einem Ordner der Erweiterung den Import von Electron oder Node erlaubt.

## 7 · Bestehende Tickets

Wo `stage` im Kopf und `Status` voneinander abweichen, stehen beide.

**`.scratch/erweiterungen/issues/`**

| Ticket | Verlangt | Stand |
| --- | --- | --- |
| 35 · Fähigkeiten im Hauptprozess für Nutzer-Erweiterungen über den Erweiterungs-Host | Nutzer-Erweiterungen bieten Fähigkeiten im Hauptprozess über den MessagePort an (zuerst nur `message-delivery`). | `stage: verify`, Status `ready-for-agent`; 6 von 6 Kriterien abgehakt |
| 38 · Glieder von `core` in die API heben | Tabelle Glied × Erweiterung × Grund, jedes Glied in die API v1 heben oder als „bleibt Kern“ begründen, dazu die Entscheidung zu Fähigkeiten im eigenen Namensraum. | `stage: backlog`, Status `ready-for-agent`, blockiert von 31; 0 von 7 Kriterien (Kommentar vom 21.12.2026) |
| 48 · Aktivierung, Filter und Pflichtprüfungen im Host verbinden | Ein Weg im Host für Aktivierung, Filter und Pflichtprüfungen; Abschalten und Startfehler beenden Beiträge, Abos und Timer. | Status `needs-triage`; 2 von 3 Kriterien, offen das Beenden bei Abschalten und Startfehler |
| 49 · Anbieter und Aktivierungsstatus im Fenster angleichen | Das Fenster zeigt Anbieter und Aktivierung so, wie der Host sie führt. | Status `needs-triage`, blockiert von 48; 0 von 3 |
| 50 · Lesen und Eingreifen für Erweiterungen verbindlich abgrenzen | Grilling: wer nur liest und wer eingreift; Ergebnis ist ADR 0040. | `stage: verify`, Status `needs-triage`; 3 von 3 |
| 51 · Reine Anzeigen ohne Eingriffsmöglichkeit anbinden | Anzeigen lesen Workflow-Ereignisse, ohne eingreifen zu können. | `stage: verify`, Status `needs-triage`, blockiert von 48 und 50; 3 von 3 |
| 56 · Entwurf der Host-Dienste | Der Plan nennt jeden Dienst mit Schnittstelle, wie das Manifest ihn anfordert und wer ihn erteilt, die Rechte auf Operationen (Art `plugin`), Slots, Interceptors und je Eintrag der 122 das Ziel; geprüft mit `review-plan loesung`. | Status `ready-for-human` (Grilling) |
| 57 · Host-Dienste bauen | Kern- und Nutzer-Erweiterung fordern denselben Dienst gleich an; nicht Angefordertes ist unerreichbar; Nutzer-Erweiterung erst nach Freigabe; Typenpaket und Doku. | Status `needs-info`, blockiert von 56 und workflow-board/68 |
| 58 · Kern-Erweiterungen rufen Fachliches über den Katalog | Fachliche Einträge je Erweiterung entfernt, `probe:remove` je Erweiterung, betroffene E2E. | Status `needs-info`, blockiert von 56, agenten-zugriff/48, workflow-board/72, git/09, agent-inbox/63, design-studio/31, sessions/73, app-rahmen/122 |
| 59 · Die Erlaubnisliste ist leer | 0 Einträge oder Entscheidung des Nutzers; `CoreContext.core` weg; Beispiel-Erweiterung in einem Ordner ohne Listeneintrag; Doku. | Status `needs-info`, blockiert von 57, 58, 38 |

Für den Schnitt wichtig: In den Blockern von 58 fehlen kosten/22 (Anbieter, Konten; acht Einträge, 58c), sessions/71 und agent-harness/11 (Schreibreservierung, Züge; sessions/73 deckt nur `start`, `end`, `rename`), always-on-agents/33, native-agent-sessions/105, app-rahmen/127 und dateien/94. Für Prompts und für das Leasing eines Terminals habe ich in der Tickettabelle des Plans kein Ticket gefunden. erweiterungen/40 („Port `autopilotQuestions` der Inbox prüfen oder entfernen“) berührt 57c.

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

Berührungen: 02 und 06 ändern `GitFiles`, das 57g zu einem eigenen Port von Git macht; 09 ändert die Naht, aus der der Dienst `files` entsteht, und sollte vor 57a entschieden sein; 08 entscheidet mit, wo die Ports von Git liegen.

## 8 · Fläche außerhalb der 122

Die Lint-Regel liest nur `src/main/ipc/plugins/<id>/index.ts` und löst nur Schnittstellen auf, die in derselben Datei stehen. Was sie nicht sieht:

| Was | Wo | Warum es zählt |
| --- | --- | --- |
| Neun Ports der Interaktionen (`InteractionPorts`): `canonicalPath`, `interactionsTool`, `interactionGuests`, `interactionPackages`, `interactionSnapshots`, `interactionFileCopies`, `networkTransport`, `interactionExportRenderer`, `interactionExportFiles` | erklärt in `src/main/ipc/plugins/interactions/parts.ts`, also außerhalb von `index.ts` | Sie fehlen in der Liste; die wahre Zahl ist 131 statt 122. Für `networkTransport` gibt es keinen Adapter. |
| `bindGit(internals)` mit `GitInternals = { cli, files, worktrees, setupApprovals, reviews }` | `src/main/ipc/plugins/git/service.ts:173` (Typ) und `git/index.ts:55` → `src/main/ipc/plugins/git-assembly.ts:9` → `src/main/app/phases/work.ts:35-48` | Der Haupt-Teil von Git bekommt den rohen `GitCli` und `GitFiles` als Argument, an `core` vorbei. |
| `systemMonitorMain(traces.openMonitor)` | `src/main/ipc/plugins/index.ts` | Ein Zugang zur Diagnose als Closure. |
| Das Bündel `assistants` | `src/main/ipc/routes/all.ts:131-137` | Zehn Teile des Kerns unter einem Eintrag: Anbieter, `registry`, `files`, `dialog`, `scopeOf`, Leasing, Prompts, `providers`, `policy`, Konten. |
| Ganze Objekte statt Teile | `core-fields.ts` | Ein Blatt `true` reicht das ganze Objekt durch; `Pick` im Typ gilt zur Laufzeit nicht. Beispiel: `guests.studio` ist das ganze `GuestTabs`. |
| Direkte Importe von Kern-Modulen in Haupt-Teilen | u. a. `publish` und `broadcaster` (`src/main/page/publish`), `WindowPart`, `environmentPathIn` (`ipc/routes/window`), Vorschau-Funktionen aus `src/main/explorer` (canvas), `src/main/studio` (interactions: `createPrototype`, `prototypeEntry`), `src/main/workflow` (inbox), `windowQuestions`, `startCancels` (git) | Kopplung ohne Glied; die Probe „Entfernen“ sieht sie nicht, weil der Kern bleibt. |
| Der Behälter `contributions` | `src/main/ipc/plugins/contributions.ts` | Inbox und Interaktionen hängen über ihn in beide Richtungen aneinander. |
| Zustand des Kerns, den eine Erweiterung ohne Methode ändert | harness-details kürzt Einträge, die `nativeSessions.relations()` liefert | Schreiben am Tor vorbei. |
| `createPullRequests` an drei Stellen außerhalb der Erweiterung | `ipc/routes/pr-automation.ts:9`, `app/autopilot-parts.ts:65`, `app/pr-removal.ts:71`, dazu `project-map.ts:45` | Der Kern baut Fachliches der Erweiterung selbst; abgeschaltet lebt es weiter. |

Vorschlag: Ticket 59 bekommt dafür eigene Kriterien (Frage 10).

## Was ich nicht vollständig gelesen habe

- **Aufrufstellen der Erweiterungen:** `interactions/index.ts` ab Zeile 140 und `inbox/index.ts` ab Zeile 200 habe ich nicht selbst gelesen; die genutzten Methoden von interactions, inbox, design-studio, studio-assistants, git, worktrees und pull-requests stammen aus den Berichten von vier lesenden Unteragenten, nicht aus eigenem Lesen jeder Stelle. Stichproben habe ich gemacht, eine volle Gegenprüfung nicht.
- **Nicht verfolgt** (auch von den Unteragenten nicht): die Interna von `GuestTabs`; `read-only-reply` der Inbox nach Zeile 90; die Interna der Adapter; welche Methoden von `internals.cli` und `internals.files` unter `src/main/git/*` genutzt werden; die Aufrufer der Fähigkeiten `message-delivery` und `review-threads`; `policy.turns` im Einzelnen; `InteractionStore` je Operation.
- **Spalte „Zugriffe in `index.ts`“:** gezählt nur in `index.ts` nach der Regel der Lint-Prüfung, nicht über alle Dateien der Erweiterung.
- **`docs/erweiterungs-api.md`:** ganz gelesen, aber die Zeilen 237 bis 266 und 325 bis 356 nur mit bei 600 Zeichen abgeschnittenen Zeilen.
- **Nur in Auszügen gelesen:** `src/shared/extension-api/manifest.ts`, `api.ts`, `guards.ts`; ADR 0047 (Kopf und Entscheidung); der Plan `zielarchitektur.md` (Abschnitte Plugin-Modell, Einstellungen, Entscheidungstabelle in Treffern, Reihenfolge), nicht der ganze Text.
- **Nicht selbst gelesen:** `service-contributions.ts`, `autopilot-parts.ts`, `host-parts.ts`, `git-assembly.ts`, `src/shared/plugins/define.ts`, `registry.ts`, `src/renderer/src/plugins/define.ts` (nur Treffer einer Suche).
- **Tickets:** von 35, 48 bis 51 und kern-und-ports/02 bis 09 Kopf, Status und Kriterien; die Texte darunter nur überflogen. Von workflow-board/72, git/09, agent-inbox/63, design-studio/31, sessions/73, app-rahmen/122 und agenten-zugriff/48 nur Titel und Status.
- **Nicht geprüft:** ob die vorgeschlagenen Namen von Operationen (`inbox.question.show`, `studio.prototype.reveal`) zu den Einordnungen der Bereiche passen, die parallel entstehen; ob die Dateien der neun Profil-Dokumente sich ohne Migration unter einen Dienst `profile` legen lassen.
