# Azure DevOps lesen

Stand 23.12.2026 · Profil: komplex · Pull Request: [#336](https://github.com/MichaelKayos/Minimap/pull/336)

## Problem

Minimap zeigt Pull Requests und Checks nur für `github.com` (`src/main/pull-requests/records.ts`, `githubOf`; `src/main/adapters/github-cli/command.ts`, `GH_HOST`). Wer sein Projekt in Azure DevOps führt, sieht in Minimap weder dessen Backlog noch dessen Pull Requests und Pipelines. Annahme: Diese Nutzer wechseln dafür in den Browser. Wie viele es sind, ist unbekannt.

## Hypothese

Wir glauben, dass Lesen von Backlog, Pull Requests und CI in Minimap Teams mit Azure DevOps den Wechsel in den Browser beim Planen und Prüfen erspart. Widerlegt ist sie, wenn Nutzer mit verbundenem Projekt für diese Fragen weiter überwiegend den Browser öffnen. Annahme, vom Nutzer zu bestätigen.

## Ziel

Ein Nutzer mit angemeldeter az CLI verbindet einen Ordner und sieht Backlog, offene Pull Requests und ihren CI-Stand, ohne Minimap zu verlassen. Ausgangswert: nicht möglich. Zielwert und Zeitpunkt der Messung: unbekannt.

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
- **A10** · soll · Während eines Abrufs bleibt die Oberfläche bedienbar, der letzte Stand sichtbar und mit seiner Uhrzeit gekennzeichnet. · Quelle: Messung unten, [ADR 0036](../../../docs/adr/0036-ideen-und-pull-requests-in-markdown.md) („Stand hh:mm“, kein Abruf im Hintergrund)

## Entwurf

Vorschlag, noch nicht unabhängig geprüft.

**Gemessen am 23.12.2026** (Windows 11, az 2.85.0, Erweiterung `azure-devops` 1.0.3, ohne Zugriff auf ein Projekt):

- `az.cmd` lässt sich aus Node ohne Shell nicht starten (`EINVAL`). Der Aufruf, den `az.cmd` selbst macht, `python.exe -IBm azure.cli …` aus demselben Installationsordner, funktioniert.
- `az version` dauerte 2,5 bis 4,3 s, der erste Befehl der Erweiterung (`az repos pr list -h`) 27,5 s. Die Zeitgrenze von 25 s aus dem GitHub-Adapter reicht dafür nicht.

**Aufbau** nach [Neue Kern-Erweiterung](../../../docs/howto/neue-kern-erweiterung.md) und `docs/howto/port-mit-adapter.md`:

- Erweiterung `azure-devops` mit Daten, Haupt-Teil und Renderer-Teil; eigener Port und Adapter `src/main/adapters/azure-cli/`, der als einziger `az` startet: feste Installationsorte, keine Shell, `--output json`, `--only-show-errors`, `--detect false`, Organisation und Projekt immer ausdrücklich.
- Der PR-Dienst bekommt statt des festen `GitHubClient` eine schmale lesende Schnittstelle je Anbieter (Liste, Details). GitHub bleibt der erste Anbieter, Azure DevOps kommt über die Erweiterung dazu. Schreibende Wege bleiben bei GitHub.
- PR-Datensätze bekommen neben `github` ein Feld `azure`. `github` bleibt, wie es ist; eine Migration entfällt.
- Je Work Item eine Datei `.minimap/azure-devops/backlog/<id>.md` mit Frontmatter (ID, Typ, Status, Zuständig, übergeordnetes Work Item, Iteration, Bereich, URL, Revision) und der Beschreibung als Markdown. Der Ordner ist ein Abbild: Der Abruf überschreibt ihn, eigene Notizen gehören nicht hinein. Das Board unter `.scratch/` bleibt unberührt.

**Alternativen.** Ein Feld `remote` für alle Anbieter statt `azure` neben `github` wäre einheitlicher, verlangt aber eine Migration der Datensätze und der PR-Skills, die `github.*` lesen. Direkte HTTP-Aufrufe wären schneller als `az`, widersprechen aber A3.

**Verhältnis zu [#324](https://github.com/MichaelKayos/Minimap/pull/324)** (gelesen am 23.12.2026, Stand `a31a62090`, offen, kein Draft). Das GitHub-Kontrollzentrum ist dort eine dünne Erweiterung mit `uses: ['pull-requests']`: keine eigenen Routen, alles läuft über den PR-Dienst und `GitHubClient`. Für Azure DevOps folgt daraus:

- Übernehmen: `usePrWorkspace`, der Slot `status` in `PrDetail.vue` für Policies und Läufe, `PluginPageLink`, `prState` und `matchesRequest` in `list.ts`.
- Anbieterneutral machen: `signals` (CI, Anfragen, Änderungswünsche, offene Threads) liegt in `githubSchema`, passt inhaltlich aber auch für Azure DevOps.
- Anpassen: `prState` nennt jeden PR ohne `github` „Unveröffentlicht“; das wäre für Azure DevOps falsch. Warteschlange, Zähler und Stapel des GitHub-Kontrollzentrums lesen alle PRs des Stores und würden Azure-PRs mitzeigen.
- Nicht wiederverwenden: `pull-requests.workflows` (`src/shared/pr-actions.ts`) verlangt `besitzer/repository` und kennt Protokolle und Wiederholen von GitHub Actions. Pipeline-Läufe bekommen eine eigene lesende Anfrage der Erweiterung.
- Verbindung und Backlog berühren #324 nur in den Listen der Erweiterungen und im Zusammenbau.

**Merge-Schutz.** `pr-git.ts` und `finishMerge` in `src/main/pull-requests/index.ts` behandeln einen PR ohne `github` als rein lokal und erlauben den lokalen Merge. Ein mit Azure DevOps verbundener PR braucht dort im Hauptprozess eine Sperre (A7).

**Risiken** (am echten Dienst ungeprüft, siehe Entscheidung 9):

- Liefert `az boards query` alle nötigen Felder und mehr als eine Seite, auch die Hierarchie? Der Befehl kann nur flache Abfragen.
- Welche Rohwerte liefern Policies und Läufe, und wie bilden sie sich auf die Wörter der PR-Ansicht ab?
- Beschreibungen kommen als HTML oder Markdown. Die Umwandlung muss fremden Inhalt unschädlich machen.
- Installationsorte unter macOS und Linux.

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
10. Verbindung und Backlog werden zuerst gebaut; die Tickets zu Pull Requests und CI warten auf den Merge von #324 · sonst entstehen dieselben Umbauten zweimal · Vorschlag, noch nicht bestätigt · betrifft A5, A6

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-23 | offen | – | Problem beschrieben, Häufigkeit unbekannt |
| G2 | 2026-12-23 | offen | – | Hypothese ist Annahme |

Einstieg: Phase Lösung (Nutzer, 23.12.2026). G1 und G2 werden im Grilling nachgeholt, nicht übersprungen.
