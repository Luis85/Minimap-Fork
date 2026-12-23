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

Grundlage: [ADR 0050](../../../docs/adr/0050-azure-devops-lesen-ueber-die-az-cli.md) (vorgeschlagen) und [Was die az CLI liefert](../research/azure-devops-lesen/az-cli.md). Kein Aufruf wurde an einer echten Organisation geprüft (Entscheidung 9).

**Zugang** (A3, A7, A9). Port `AzureDevOps` unter `core.ports` der Erweiterung, Adapter `src/main/adapters/azure-cli/`. Der Port kennt nur benannte lesende Vorgänge. Der Adapter startet az ohne Shell aus festen Orten, unter Windows `python.exe -X utf8 -IBm azure.cli`, sonst `az`; Arbeitsordner ist der Nutzerordner, nie das Projekt. Immer dabei: `--org`, `--project` (wo es ihn gibt), `--detect false`, `--output json`, `AZURE_EXTENSION_USE_DYNAMIC_INSTALL=no`, Telemetrie aus. Zeitgrenze 90 s je Aufruf, höchstens zwei Aufrufe zugleich, Abbrechen beendet den Prozess. Bodys für `invoke` stehen in einer privaten Datei unter den App-Daten und werden danach gelöscht. Antworten liest Valibot. Gründe: `program-missing`, `extension-missing`, `signed-out`, `not-found-or-denied` (ein Grund, weil der Dienst beides nicht trennt), `timeout`, `cancelled`, `too-many`, `unavailable`.

**Verbindung** (A2). `.minimap/azure-devops/connection.json` mit `version`, `organization` und `project`, im Repository geteilt, ohne Konto und Geheimnis. Zeigt `origin` auf Azure Repos, sind beide Felder vorgeschlagen. Minimap schreibt die Datei erst nach einer gelungenen Probe am Projekt. Trennen löscht nur diese Datei; das Abbild bleibt liegen.

**Backlog** (A4, A10). Ein Abruf liest Zustände je Typ, dann IDs, dann Pakete zu 200. Er schreibt erst, wenn alles gelesen ist: je Work Item `.minimap/azure-devops/backlog/<id>.md` mit ID, Titel, Typ, Status, Kategorie, übergeordneter ID, Zuständig (nur Anzeigename), Iteration, Bereich, Adresse und Revision im Frontmatter, darunter Beschreibung und Abnahmekriterien. `backlog/index.json` hält Zeitpunkt, Verbindung und Prüfsumme je Datei. Grenze 5000 Work Items, darüber `too-many` statt eines stillen Teilstands.

- Nicht mehr offene Work Items: Datei wird entfernt, der Verlauf steht in Git.
- Von Hand geänderte Dateien (Prüfsumme weicht ab): Minimap nennt sie und fragt, bevor es sie überschreibt oder entfernt. Dateien ohne Eintrag im Index fasst es nie an.
- HTML wird im Hauptprozess ohne neues Paket in einfaches Markdown gewandelt (Absätze, Überschriften, Listen, Links mit `http(s)`, Code, fett, kursiv; alles andere als Text). Bilder werden Links, nichts wird nachgeladen. Auch vorhandenes Markdown geht durch denselben Filter für rohes HTML. Eine Zeile über dem Text kennzeichnet den Inhalt als aus Azure DevOps übernommen.
- Seite „Azure DevOps“ im Ribbon: Liste mit Hierarchie, Typ und Status als Wort, Filter, Stand mit Uhrzeit, „Abrufen“ und „Abbrechen“; ein Klick öffnet die Datei. Sie liest nur Dateien, geht also ohne Netz. Work Items mit einem Elternteil außerhalb der Liste stehen auf oberster Ebene.

**Pull Requests** (A5, A7, A8). Fähigkeit `pull-request-source` mit `list` und `inspect`, beide asynchron. `PullRequest` bekommt ein Feld `azure` (Organisation, Projekt, Repository, Nummer, Adresse, Draft, Kopf, Autor); im Datensatz `.minimap/pull-requests/<id>.md` steht nichts Neues. Der PR-Dienst hält die Azure-Liste mit eigenem Zeitpunkt neben der von GitHub: Scheitert ein Anbieter, bleibt der Stand des anderen. Gezeigt werden die offenen PRs aller Repositories des Projekts und die letzten 200 abgeschlossenen. Ein lokaler PR gilt als verbunden, wenn `origin` zu Projekt und Repository passt und genau ein offener Azure-PR dieselbe Quelle und dasselbe Ziel hat. Den Diff liefert Git, wenn beide Commits lokal da sind; sonst steht dort „Diff nicht verfügbar“. Ist die Erweiterung aus, fehlen Azure-PRs in der Liste.

**CI und Status** (A6). `inspect` liest Policies, Läufe zu `refs/pull/<id>/merge` und externe Status. Die Checks gelten als bestanden, wenn jede blockierende Policy `approved` oder `notApplicable` ist; fehlt eine Antwort, ist der Stand unbekannt, nie bestanden. Läufe zählen nur, wenn `sourceVersion` der aktuelle Merge-Commit ist, sonst heißen sie „veraltet“.

**Verhältnis zu [#324](https://github.com/MichaelKayos/Minimap/pull/324)** (gelesen am 23.12.2026, Stand `a31a62090`, offen, kein Draft). Das GitHub-Kontrollzentrum ist dort eine dünne Erweiterung mit `uses: ['pull-requests']`: keine eigenen Routen, alles läuft über den PR-Dienst und `GitHubClient`. Für Azure DevOps folgt daraus:

- Übernehmen: `usePrWorkspace`, der Slot `status` in `PrDetail.vue` für Policies und Läufe, `PluginPageLink`, `prState` und `matchesRequest` in `list.ts`.
- Anbieterneutral machen: `signals` (CI, Anfragen, Änderungswünsche, offene Threads) liegt in `githubSchema`, passt inhaltlich aber auch für Azure DevOps.
- Anpassen: `prState` nennt jeden PR ohne `github` „Unveröffentlicht“; das wäre für Azure DevOps falsch. Warteschlange, Zähler und Stapel des GitHub-Kontrollzentrums lesen alle PRs des Stores und würden Azure-PRs mitzeigen.
- Nicht wiederverwenden: `pull-requests.workflows` (`src/shared/pr-actions.ts`) verlangt `besitzer/repository` und kennt Protokolle und Wiederholen von GitHub Actions. Pipeline-Läufe bekommen eine eigene lesende Anfrage der Erweiterung.
- Verbindung und Backlog berühren #324 nur in den Listen der Erweiterungen und im Zusammenbau.

**Merge-Schutz** (A7). `pr-git.ts` und `finishMerge` in `src/main/pull-requests/index.ts` behandeln einen PR ohne `github` als rein lokal und erlauben den lokalen Merge. Für einen PR mit `azure` lehnt der Hauptprozess Push, Veröffentlichen, Merge, Koppeln und Kommentieren mit `unsupported` ab, gleich was die Oberfläche schickt.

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
10. Verbindung und Backlog werden zuerst gebaut; die Tickets zu Pull Requests und CI warten auf den Merge von #324 · sonst entstehen dieselben Umbauten zweimal · Vorschlag, noch nicht bestätigt · betrifft A5, A6

## Gates

| Gate | Datum | Urteil | Wer | Beleg |
| --- | --- | --- | --- | --- |
| G1 | 2026-12-23 | offen | – | Problem beschrieben, Häufigkeit unbekannt |
| G2 | 2026-12-23 | offen | – | Hypothese ist Annahme |

Einstieg: Phase Lösung (Nutzer, 23.12.2026). G1 und G2 werden im Grilling nachgeholt, nicht übersprungen.
