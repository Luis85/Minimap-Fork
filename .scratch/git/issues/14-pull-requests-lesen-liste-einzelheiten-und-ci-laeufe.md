---
stage: verify
---

# 14: Pull Requests lesen: Liste, Einzelheiten und CI-Läufe

**What to build:** Ein Aufrufer liest die Pull Requests einer Umgebung, die Einzelheiten eines Pull Requests und seine CI-Läufe mit Protokollen, ohne Fenster.

**Type:** task

**Blocked by:** agenten-zugriff/54, workflow-board/68, 13

**Status:** ready-for-agent

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 9 · Entscheidungen 76, 116, 124, 143, 146, 97, 107, 200, 288

**Anforderungen:** A2, A4, A5

Einträge (4): `pullRequests.list`, `pullRequests.inspect`, `pullRequests.workflows` und seit Pull Request #336 `pullRequests.cancel` ([Tabelle zu #336](../../architecture/research/einordnung/c-azure-devops.md)). Einordnung je Eintrag: [Tabelle](../../architecture/research/einordnung/a-git.md), Gruppe G5. Präfix der Operationen: `pullRequests.*` (E146). Abweichung von der Erhebung: G5 ist in vier Gruppen geteilt, weil `pullRequests.change` nach E124 je Art eine Operation wird und `approve` und `merge` dem Menschen vorbehalten sind. Nicht in der Tabelle: #333 ergänzt im Vertrag `pull-requests.watch-state`, `read-now`, `claim` und `release-claim`, #358 zwei Fähigkeiten zum Lesen von Pull Requests; das zweite Kriterium ordnet sie vor dem Bau ein.

**Wartet auf:** Pull Request #333 (Autopiloten) in `main` (E143; #358 ist seit dem 24. Dezember in `main`)

Ein gekoppeltes Gerät ruft von den Operationen dieses Tickets nur `pullRequests.list` und `pullRequests.inspect`, mit Namen und Zustand der Checks (E200, agenten-zugriff/49). `pullRequests.workflows` steht in keiner Form in seiner Liste.

**Entschieden (AD12, E288):** Ein Agent liest mit `see` auch die Einzelheiten eines Pull Requests bei Azure DevOps, ohne dass ein Mensch klickt, nur über die bestätigte Verbindung. Das ist eine Folgerung: Der Nutzer hat bejaht, dass dort dasselbe gilt wie bei GitHub, gefragt nach Abgleichen und Schreiben.

## Abnahmekriterien

- [x] Jeder Eintrag der Gruppe ist eine Operation des Katalogs mit Wirkung, Stufe und Antwortform aus der Tabelle, oder er fällt auf die dort genannte Operation. Die Route des Fensters ruft denselben Handler durch das Tor; die CLI liefert gegen einen Kern ohne Fenster dasselbe Ergebnis.
  - Prüfung: standard · Test je Operation: ein Handler, Fenster und CLI, gleiche Antwort · manual
  - Beleg: test · `pull-request-parity.test.ts` grün: je Operation Fenster und CLI mit gleicher Antwort; `serve-core.pull-requests.test.ts` grün: gegen den Kern ohne Fenster; `plugins/pull-requests/operations.test.ts` grün: die Route behält Kennung und Antwortform · faa1714a
- [x] Vor dem Bau ist je Eintrag am Dienst bestätigt, dass Einordnung und Stufe der Tabelle stimmen. Jede Abweichung steht mit Grund unter `## Comments`, und die Tabelle ist nachgeführt.
  - Prüfung: critical · Kommentar im Ticket; geänderte Zeilen der Tabelle im Diff · manual
  - Beleg: commit · Bestätigung im Ticket und in der Tabelle, vor dem Bau; Abweichungen bei Präfix, CI-Läufen und den Einträgen aus #333 · 465466f2
- [x] Jede Operation nimmt die Umgebung vom Aufrufer oder als Argument (agenten-zugriff/54), läuft ohne Fenster und berührt nur Daten dieses Ordners.
  - Prüfung: critical · Test im Zusammenbau ohne Fenster und mit zwei Ordnern · manual
  - Beleg: test · `serve-core.pull-requests.test.ts` grün: alle sieben Operationen in zwei Ordnern ohne Fenster, der Pull Request des anderen ist `missing`; `plugins/pull-requests/stack.test.ts` grün: Ein Agent im einen Ordner sieht keine Ansprüche des anderen · faa1714a
  - Beleg: test · `plugins/pull-requests/data-folder.platform.test.ts` grün: Probe in jeder Lage zu Minimaps Datenordner, auch am Ort im Hauptordner und unter dem alten Namen · faa1714a
  - Beleg: test · `plugins/pull-requests/data-folder.platform.test.ts` und `pull-requests/seen-pull-request.test.ts` grün: auch Notizen, Beschreibungen und Blocker nennen nichts aus dem Datenordner · 48485292
  - Beleg: test · `plugins/pull-requests/data-folder-spaces.platform.test.ts` und `data-folder/named.test.ts` grün: auch ein Datenordner mit Leerzeichen im Pfad fehlt in jedem Text · cb7e1417
- [x] Ein Aufrufer unter der Stufe der Tabelle wird mit einem geschlossenen Grund abgewiesen; keine Antwort enthält ein Geheimnis (Schlüssel, Token).
  - Prüfung: standard · Test je Art von Aufrufer und Stufe · manual
  - Beleg: test · `pull-request-parity.test.ts` grün: ohne Stufe und mit „Ansicht“ `access-pending`, und `gh` wird nicht gerufen; das Protokoll kommt ohne Token an · faa1714a
- [x] `pullRequests.workflows` wird je `op` eine Operation (E116): `list` und `logs` lesen und stehen hier; `rerun` und `failed` stehen in 20.
  - Prüfung: standard · Test je `op` · manual
  - Beleg: test · `plugins/pull-requests/operations.test.ts` und `pull-request-parity.test.ts` grün: `list` und `logs` fragen je ihre Operation, `rerun` geht weiter direkt an GitHub und steht nicht im Katalog · faa1714a
- [x] Die Operationen trägt die Kern-Erweiterung `pull-requests` bei; abgeschaltet fehlen sie in `catalog.list`. Ohne Netz zeigt `pullRequests.list` den letzten Stand mit seiner Zeit. `pullRequests.inspect` nennt den Grund, auch neben einem lokalen Vergleich: bei GitHub `offline`, bei Azure DevOps den der Plattform (heute `unavailable` oder `timeout`; `az` kennt kein `offline`). `pullRequests.workflows`, nur bei GitHub, antwortet mit `offline`. Keine antwortet mit einer leeren Liste.
  - Prüfung: standard · Test mit dem Schalter der Erweiterung; Test ohne Netz je Operation und je Plattform · manual
  - Beleg: test · `plugins/pull-requests/operations.test.ts` grün: abgeschaltet fehlen alle sieben, ein Aufruf ist `extension-off`; `pull-request-parity.test.ts` grün: Liste mit letzter Zeit, `offline` bei GitHub für Einzelheiten, Läufe und Protokoll, `timeout` und `unavailable` bei Azure DevOps · faa1714a
- [x] Ein Pull Request nennt seine Plattform als Wort (`platform.kind`: `github` oder `azure-devops`), Repository und Nummer in deren Form; `pullRequests.list` nennt dazu die Plattform, zu der `origin` gehört. Kein Feld und keine Beschreibung der Operationen setzt GitHub voraus, wo beide gelten. Was es nur bei GitHub gibt (`pullRequests.workflows`), antwortet bei Azure DevOps mit einem geschlossenen Grund, nicht mit einer leeren Liste.
  - Prüfung: standard · Test je Operation mit einem Pull Request je Plattform und einem ohne · manual
  - Beleg: test · `pull-request-parity.test.ts` grün: beide Plattformen und einer ohne in Liste, Einzelheiten und CI-Läufen; Läufe außerhalb von GitHub sind `unsupported`, ohne Aufruf · faa1714a
- [x] Ist die Kern-Erweiterung `azure-devops` aus oder die Verbindung auf diesem Rechner nicht bestätigt, geht kein Aufruf an den Dienst. `pullRequests.list` zeigt den letzten Stand, und `pullRequests.inspect` nennt bei einem gekoppelten Pull Request den Grund (`switched-off`, `not-connected`), auch neben einem lokalen Vergleich. Dasselbe gilt für die übrigen Gründe der Plattform: Keiner wird still zu „nichts da“.
  - Prüfung: critical · Test je Grund; Test zählt die Aufrufe der Fähigkeit `pull-request-source` · manual
  - Beleg: test · `pull-request-parity.test.ts` grün: `switched-off`, `not-connected`, `other-project` und die übrigen Gründe neben dem lokalen Vergleich; 0 Aufrufe am Dienst, der abgeschaltete Anbieter wird nicht gefragt · faa1714a
- [x] `pullRequests.inspect` nimmt `local` und vergleicht dann nur lokale Commits, ohne die Plattform zu fragen. `call` und `pullRequests.cancel` gibt es im Katalog nicht: Bricht der Aufrufer ab oder endet seine Verbindung, endet der Abruf samt dem Programm der Plattform, und kein anderer Aufruf.
  - Prüfung: standard · Test: zwei gleichzeitige Abrufe, einer bricht ab; Test: `local` ohne Netz · manual
  - Beleg: test · `pull-request-parity.test.ts` grün: zwei gleichzeitige Abrufe je Plattform, nur `gh` oder `az` des abbrechenden endet; `local` ohne Netz fragt niemanden; weder `call` noch `cancel` im Katalog · faa1714a
  - Beleg: test · `pull-request-parity.test.ts` grün: Auch bei `pull-requests.claim` endet `gh` mit dem Aufruf · 48485292
- [x] `pullRequests.inspect` verlangt auf beiden Plattformen `see` und fragt sie für jeden Aufrufer (E288, Folgerung), Azure DevOps nur über die bestätigte Verbindung. Ein Aufruf liest einmal; einen Takt gibt es nicht (azure-devops/15). Was ein gekoppeltes Gerät bekommt (E200), steht in agenten-zugriff/49.
  - Prüfung: critical · Test je Plattform, mit gekoppeltem und ungekoppeltem Pull Request, und je Art von Aufrufer; Test zählt die Aufrufe an den Dienst (`az`), ohne bestätigte Verbindung null; der Anbieter wird je Aufruf höchstens einmal gefragt · manual
  - Beleg: test · `pull-request-callers.test.ts` grün: Mensch, Agent über MCP und Minimap-Agent, je Plattform mit und ohne Kopplung; ohne bestätigte Verbindung 0 Aufrufe von `az` und höchstens eine Frage an den Anbieter; `pull-request-parity.test.ts` grün: ohne „Sehen“ `access-pending` · 8a4f379b
- [x] ADR `0057-azure-devops-lesen-ueber-die-az-cli` bekommt einen Nachtrag: „Sie laufen auf Klick“ gilt für den Menschen; ein Agent liest die Einzelheiten eines Pull Requests mit `see` auch ohne Klick (E288). A10 im Plan „Azure DevOps lesen“ verweist darauf.
  - Prüfung: review · Nachtrag und Verweis im Diff · manual
  - Beleg: commit · Nachtrag in ADR `0057` und Verweis an A10 im Plan „Azure DevOps lesen“ · faa1714a

## Comments

- 2026-12-25 (ABGLEICH-4): Pull Request #333 hat dem Fenstervertrag weitere lesende Einträge gegeben, die dieses Ticket noch nicht nennt: `pull-requests.claims` (die bekannten Ansprüche aller offenen Ordner für den Stapel, ohne GitHub neu zu lesen, workflows/90) mit dem Ereignis `pull-requests.claims-changed`. Es gehört zu den Einträgen, die das zweite Kriterium vor dem Bau einordnet, neben `watch-state`, `read-now` und `claim`. Zu klären ist dabei: Die Antwort geht heute über den Ordner des Aufrufers hinaus, das dritte Kriterium verlangt Daten nur dieses Ordners.
- 2026-12-25 (ABGLEICH-4): Das Label `fastlane` liest dieses Ticket nur, etwa in `pullRequests.list`. Setzen und Entfernen ist dem Menschen vorbehalten (E264, ergänzt E124 und E258); keine Operation dieses Tickets ändert es.
- 2026-12-25 (Entscheidung des Art-Directors): `pull-requests.claims` geklärt. Für Agenten filtert die Operation auf den Ordner des Aufrufers, wie das dritte Kriterium es verlangt; das Fenster behält die ganze Sicht. Dazu ein Test: Ein Agent mit Freigabe für Ordner A sieht nichts aus Ordner B.
- 2026-12-25 (Entscheidung des Nutzers, `azure-pull-requests-agent`): AD12 ist beantwortet (E288). Das Kriterium zu `pullRequests.inspect` an Azure DevOps ließ bis dahin nur `owner` und ein Gerät an den Dienst; jetzt genügt `see` wie bei GitHub. Gefragt war nach Abgleichen, Pushen, Veröffentlichen und Kommentieren; das Lesen der Einzelheiten folgt daraus. Neu ist das Kriterium zum Nachtrag in ADR `0057`, der erst mit dem Merge von #336 in diesem Branch liegt.
- 2026-12-25 (Einordnung von #336): Vier Kriterien neu, eines angepasst: „Ohne Netz `offline`“ gilt nur noch für GitHub, weil `az` diesen Grund nie nennt; bei Azure DevOps steht der Grund der Plattform (`unavailable`, `timeout`). `pullRequests.list` braucht kein Netz und zeigt auf beiden Plattformen den letzten Stand. Ohne Netz sagt `workflows` bei GitHub heute noch `forbidden`, weil das Konto nicht zu lesen ist (`src/main/adapters/github-cli/actions.ts`); die Forderung nach `offline` gab es schon vor #336 und bleibt. `PullRequest.github` heißt jetzt `platform`; `inspect` nimmt `call` und `local`, und `cancel` ist ein neuer Eintrag. `watch-state`, `read-now`, `claim`, `release-claim`, `claims` und `set-fastlane` kennen nur GitHub (Nachtrag in ADR `0058-pull-requests-ueber-eine-plattform`); ob Azure DevOps folgt, ist azure-devops/15.
- 2026-12-26 (vor dem Bau, am Dienst bestätigt): `pullRequests.list` und `pullRequests.inspect` sind lesend mit `see`, wie die Tabelle sagt. Abweichungen mit Grund, auch in der [Tabelle](../../architecture/research/einordnung/a-git.md) unter „am Dienst bestätigt für git/14“:
  - **Präfix:** Die Operationen heißen `pull-requests.*`, nicht `pullRequests.*`. E146 nimmt das Präfix aus der Kennung der Kern-Erweiterung, und die heißt `pull-requests`; das Übersetzen lehnt ein anderes ab. So hießen schon die Kanäle des Fensters. agenten-zugriff/49 und 53 meinen mit `pullRequests.list` und `pullRequests.inspect` diese zwei.
  - **CI-Läufe:** Aus `op: list` und `op: logs` werden `pull-requests.workflow-runs` und `pull-requests.workflow-logs`. Beide nehmen die Kennung des Pull Requests statt Repository und Nummer: Einer ohne Plattform hat keine, und die Antwort soll auch dann ein Grund sein.
  - **Einträge aus #333:** `watch-state` und `claims` sind lesend mit `see`, aber Ströme, weil das Fenster ihre Änderungen heute als Ereignis bekommt. `claim` ist lesend mit `see`. `read-now` ist nicht lesend: Es schreibt den gemerkten Stand und weckt Autopiloten, also `control` und Sache von 20. `release-claim` schreibt auf GitHub und gehört ebenfalls nach 20; Vorschlag dort: nur der Mensch (ADR `0052`).
  - **#358:** Die zwei Fähigkeiten sind keine Einträge des Vertrags; sie löst agenten-zugriff/53 ab.
- 2026-12-26 (Bau, `faa1714a`): Sieben Operationen stehen; wie sie arbeiten, sagt `docs/architecture.md` unter „Pull Requests lesen“. Entscheidungen und Grenzen:
  - **Fenster:** Kennungen und Antwortformen bleiben. `pull-requests.workflows` nimmt zusätzlich `pr`, die Kennung des Pull Requests. Der Stand des Lesens und die Ansprüche kommen jetzt als Ströme statt als Anfrage und Ereignis. Ohne Netz oder Anmeldung nennen die CI-Läufe `offline` oder `signed-out` statt `forbidden`, auch vor einem Neustart; die Ansicht zeigt dafür weiter denselben Satz.
  - **Datenordner:** Für jeden außer dem Besitzer fehlen Worktrees, Tickets (auch ihre Zeile in der Beschreibung), Dateien im Diff unter beiden Namen und Kommentare daran. Ein Thread nennt keine Datei: Fehlt ein Kommentar, fehlen darum alle Threads. `dirty` nennt keinen Pfad und bleibt. (Berichtigt: Hier stand dasselbe von Notizen; das war falsch, siehe die Nacharbeit unten.)
  - **Worktrees:** Der Dienst liest die Liste bei jedem Aufruf selbst mit Git und braucht keinen Beobachter; ein erster Blick ist nicht abzuwarten. Lässt sie sich nicht lesen, zählt wie bisher nur der Hauptordner, ohne Hinweis.
  - **Anderes `origin`:** Gehört `origin` inzwischen zu einer anderen Plattform als der gekoppelte Pull Request, steht nur der lokale Vergleich da, ohne `remoteProblem`. Das war schon so (`src/main/adapters/git-cli/pr-git.ts`); ein Grund dort änderte das Fenster.
  - **Größe:** Eine Antwort über 4 MiB, etwa mit einem sehr großen Diff, bekommt ein Agent als `reply-too-large`; das Fenster bekommt sie.
  - **Gerät:** Die Art `device` gibt es am Tor noch nicht (agenten-zugriff/49); Remote Control liest unverändert über seine Fähigkeit.
  - **Wort zu `stale`:** heißt in CLI und Einstellungen jetzt für alle Operationen „nicht mehr aktuell“ statt „Schritt nicht mehr aktuell“; ein Grund hat im ganzen Katalog ein Wort.
  - **Projekt-Kit:** `packages/project-kit/kit.mjs.txt` ist neu gebündelt, weil `prFileSchema` das Feld `from` bekam; Befehle und Ausgabe sind gleich.
- 2026-12-26 (Frage zum Kriterium über beide Plattformen, darum offen): Seine Prüfung verlangt ohne bestätigte Verbindung null Aufrufe der Fähigkeit `pull-request-source`. Belegt sind null Aufrufe am Dienst (`az`). Die Fähigkeit selbst wird einmal gefragt, denn sie prüft die Verbindung und nennt `not-connected`; ohne diese Frage gäbe es den Grund nicht, den das Kriterium davor verlangt. Alles andere daran ist gebaut und in `pull-request-parity.test.ts` grün. **Empfehlung:** die Prüfung auf „Aufrufe am Dienst“ ändern und abhaken.
- 2026-12-26 (Frage an 20): `pull-requests.read-now` und `pull-requests.release-claim` stehen dort noch nicht in den Kriterien. **Empfehlung:** `read-now` mit `control`, `release-claim` nur für den Menschen (ADR `0052`).
- 2026-12-26 (nicht geprüft): E2E, Build samt Einstiegsbudget, die laufende App, echte Aufrufe an GitHub und Azure DevOps, macOS und Windows. In diesem Container bleiben `pull-requests/service.test.ts` und 28 Tests unter `azure-devops/` rot, vor und nach der Änderung dieselben 29.
- 2026-12-26 (Nacharbeit aus der unabhängigen Prüfung): Alle vier Befunde stimmten und sind behoben, je mit einem Test, der ohne die Behebung scheitert.
  - **Notizen:** Das Fenster schreibt Pfade hinein. Für jeden außer dem Besitzer fehlt der Ausschnitt, wenn seine Datei zu ist oder nicht feststeht, etwa bei einer Auswahl bis in die nächste Datei. Dieselbe Schwäche hatten Text und Antworten der Notiz: Zeilen mit einem gesperrten Pfad fehlen, nach dem Ticket eines geprüften Kriteriums auch dessen Wortlaut. Die Notiz selbst bleibt, denn Antworten zählen nach ihrer Folge.
  - **Beschreibung und Blocker:** Jede Zeile mit einem gesperrten Ticket fehlt, in jeder Schreibweise von `ticketsIn`, dazu als Link aus der Akte, als Adresse und als voller Pfad; ebenso in `description` und `discussion.description` von `pull-requests.inspect`. Ein Blocker, der so etwas nennt, fehlt ganz.
  - **CI-Läufe:** Ein Datensatz in zwei Fassungen oder mit Schaden hindert sie nicht mehr, solange er GitHub nennt. `pull-requests.inspect` sagt weiter `copies` oder `damaged`, wie vor diesem Ticket.
  - **Anspruch:** Bricht der Aufrufer `pull-requests.claim` ab, endet sein `gh`, und kein weiteres beginnt. Der Grund ist `unavailable`: `cancelled` kennt der Vertrag des Fensters dort nicht, und der Aufrufer ist fort.
  - **Grenzen:** Hat GitHub den Diff geliefert, nennt das Fenster im Zitat keine Datei; ein Agent sieht solche Ausschnitte darum nie, ebenso wenig einen, der mitten in einer Zeile beginnt. Erkannt werden nur Pfade mit `/`: Ein Dateiname ohne Ordner oder sein Inhalt, von Hand in einen Text geschrieben, bleibt stehen, ebenso ein Pfad mit `\`. War eine Datei vor einer Umbenennung gesperrt, sagt das Zitat davon nichts.
- 2026-12-27 (Entscheidung der Leitung zu E288): Der Empfehlung vom 26. Dezember ist gefolgt. Die Prüfung zählt jetzt die Aufrufe an den Dienst (`az`); der Satz zum gekoppelten Gerät gehört zu agenten-zugriff/49, dort gibt es die Art `device` erst. Damit ist das Kriterium belegt und abgehakt.
- 2026-12-27 (Nacharbeit aus der Prüfung von `2ad5c6b557`): Fünf Befunde sind behoben, je mit Test.
  - **Anspruch ansehen (P2-1):** Für jeden außer dem Besitzer liest `pull-requests.claim` nur und merkt sich nichts. Was das Fenster las, gilt nicht, wenn sich der Anspruch währenddessen änderte.
  - **Abrufe bei der Plattform (P2-2):** `src/main/pull-requests/fetches.ts` lässt je Umgebung höchstens vier zugleich zu, drei davon für andere als den Menschen; seine gehen vor. Gleiche laufende werden einer; er endet, wenn niemand mehr auf ihn wartet. Geteilt wird die ganze Antwort der Plattform, gefiltert wird danach je Aufrufer. Einen passenden Baustein gab es nicht: `createSerially` kennt weder mehrere Plätze noch Vorrang noch Teilen. agenten-zugriff/53 kann `createFetches` nutzen.
  - **Gründe der CI-Läufe (P2-3):** Bleibt eine Antwort aus, kommt der Grund von `gh`, neu auch `rate-limit`; `stale` heißt nur noch, dass GitHub einen anderen Commit nannte.
  - **Gesperrte Pfade (P2-4):** Zeilen mit einem gesperrten Pfad fehlen auch in Titel, Commits, Kommentaren und Threads, in Beschreibungen jetzt auch, wenn es kein Ticket ist. Nennt ihn die erste Zeile eines Commits oder Threads, fehlt dieser ganz.
  - **Datenordner-Test (P2-5):** Im gesperrten Ordner ist auch `claim` `outside-scope`; der Test zählt jeden Dateizugriff und jede Frage an die Plattform. Die zwei Ströme antworten dort weiter mit dem, was Minimap schon weiß, ohne eine Datei zu öffnen.
- 2026-12-27 (Hinweis für agenten-zugriff/49 und 53, P2-6, hier nicht geändert): Im Katalog heißen die Operationen `pull-requests.list`, `.inspect`, `.workflow-runs` und `.workflow-logs`. Für ein Gerät sind beide `workflow-*`, `claim`, `watch-state` und `watch-claims` ausdrücklich zu verbieten. `worktree`, `damage.folder` und `damage.shown` sind absolute Pfade und müssen in seinen Antworten fehlen.
- 2026-12-27 (Grenzen):
  - `maskText` erkennt `npm_…`, `glpat-…` und `AWS_SECRET_ACCESS_KEY` nicht; das war schon vor diesem Ticket so und bleibt hier.
  - `pull-requests.inspect` nennt an der Anfragegrenze von GitHub weiter `offline` (`unreachable` in `pr-remote.ts`). **Empfehlung:** in einem eigenen Ticket angleichen, denn es ändert auch den Satz im Fenster.
  - Das Protokoll eines CI-Laufs wird nicht nach Pfaden durchsucht, nur nach Geheimnissen.
  - Ist ein Titel ganz weggelassen, bleibt er leer; `id` und `branch` nennen den Pull Request weiter.
- 2026-12-27 (nicht geprüft): E2E, Build, die laufende App, echte Aufrufe an GitHub und Azure DevOps, macOS und Windows. Die Typprüfung aller Teile ist grün.
- 2026-12-27 (zweite Nachprüfung): Alle drei Befunde stimmten und sind behoben, je mit einem Test, der ohne die Behebung scheitert.
  - **Datenordner mit Leerzeichen im Pfad (P2):** Zusätzlich zur Suche nach Pfaden prüft `DataFolder.namedIn` jede Zeile auf den Datenordner selbst: als vollen Pfad und ab Umgebung, oberstem Ordner, Hauptordner und Worktree, auch mit `%20`, `\ `, umgekehrten Schrägstrichen, `a/` und `file=`. Das gilt für Titel, Beschreibungen, Blocker, Commits, Kommentare, Threads, Notizen, ihre Antworten und Zitate. Test: `plugins/pull-requests/data-folder-spaces.platform.test.ts`, mit dem Pfad wie auf macOS und mit `daten`.
  - **Geteilter Abruf (P2):** Jede Frage liest den lokalen Stand vorher selbst (`PullRequestGit.stand`: Branchspitzen, auch die von `origin`, lokale Änderungen, Adresse von `origin`) und teilt nur einen Abruf mit demselben. Nachbarstelle: Nach „Commits holen“ (`fetchCommits`) teilt niemand mehr einen Abruf von davor. Test: `pull-requests/shared-reading.test.ts`, am echten Git `pr-git.test.ts`.
  - **Platz für das Fenster (P3):** Ein Abruf des Menschen hat immer einen Platz, gleich wie viele Agentenabrufe laufen. Mehrere seiner eigenen warten weiter aufeinander, sobald alle vier Plätze belegt sind. Test: `pull-requests/fetches.test.ts`.
  - **Nicht geändert:** `workflow-runs`, `workflow-logs` und `claim` hängen an Repository und Nummer, nicht am lokalen Stand; dort bleibt der Schlüssel.
  - **Grenzen:** Ein Verweis in den Datenordner, dessen eigener Name Leerzeichen hat, wird in einem Text nicht erkannt, ebenso `~/…`, wenn der Benutzerordner nicht die Umgebung ist. Ein Nachbarordner, dessen Name mit dem des Datenordners und einem Leerzeichen beginnt (`Minimap Alt`), fehlt mit. Die Grenze von oben zu Pfaden mit `\` gilt für den Datenordner selbst nicht mehr.
  - **Nicht geprüft:** E2E, Build, die laufende App, macOS und Windows; `pull-requests/service.test.ts` ist in diesem Container weiter rot.
- 2026-12-27 (Punkt der Leitung, gebaut): Ist das Fenster schon fort, gilt ein unbekannter Grund des Tors nur noch dann als `gone`, wenn er das Ende selbst nennt: `extension-off`, `environment-not-open`, `no-environment` oder `no-window` (`END_REASONS` in `src/main/ipc/routes/agent-operations.ts`). Jeder andere, etwa ein gescheitertes Schreiben (`operation-failed`, `write-failed`), bleibt als Fehler im Protokoll. Test: `gate-answers.test.ts`. **Grenze:** Bricht das Tor einen Aufruf ab, weil das Fenster ging, bevor der Handler begann, sagt es ebenfalls `operation-failed`; das steht darum wieder im Protokoll.
