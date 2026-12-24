# Azure DevOps lesen

Stand 23.12.2026 · Profil: komplex · Pull Request: [#336](https://github.com/MichaelKayos/Minimap/pull/336)

## Problem

Minimap zeigt Pull Requests und Checks nur für `github.com` (`src/main/pull-requests/records.ts`, `githubOf`; `src/main/adapters/github-cli/command.ts`, `GH_HOST`). Wer sein Projekt in Azure DevOps führt, sieht in Minimap weder dessen Backlog noch dessen Pull Requests und Pipelines. Annahme: Diese Nutzer wechseln dafür in den Browser. Wie viele es sind, ist unbekannt.

## Hypothese

Wir glauben, dass ein Entwickler mit verbundenem Azure-DevOps-Projekt drei Fragen in Minimap ohne Browser beantwortet: Welche Work Items sind offen? Welche Pull Requests warten? Warum ist die CI eines Pull Requests rot? Widerlegt ist sie, wenn er in einer beobachteten Sitzung für eine der drei den Browser braucht.

## Ziel

Ausgangswert: keine der drei Fragen geht in Minimap. Zielwert: alle drei, in einer Sitzung mit einem echten Nutzer und Projekt. Nutzer und Termin: unbekannt, weil es noch kein Projekt gibt (Entscheidung 9).

## Umfang

Kleinstes Inkrement: verbinden, Backlog als Markdown holen, Pull Requests in der bestehenden Ansicht zeigen, Policies und Pipeline-Läufe abrufen. Alles nur lesend.

Nicht enthalten: Work Items ändern oder anlegen; Pull Requests in Azure DevOps veröffentlichen, kommentieren, bewerten oder abschließen; Pipelines starten; Azure DevOps Server (lokal betrieben).

## Anforderungen

- **A1** · muss · Azure DevOps ist eine eigene Kern-Erweiterung, die sich in der Liste der Erweiterungen abschalten lässt. · Quelle: Nutzer, 23.12.2026
- **A2** · muss · Ein Ordner lässt sich mit genau einem Azure-DevOps-Projekt verbinden (Organisation und Projekt) und wieder trennen. · Quelle: Nutzer, 23.12.2026 („verbundenes Azure DevOps Projekt“)
- **A3** · muss · Zugriffe laufen über die az CLI mit der Anmeldung des Nutzers. Minimap speichert kein Token. · Quelle: Nutzer, 23.12.2026 (az cli); kein Token: Vorschlag nach dem Vorbild von [ADR 0021](../../../docs/adr/0021-chat-git-und-github.md)
- **A4** · muss · Auf Klick holt Minimap die Work Items des Backlogs und legt sie als Markdown unter `.minimap/azure-devops/` ab. Ein erneuter Abruf aktualisiert sie. · Quelle: Nutzer, 23.12.2026
- **A5** · muss · Pull Requests des verbundenen Projekts erscheinen in der bestehenden PR-Übersicht und PR-Detailseite. · Quelle: Nutzer, 23.12.2026
- **A6** · muss · Zu einem Pull Request aus Azure DevOps zeigt Minimap Policies und Pipeline-Läufe mit ihrem Status als Wort. · Quelle: Nutzer, 23.12.2026 („CI und Status“); Status als Wort: `AGENTS.md`
- **A7** · muss · Das Inkrement schreibt nichts nach Azure DevOps. · Quelle: Nutzer, 23.12.2026 (Auswahl „Nur lesen“)
- **A8** · muss · Bestehende PR-Datensätze mit GitHub bleiben ohne Änderung lesbar, und GitHub verhält sich wie bisher. · Quelle: abgeleitet aus „auf unserem bestehenden PR-Feature aufbauen“
- **A9** · muss · Fehlt die az CLI, ihre Erweiterung `azure-devops`, die Anmeldung oder das Recht am Projekt, nennt Minimap den Grund als Wort. Es installiert und konfiguriert nichts selbst. · Quelle: `AGENTS.md` (zurückhaltend gegenüber Werkzeugen)
- **A10** · soll · Abrufe laufen nur auf Klick und lassen sich abbrechen. Dabei bleiben Minimap und die GitHub-PRs bedienbar, und der letzte Stand bleibt mit Uhrzeit sichtbar. · Quelle: Messung im Dossier, [ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md)
- **A11** · muss · Minimap übergibt az als Organisation nur `https://dev.azure.com/<name>`, und nur für eine Verbindung, die der Nutzer auf diesem Rechner bestätigt hat. · Quelle: Review 23.12.2026, Befund 2; Wortlaut nach dem zweiten Review, weil az selbst weitere Microsoft-Dienste anspricht

## Entwurf

Grundlage: [ADR 0050](../../../docs/adr/0050-azure-devops-lesen-ueber-die-az-cli.md) (angenommen) und [Was die az CLI liefert](../research/azure-devops-lesen/az-cli.md). Kein Aufruf wurde an einer echten Organisation geprüft (Entscheidung 9).

**Zugang** (A3, A7, A9). Port `AzureDevOps` unter `core.ports` der Erweiterung, Adapter `src/main/adapters/azure-cli/`. Der Port kennt nur benannte lesende Vorgänge. Der Adapter startet az ohne Shell aus festen Orten, unter Windows `python.exe -X utf8 -IBm azure.cli`, sonst `az`; Arbeitsordner ist der Nutzerordner, nie das Projekt. Immer dabei: `--org`, `--project` (wo es ihn gibt), `--detect false`, `--output json`, `AZURE_EXTENSION_USE_DYNAMIC_INSTALL=no`, Telemetrie aus. Zeitgrenze 90 s je Aufruf, höchstens zwei Aufrufe zugleich, Abbrechen beendet az samt Kindprozessen. An az gehen nur aufgezählte Umgebungsvariablen: System- und Nutzerordner, `PATH`, `AZURE_CONFIG_DIR`, `AZURE_EXTENSION_DIR`, `AZURE_DEVOPS_EXT_CONFIG_DIR`, unter Linux `DBUS_SESSION_BUS_ADDRESS` und `XDG_RUNTIME_DIR`, Proxy und Zertifikate (`HTTPS_PROXY`, `NO_PROXY`, `REQUESTS_CA_BUNDLE`) und, wenn gesetzt, `AZURE_DEVOPS_EXT_PAT`; keine davon steht je in Protokoll oder Fehlertext. Bodys für `invoke` stehen in einer privaten Datei unter den App-Daten und werden danach gelöscht. Antworten liest Valibot. az ersetzt einen Wert, der mit `@` beginnt, durch den Inhalt der genannten Datei, auch in `--project=@pfad` und `project=@pfad` (lokal nachgestellt). Darum lehnt der Adapter jeden Wert von außen ab, der mit `@` beginnt. Antworten sind auf 32 MB je Aufruf begrenzt, darüber gilt `unavailable`. Eine Ablehnung der Anmeldung (401, auch ein abgelaufenes Token) gilt als `signed-out`. Gründe: `program-missing`, `extension-missing`, `signed-out`, `not-found-or-denied` (ein Grund, weil der Dienst beides nicht trennt), `timeout`, `cancelled`, `too-many`, `unavailable`.

**Verbindung** (A2, A11). `.minimap/azure-devops/connection.json` mit `version`, `organization` und `project`, im Repository geteilt, ohne Konto und Geheimnis. az schickt die Anmeldung an jede Adresse, die es als `--org` bekommt (`services.py`, `get_base_url`). Darum:

- `organization` ist nur der Name (Buchstaben, Ziffern, Bindestrich), nie eine Adresse. Der Adapter baut `https://dev.azure.com/<name>` selbst. Aus `origin`, auch in der Form `visualstudio.com`, übernimmt Minimap nur Name, Projekt und Repository.
- `project` hat ein eigenes Schema: 1 bis 64 Zeichen, kein `@` am Anfang, keine Steuerzeichen und keines der Zeichen, die Azure DevOps in Projektnamen verbietet. Ein ungültiger Wert gilt als keine Verbindung.
- Während der Probe steht „Verbindung wird geprüft“ mit „Abbrechen“ da. Scheitert sie oder wird sie abgebrochen, bleibt weder Datei noch Bestätigung.
- Eine Verbindung gilt auf einem Rechner erst nach Bestätigung. Sie nennt Organisation und Projekt und die Folge für das Repository (Entscheidung 6). Gemerkt wird sie in den App-Daten für Ordner, Organisation und Projekt; ändert sich eines davon, etwa nach einem Pull, fragt Minimap neu. Ohne Bestätigung startet kein az-Aufruf mit `--org`.
- Minimap schreibt die Datei erst nach einer gelungenen Probe am Projekt. Trennen löscht diese Datei und die Bestätigung auf diesem Rechner; das Abbild bleibt liegen. Die Seite zeigt nur Dateien der aktuellen Verbindung, nach dem Trennen also keine.

**Backlog** (A4, A10). Ein Abruf liest Zustände je Typ, dann die Felder des Projekts, dann IDs, dann Pakete zu 200, und schreibt erst, wenn alles gelesen ist. Je Work Item eine Datei `.minimap/azure-devops/backlog/<id>.md` mit Herkunft (`source: azure-devops`, Organisation, Projekt), ID, Titel, Typ, Status, Kategorie, übergeordneter ID, Zuständig (nur Anzeigename; ist er selbst eine Mailadresse, bleibt das Feld leer), Iteration, Bereich, Adresse, Revision, `schema_version` und Prüfsumme im Frontmatter, darunter Beschreibung und Abnahmekriterien. Grenze 2000 Work Items, darüber `too-many` statt eines stillen Teilstands.

- Es gibt keine Indexdatei. Eigene Dateien erkennt Minimap am Frontmatter (Herkunft, Verbindung, ID gleich Dateiname); andere fasst es nie an. Ist `<id>.md` für ein offenes Work Item belegt, aber nicht zuordenbar (Merge-Konflikt, frühere Verbindung, neuere `schema_version`), nennt Minimap die Datei, und der Abruf gilt als unvollständig. Der Zeitpunkt des Abrufs steht in den App-Daten, damit ein Abruf ohne Änderungen nichts im Repository ändert.
- Entfernt wird nur, was Azure DevOps ausdrücklich als `Completed` oder `Removed` meldet. Rechte gelten je Bereich, also kann ein Work Item für eine Person nur unsichtbar sein. Minimap liest darum die IDs, die in der Abfrage fehlen, in eigenen Paketen nach; was dann nicht zurückkommt, bleibt liegen und wird als „nicht mehr sichtbar“ genannt.
- Reihenfolge: neue und geänderte Dateien schreiben, danach erledigte entfernen. Nach einem Abbruch stellt der nächste Abruf den Stand her.
- Je Ordner läuft ein Abruf, über alle Fenster. Direkt vor dem Schreiben prüft Minimap die Verbindung erneut; jedes Schreiben und Entfernen nutzt `expect` mit dem gelesenen Stand der Datei. Hat sich etwas geändert, wird die Datei nicht angefasst und genannt.
- Von Hand geändert ist eine Datei, deren Prüfsumme abweicht: über die ganze Datei ohne die Zeile der Prüfsumme, mit `\n` als Zeilenende. Minimap nennt diese Dateien und fragt, bevor es sie überschreibt oder entfernt.
- Der Index für Markdown-Verweise (`src/main/explorer/markdown-index.ts`, höchstens 5000 Dokumente) lässt `.minimap/azure-devops/backlog/` aus. Textsuche und Dateiliste zeigen die Dateien.
- Ein Abruf ändert die Arbeitskopie des offenen Ordners. Wie bei jeder Änderung gilt sie bis zum Commit als geändert, und Freigabe oder lokaler Merge eines PRs aus dieser Arbeitskopie warten so lange.
- HTML wird im Hauptprozess ohne neues Paket in einfaches Markdown gewandelt (Absätze, Überschriften, Listen, Links mit `http(s)`, Code, fett, kursiv; alles andere als Text). Bilder werden Links, nichts wird nachgeladen. Auch vorhandenes Markdown geht durch denselben Filter für rohes HTML. Ist das Format eines Feldes unbekannt, entscheidet, ob der Text HTML-Tags enthält. Die API-Version steht fest im Adapter (7.1). Titel, Bereich, Iteration und Name sind ebenso fremd: Sie gehen durch denselben Filter und nur über den YAML-Serialisierer ins Frontmatter. Eine Zeile über dem Text kennzeichnet den Inhalt als aus Azure DevOps übernommen.
- Seite „Azure DevOps“ im Ribbon: Liste mit Hierarchie, Typ und Status als Wort, Filter, Stand mit Uhrzeit, „Abrufen“ und „Abbrechen“; ein Klick öffnet die Datei. Sie liest nur Dateien, geht also ohne Netz, ohne az und ohne Bestätigung; die Bestätigung braucht erst „Abrufen“. Liegen Dateien vor, die dieser Rechner nie abgerufen hat, steht statt der Uhrzeit „Auf diesem Rechner noch nicht abgerufen“. Work Items mit einem Elternteil außerhalb der Liste stehen auf oberster Ebene.

**Pull Requests, neuer Ansatz** (Entscheidung 26; Vorschlag, noch nicht bestätigt). Er ersetzt die drei folgenden Abschnitte, soweit sie Azure neben GitHub stellen.

- Ein PR hat einen entfernten Teil mit `provider` (`github` oder `azure-devops`), Repository, Nummer, Zustand, Autor und Signalen. Er löst `github` in Vertrag und Oberfläche ab. Alte Zustände und Datensätze mit `github` bleiben lesbar.
- Ein Port für beide Dienste: Liste, Details, Kommentare, Koppeln, Veröffentlichen, Merge. `gh` und az sind je ein Adapter; der PR-Dienst wählt nach `provider`, ohne Datensatz nach `origin`. ADR 0050 hatte den Umbau von GitHub verworfen und ist dann zu ergänzen.
- Ein lokaler PR wird wie bei GitHub ausdrücklich gekoppelt, und die Kopplung steht im Datensatz. Damit entfallen die abgeleitete Zuordnung (Entscheidung 11), „ungeklärt“ und die Sperre des lokalen Merges.
- Checks erscheinen für beide Dienste an derselben Stelle und in derselben Form. „Abgleichen“ holt alle verbundenen Dienste; scheitert einer, bleibt der andere.
- Unterschiede der Dienste sind Eigenschaften des Adapters, keine Fälle in der Oberfläche.

**Pull Requests** (A5, A7, A8). Fähigkeit `pull-request-source` mit `list` und `inspect`, beide asynchron. Nur die Instanz des PR-Dienstes in der PR-Erweiterung ruft sie auf. Die übrigen (`autopilot-parts.ts`, `pr-removal.ts`, `pr-automation.ts`) lesen denselben gespeicherten Stand.

- Gespeichert wird die Azure-Liste im Profil unter einem eigenen, optionalen Schlüssel mit eigenem Zeitpunkt, nicht in `remote`. `PullRequest` bekommt ein optionales Feld `azure`; alte Zustände bleiben gültig. Im Datensatz `.minimap/pull-requests/<id>.md` steht nichts Neues.
- „Azure DevOps abgleichen“ ist eine eigene Aktion neben „GitHub abgleichen“. az läuft außerhalb der Projektsperre `busy`; nur das Übernehmen des Ergebnisses nimmt sie kurz.
- Gezeigt werden offene PRs aller Repositories des Projekts und die letzten 200 abgeschlossenen, mit dem Namen ihres Repositorys. An Regeln, die Branchnamen vergleichen (Anlegen, Abhängigkeiten, Aufräumen von Worktrees), nehmen nur PRs des Repositorys aus `origin` teil.
- Ein lokaler PR ist einem Azure-PR zugeordnet, wenn `origin` zum Repository passt und Quelle und Ziel gleich sind. Ein offener geht vor. Ein abgeschlossener gilt nur, wenn auch sein Quell-Commit der des lokalen PRs ist; sonst sperrte ein alter PR `develop` → `main` jeden neuen. Zwei offene sind „mehrdeutig“.
- Details zeigen zuerst den lokalen Vergleich und den letzten Azure-Stand. „Checks abrufen“ holt den neuen; ein Wechsel des PRs bricht ab. Den Diff liefert Git, wenn beide Commits lokal da sind, sonst nennt der Vertrag ausdrücklich „nicht verfügbar“, nie einen leeren Diff.
- `prReasons` bekommt die Gründe des Zugangs, die der Nutzer beheben kann (`program-missing`, `extension-missing`, `signed-out`, `not-found-or-denied`, `timeout`).
- Der Filter „Meine“ kennt nur das GitHub-Konto. Für Azure-PRs steht er in diesem Inkrement nicht zur Verfügung und sagt das.
- Ist die Erweiterung aus, verhält sich die PR-Ansicht wie ohne sie.

**Verhältnis zu [#324](https://github.com/MichaelKayos/Minimap/pull/324)** (gelesen am 23.12.2026, Stand `a31a62090`; seit dem 23.12.2026 gemergt und in diesem Branch). Das GitHub-Kontrollzentrum ist dort eine dünne Erweiterung mit `uses: ['pull-requests']`: keine eigenen Routen, alles läuft über den PR-Dienst und `GitHubClient`. Für Azure DevOps folgt daraus:

- Übernehmen: `usePrWorkspace`, der Slot `status` in `PrDetail.vue` für Policies und Läufe, `PluginPageLink`, `prState` und `matchesRequest` in `list.ts`.
- Anbieterneutral machen: `signals` (CI, Anfragen, Änderungswünsche, offene Threads) liegt in `githubSchema`, passt inhaltlich aber auch für Azure DevOps.
- Anpassen: `prState` nennt jeden PR ohne `github` „Unveröffentlicht“; das wäre für Azure DevOps falsch. Warteschlange, Zähler und Stapel des GitHub-Kontrollzentrums lesen alle PRs des Stores und würden Azure-PRs mitzeigen.
- Nicht wiederverwenden: `pull-requests.workflows` (`src/shared/pr-actions.ts`) verlangt `besitzer/repository` und kennt Protokolle und Wiederholen von GitHub Actions. Pipeline-Läufe bekommen eine eigene lesende Anfrage der Erweiterung.
- Verbindung und Backlog berühren #324 nur in den Listen der Erweiterungen und im Zusammenbau.

**Merge-Schutz** (A7). Der bisherige Code liest `!pr.github` als „lokal“. Ein gemeinsames Prädikat in `src/shared/` ersetzt das: lokal, GitHub, Azure oder ungeklärt.

- Ungeklärt ist ein PR, wenn der Ordner verbunden ist, `origin` zum Projekt passt und die Azure-Liste noch nie geladen wurde oder die Zuordnung mehrdeutig ist. Ebenso, wenn `origin` auf einen Azure-Host zeigt, Minimap die Adresse aber nicht lesen kann. Zu lesen sind auch die Kurzform `https://dev.azure.com/{org}/_git/{repo}` und alte Adressen mit `/DefaultCollection/`.
- Für Azure und ungeklärt lehnt der Hauptprozess Push, Veröffentlichen, Merge, Koppeln, Kommentieren, `approve`, `integrated` und eine neue Basis ab. Für jede weitere Aktion (`edit`, `assign`, `stage`, Notizen, Blocker, `schedule`) legt Ticket 06 vor dem Bau eine Tabelle fest: Aktion mal Zustand (lokal, GitHub, Azure mit und ohne Datensatz, ungeklärt). Sie ist zugleich die Testliste. Keine Aktion darf Erfolg melden und nichts speichern.
- Zu ändern im Hauptprozess und in shared: `pr-git.ts` (59, 75), `pr-interact.ts` (18), `github-cli/pr-remote.ts` (210), `state.ts` (88), `index.ts` (190, 227), `dependencies.ts` (9), `records.ts` (`writeRecord`), `project-graph.ts`, `pr-dependencies.ts` (`#Nummer`).
- Zu ändern in der Oberfläche: `PrIntegration`, `PrExternalMerge`, `PrApproval`, `PrReviewSummary`, `PrConfirmation`, `PrDependencies`, `PrRemote`, `PrReview`, `PrDetailHeading`, `PrList` (Suche), `PrListItem`, `PrComposer`, `WorkPackagePr`, `WorkContextPullRequests`, `list.ts` (Filter „lokal“, `nameOf`, `prState`), `pr-drafts.ts`, `pr-draft.ts`.

**Alternativen.** Ein Feld `azure` im Datensatz (erster Vorschlag): entfällt, weil sich die Verbindung ableiten lässt ([ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md)). `az boards query`: kappt still bei etwa 1000. Weitere in ADR 0050.

## Entscheidungen

1. Das erste Inkrement liest das Backlog nur · keine Konfliktregeln nötig, Schreiben folgt eigens · Nutzer, 23.12.2026 · betrifft A4, A7
2. Pull Requests lesen, dazu CI und Status; Veröffentlichen und Abschließen folgen später · Nutzer, 23.12.2026 · betrifft A5, A6, A7
3. Das Backlog liegt versioniert unter `.minimap/azure-devops/` · getrennt vom Board, im Team geteilt · Nutzer, 23.12.2026 · betrifft A4. Folge: Inhalte der Work Items landen im Git-Repository, bei einem öffentlichen Repository öffentlich.
4. Start von `main`, nicht auf #324 · unabhängig vom Ausgang dort · Nutzer, 23.12.2026 · betrifft A5
5. Der Abruf holt zuerst alle offenen Work Items des Projekts; Team-Backlogs und gespeicherte Abfragen folgen später · kleinster nützlicher Umfang · Nutzer, 23.12.2026 (F1) · betrifft A4
6. Vor dem ersten Abruf fragt Minimap nach und nennt die Folge: Work Items kommen als Dateien ins Repository · Inhalte können vertraulich sein · Nutzer, 23.12.2026 (F2) · betrifft A4
7. Das Backlog bekommt eine einfache Listenseite mit Hierarchie und Status · in Dateien allein schlecht zu sehen · Nutzer, 23.12.2026 (F3) · betrifft A4
8. Ein Ordner darf ein GitHub-Repository und zugleich ein Azure-DevOps-Projekt haben · Nutzer, 23.12.2026 (F4) · betrifft A2, A5
9. Es gibt vorerst kein Testprojekt. Gebaut wird gegen Fixtures nach der Dokumentation von Microsoft; die Prüfung am echten Projekt ist ein eigenes Ticket für einen Menschen, und bis dahin gilt die Anbindung als nicht am echten Dienst geprüft · Nutzer, 23.12.2026 (F5: kein Testprojekt), Vorgehen: Vorschlag · betrifft A3 bis A6, A9
10. Verbindung und Backlog werden zuerst gebaut; die Tickets zu Pull Requests und CI warten auf den Merge von #324 · sonst entstehen dieselben Umbauten zweimal · Nutzer, 23.12.2026 · betrifft A5, A6. Ist #324 noch offen, wenn Ticket 05 fertig ist, wird neu entschieden.
11. Die Verbindung zum Azure-PR wird abgeleitet statt im Datensatz gespeichert · eine Stelle weniger, Datensätze bleiben gleich · Nutzer, 23.12.2026 · betrifft A5, A8
12. Eine Verbindung braucht je Rechner eine Bestätigung, und die Adresse ist fest `dev.azure.com` · sonst kann ein fremdes Repository die Anmeldung umleiten · Nutzer, 23.12.2026, nach dem Review · betrifft A11
13. PRs anderer Repositories desselben Projekts werden gezeigt, zählen aber nicht bei Branch-Regeln · Nutzer, 23.12.2026, nach dem Review · betrifft A5
14. Der Clickdummy entsteht, obwohl der Nutzen noch nicht belegt ist · er kostet wenig und braucht kein Azure-Projekt · Nutzer, 23.12.2026 · betrifft G1, G2
15. Grenze 2000 Work Items je Abruf, Filter „Meine“ nur für GitHub · Nutzer, 23.12.2026 · betrifft A4, A5
16. Oberfläche nach dem abgenommenen [Clickdummy](../prototype/azure-devops-lesen/README.md): Azure-PRs stehen mit `!Nummer` in derselben Liste wie GitHub-PRs, und „Behalten“ oder „Überschreiben“ gilt für alle von Hand geänderten Dateien zusammen · Nutzer, 23.12.2026 · betrifft A2, A4, A5, A6
17. Offen bis vor Ticket 06: was Entwicklung, Diskussion, Review und Historie bei einem Azure-PR zeigen · hängt vom Stand nach #324 ab · Vorschlag, dem Nutzer am 23.12.2026 genannt · betrifft A5
18. Die Seite zeigt vorhandene Backlog-Dateien auch ohne Bestätigung und ohne az; beim Verbinden steht die laufende Prüfung mit „Abbrechen“ da · sonst sähe ein zweiter Rechner das geteilte Backlog nicht · Nutzer, 23.12.2026, nach dem zweiten Review · betrifft A2, A4
19. Gebaut wird, obwohl kein Nutzer mit Azure-Projekt den Bedarf belegt (G1, G2 übersprungen); das Verhalten am echten Dienst bleibt ungeprüft, bis es ein Testprojekt gibt · Nutzer, 23.12.2026 · betrifft alle
20. Tickets 02 bis 05 werden nacheinander gebaut, 06 und 07 warten auf #324 · Nutzer, 23.12.2026
21. Bei Bugs steht auch der Text aus „Repro Steps“ in der Datei · viele Prozesse führen den Text dort statt in der Beschreibung · Nutzer, 23.12.2026 · betrifft A4
22. „Azure DevOps“ steht im Ribbon nach „Pull Requests“, mit dem Symbol `ticket` · Nutzer, 23.12.2026 · betrifft A2
23. Nach „Behalten“ fragt Minimap zu einer von Hand geänderten Datei erst wieder, wenn sich das Work Item in Azure DevOps ändert; gemerkt wird das je Rechner · sonst fragt jeder Abruf neu · Nutzer, 23.12.2026 · betrifft A4
24. Auch bei einer unbestätigten Verbindung steht der Stand über der Liste, etwa „Auf diesem Rechner noch nicht abgerufen“ · sonst ist nicht zu sehen, wie alt sie ist · Nutzer, 23.12.2026, weicht vom Clickdummy ab · betrifft A4
25. Eine unbestätigte Verbindung lässt sich mit „Trennen“ verwerfen · sonst bleibt ein falsches Projekt aus dem Repository stehen · Nutzer, 23.12.2026, weicht vom Clickdummy ab · betrifft A2
26. Die PR-Implementierung wird so erweitert, dass sie GitHub und Azure DevOps trägt. Ein PR verhält sich für den Nutzer immer gleich, mit denselben Reitern, und trägt eine Kennung, ob er von GitHub oder Azure DevOps kommt · Nutzer, 24.12.2026 · beantwortet 17, ersetzt den Weg neben GitHub im Entwurf; betrifft A5, A6, A8. Offen: ob das auch Schreiben umfasst (2, A7) und ob es bei allen Repositories des Projekts bleibt (13)

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-23 | nicht erfüllt | Review | Problem ist Annahme, kein betroffener Nutzer genannt |
| G2 | 2026-12-23 | nicht erfüllt | Review | Hypothese danach beobachtbar gefasst; Nutzer und Termin fehlen |
| G3 | 2026-12-23 | nicht erfüllt | 2. Review | A11 und „nicht mehr offen“ danach neu gefasst |
| G4 | 2026-12-23 | nicht erfüllt | 2. Review | Clickdummy abgenommen; zwei Zustände fehlten und sind ergänzt (Entscheidung 18), vom Nutzer am 23.12.2026 bestätigt |
| G5 | 2026-12-23 | nicht erfüllt | 2. Review | Architektur trägt; Lücken bei `project` und beim Abgleich danach im Entwurf geschlossen. ADR 0050 vom Nutzer am 23.12.2026 angenommen |

Einstieg: Phase Lösung (Nutzer, 23.12.2026). Review durch einen Agenten ohne Vorwissen am Stand `fae51894e`: 2 Befunde P0, 10 P1, 6 P2.

Zweites Review durch einen anderen Agenten ohne Vorwissen am Stand `62e015eae`: 0 Befunde P0, 9 P1, 17 P2, danach in Plan, Tickets und Clickdummy eingearbeitet. Die beiden danach offenen P2 (`main` einarbeiten, Status der Tickets) sind vor Ticket 02 erledigt. Es gab kein drittes Review.
