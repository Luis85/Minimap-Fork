# Paket 08: Dateien und Git

**Branch:** `paket/08-dateien-und-git` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Dateien, Git und Pull Requests sind über den Katalog lesbar und änderbar und hängen an der Umgebung statt am Fenster.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 06 Session-Kern. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

19 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [dateien/93](../../dateien/issues/93-dateien-lesen-dokumente-bilder-pruefnotizen-und-links.md) | Dateien lesen: Dokumente, Bilder, Prüfnotizen und Links | 95, 96 |
| [dateien/94](../../dateien/issues/94-dateien-schreiben-speichern-loeschen-fassungen-und-pruefnoti.md) | Dateien schreiben: Speichern, Löschen, Fassungen und Prüfnotizen | 97 |
| [dateien/95](../../dateien/issues/95-dateien-ohne-fenster-ordnerwaechter-und-vorschau-haengen-an.md) | Dateien ohne Fenster: Ordnerwächter und Vorschau hängen an der Umgebung | nichts |
| [dateien/96](../../dateien/issues/96-dateien-ohne-fenster-dateiliste-textsuche-und-markdown-index.md) | Dateien ohne Fenster: Dateiliste, Textsuche und Markdown-Index hängen an der Umgebung | nichts |
| [dateien/97](../../dateien/issues/97-dateien-beobachten-und-suchen-ordner-dateiinhalt-suche-und-v.md) | Dateien beobachten und suchen: Ordner, Dateiinhalt, Suche und Vorschau | 93, 95, 96 |
| [git/08](../../git/issues/08-git-lesen-arbeitsstand-verlauf-diff-stashes-und-branches.md) | Git lesen: Arbeitsstand, Verlauf, Diff, Stashes und Branches | nichts |
| [git/09](../../git/issues/09-git-schreiben-vormerken-committen-verwerfen-und-stash.md) | Git schreiben: vormerken, committen, verwerfen und Stash | 14, 10 |
| [git/10](../../git/issues/10-git-laeufe-haengen-an-umgebung-und-laufkennung-nicht-an-seit.md) | Git-Läufe hängen an Umgebung und Laufkennung, nicht an Seite und `requestId` | nichts |
| [git/11](../../git/issues/11-die-vorbereitung-eines-worktrees-haengt-an-umgebung-und-work.md) | Die Vorbereitung eines Worktrees hängt an Umgebung und Worktree, nicht an Fenster und `requestId` | nichts |
| [git/12](../../git/issues/12-git-lesen-branch-checkout-und-worktrees-beobachten-pruefung.md) | Git lesen: Branch, Checkout und Worktrees beobachten, Prüfung lesen | 08 |
| [git/13](../../git/issues/13-git-datei-eines-worktrees-in-der-vorschau-zeigen.md) | Git: Datei eines Worktrees in der Vorschau zeigen | 12 |
| [git/14](../../git/issues/14-pull-requests-lesen-liste-einzelheiten-und-ci-laeufe.md) | Pull Requests lesen: Liste, Einzelheiten und CI-Läufe | 13 |
| [git/15](../../git/issues/15-git-schreiben-branches-verlauf-aendern-merge-und-rebase-fort.md) | Git schreiben: Branches, Verlauf ändern, Merge und Rebase fortsetzen | 09 |
| [git/16](../../git/issues/16-git-schreiben-holen-ziehen-und-veroeffentlichen.md) | Git schreiben: holen, ziehen und veröffentlichen | 15 |
| [git/17](../../git/issues/17-git-einrichtung-eines-worktrees-zulassen-und-die-zustimmung.md) | Git: Einrichtung eines Worktrees zulassen und die Zustimmung entziehen, nur der Mensch | 16, 11, Paket 03 |
| [git/18](../../git/issues/18-git-schreiben-worktrees-vorbereiten-aufraeumen-und-entfernen.md) | Git schreiben: Worktrees vorbereiten, aufräumen und entfernen, Prüfstand speichern | 17, 11, Paket 06 |
| [git/19](../../git/issues/19-pull-requests-schreiben-anlegen-und-im-projekt-pflegen.md) | Pull Requests schreiben: anlegen und im Projekt pflegen | 18 |
| [git/20](../../git/issues/20-pull-requests-schreiben-abgleichen-hinausschieben-veroeffent.md) | Pull Requests schreiben: abgleichen, hinausschieben, veröffentlichen und CI neu starten | 19 |
| [git/21](../../git/issues/21-pull-requests-genehmigen-und-mergen-nur-der-mensch.md) | Pull Requests: genehmigen und mergen, nur der Mensch | 20, Paket 03 |

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-369/stand-m3` und merge ihn in diesen Branch.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
3. Baue die Tickets mit Tests und Dokumentation.
4. Lass das Ergebnis unabhängig gegenprüfen, etwa in einem frischen Kontext, und behebe, was dabei auffällt, auch Kleineres.
5. Hake belegte Kriterien ab und stelle fertige Tickets in die Prüfspalte (siehe `docs/agents/issue-tracker.md`).

## Grenzen

- Gearbeitet wird nur im Fork `Luis85/Minimap-Fork` und nur auf diesem Branch. Den Übertrag ins Hauptprojekt macht eine andere Sitzung.
- Keinen Pull Request öffnen, bereit setzen oder mergen, nichts nach `main` pushen, kein Ticket schließen, keine Geschichte umschreiben. Verlangt eine Projektregel oder ein Skill einen Pull Request, gilt diese Datei.
- Keine Regel lockern, keine Erlaubnisliste verlängern und keinen Test abschalten, um grün zu werden.
- Eine Entscheidung, die Plan und Ticket nicht tragen, triffst du nicht. Schreibe die Frage mit deiner Empfehlung ins Ticket, lass es offen und arbeite am Rest weiter.
- Alle Operationen des Katalogs laufen über denselben Weg. Bräuchte eine Operation eigenen Code nur für CLI oder MCP, halte bei diesem Ticket an und frage.

## Fertig

- Jedes Ticket steht mit belegten Kriterien in der Prüfspalte oder ist mit einer genannten Frage offen.
- `npm run check`, `npm run quality:change -- --base origin/pr-369/stand-m3` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/08-dateien-und-git` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung, Stand 26. Dezember 2026: die Tickets zum Lesen von Git, auf die der Server für Remote Control wartet (Nutzer, 26.12.). Der Rest des Pakets folgt danach.

**Gebaut, unabhängig geprüft, in der Prüfspalte:** git/8 (Arbeitsstand, Verlauf, Diffs, Stashes, Branches), git/12 (Ströme für Branch, Checkout und Worktrees, Einzelheiten), git/13 (Datei eines Worktrees in der Vorschau).

**Gebaut, unabhängig geprüft, Befunde behoben, ein Kriterium offen:** git/14 (Pull Requests lesen). Offen ist das Kriterium zu E288: Seine Prüfung zählt Aufrufe der Fähigkeit, belegt sind null Aufrufe am Dienst. Frage mit Empfehlung im Ticket.

**Vom Nutzer entschieden (E328):** ein vierter Eintrag in `core-glieder-erlaubt.ts`, `agentGate` für `pull-requests`, aus demselben Grund wie in E323.

**Nach der Prüfung behoben:** `git.diff` gibt anderen als dem Besitzer als neu nur, was `git status` neu nennt, und nie etwas aus dem Git-Ordner; `git.watch-worktrees` beginnt mit `silent`, wenn Git nicht antwortet. Die Operationen aus 14 nehmen keinen Pfad entgegen.

**Vom Nutzer entschieden (E323):** `tests/lint/core-glieder-erlaubt.ts` ist um drei Einträge länger, `agentGate` für `git` und `worktrees`, `scopes` für `worktrees`: So fragen die Fenster dieser Erweiterungen durch das Tor. Dazu ersetzt bei `git` das engere Glied `previewFields` das bisherige `previews`.

**Fragen, je mit Empfehlung im Ticket:** Umgebung als Unterordner und Worktree eines nackten Repositorys (8), lesende Operationen bei abgeschalteter Erweiterung `worktrees` (12), Datei in einem neuen Feld öffnen (13).

**Nicht geprüft:** Tests mit echtem Git ab 2.45 (hier 2.43), Windows, macOS, E2E, die laufende App, `npm run check` als Ganzes.
