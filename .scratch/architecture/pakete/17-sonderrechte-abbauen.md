# Paket 17: Sonderrechte abbauen

**Branch:** `paket/17-sonderrechte-abbauen` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Kern-Erweiterungen rufen den Kern nur noch über den Katalog. Am Ende fällt `CoreContext.core` samt Erlaubnisliste weg.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 05 Einstellungen, 06 Session-Kern, 07 Harness und Agenten, 08 Dateien und Git, 09 Studio und Whiteboards, 10 Arbeitsstände, 11 Kleinere Bereiche, 12 Sessions im Katalog, 15 Verwaltung im Katalog, 16 Host-Dienste. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

25 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [erweiterungen/58](../../erweiterungen/issues/58-kern-erweiterungen-rufen-git-und-worktrees-ueber-den-katalog.md) | Kern-Erweiterungen rufen Git und Worktrees über den Katalog | sessions/92, Paket 03, Paket 06, Paket 08, Paket 12, Paket 16 |
| [erweiterungen/59](../../erweiterungen/issues/59-ein-ordner-je-kern-erweiterung-erzeugte-verzeichnisse-statt.md) | Ein Ordner je Kern-Erweiterung: erzeugte Verzeichnisse statt vier Listen | 58, 93, 86, 87, Paket 16 |
| [erweiterungen/62](../../erweiterungen/issues/62-plugin-api-v1-ruft-operationen-des-katalogs.md) | Plugin-API v1 ruft Operationen des Katalogs | sessions/93, Paket 03, Paket 05, Paket 06, Paket 08, Paket 15, Paket 16 |
| [erweiterungen/76](../../erweiterungen/issues/76-kern-erweiterungen-lesen-sessions-und-reservieren-den-schrei.md) | Kern-Erweiterungen lesen Sessions und reservieren den Schreiber über den Katalog | sessions/92, Paket 03, Paket 06, Paket 12, Paket 16 |
| [erweiterungen/77](../../erweiterungen/issues/77-inbox-startet-und-weckt-turns-ueber-den-harness.md) | inbox startet und weckt Turns über den Harness | Paket 03, Paket 06, Paket 07, Paket 12, Paket 16 |
| [erweiterungen/78](../../erweiterungen/issues/78-terminal-zugriffe-von-design-studio-und-inbox-auftrag-zustel.md) | Terminal-Zugriffe von design-studio und inbox: Auftrag zustellen, Session leihen | sessions/92, sessions/93, Paket 03, Paket 06, Paket 09, Paket 16 |
| [erweiterungen/79](../../erweiterungen/issues/79-studio-assistants-das-buendel-assistants-aus-zehn-teilen-auf.md) | studio-assistants: das Bündel `assistants` aus zehn Teilen auflösen | 80, 78, 77, sessions/92, Paket 03, Paket 07, Paket 09, Paket 15, Paket 16 |
| [erweiterungen/80](../../erweiterungen/issues/80-kern-erweiterungen-lesen-anbieter-konten-und-prompts-ueber-d.md) | Kern-Erweiterungen lesen Anbieter, Konten und Prompts über den Katalog | 77, Paket 03, Paket 07, Paket 08, Paket 11, Paket 15, Paket 16 |
| [erweiterungen/81](../../erweiterungen/issues/81-pull-requests-und-inbox-rufen-board-workflows-arbeitsstaende.md) | pull-requests und inbox rufen Board, Workflows, Arbeitsstände und Autopilot über den Katalog | always-on-agents/35, Paket 03, Paket 08, Paket 10, Paket 11, Paket 16 |
| [erweiterungen/82](../../erweiterungen/issues/82-extension-development-werkzeuge-als-eigene-operationen-entwi.md) | extension-development: Werkzeuge als eigene Operationen, Entwicklungsordner als Einstellung | Paket 03, Paket 05, Paket 15, Paket 16 |
| [erweiterungen/83](../../erweiterungen/issues/83-design-studio-report-result-als-operation-werkzeug-im-prozes.md) | design-studio: `report_result` als Operation, Werkzeug im Prozess über `session-tools` | Paket 03, Paket 09, Paket 16 |
| [erweiterungen/84](../../erweiterungen/issues/84-inbox-und-interaktionen-operationen-und-ein-ereignis-statt-d.md) | Inbox und Interaktionen: Operationen und ein Ereignis statt des Behälters `contributions` | 77, Paket 03, Paket 05, Paket 11, Paket 15, Paket 16 |
| [erweiterungen/85](../../erweiterungen/issues/85-kern-erweiterungen-rufen-app-und-dateien-ueber-den-katalog-i.md) | Kern-Erweiterungen rufen App und Dateien über den Katalog: Inventar, Läufe, Vorschau | Paket 03, Paket 08, Paket 15, Paket 16 |
| [erweiterungen/86](../../erweiterungen/issues/86-einzweck-plaetze-des-fensters-studioframe-als-faehigkeit-ope.md) | Einzweck-Plätze des Fensters: `studioFrame` als Fähigkeit, `openQuestion` als Operation `inbox.question.show` | Paket 16 |
| [erweiterungen/87](../../erweiterungen/issues/87-askautopilotquestion-wird-eine-faehigkeit-des-hauptprozesses.md) | `askAutopilotQuestion` wird eine Fähigkeit des Hauptprozesses | Paket 16 |
| [erweiterungen/88](../../erweiterungen/issues/88-direkte-importe-aus-dem-kern-git-und-worktrees.md) | Direkte Importe aus dem Kern: git und worktrees | 58, 76, 80, 85, Paket 16 |
| [erweiterungen/89](../../erweiterungen/issues/89-direkte-importe-aus-dem-kern-inbox.md) | Direkte Importe aus dem Kern: inbox | 58, 76, 77, 78, 80, 81, 84, Paket 16 |
| [erweiterungen/90](../../erweiterungen/issues/90-direkte-importe-aus-dem-kern-interactions-und-canvas.md) | Direkte Importe aus dem Kern: interactions und canvas | 58, 83, 84, 85, Paket 16 |
| [erweiterungen/91](../../erweiterungen/issues/91-direkte-importe-aus-dem-kern-design-studio-und-studio-assist.md) | Direkte Importe aus dem Kern: design-studio und studio-assistants | 76, 78, 79, 83, 85, Paket 16 |
| [erweiterungen/92](../../erweiterungen/issues/92-direkte-importe-aus-dem-kern-extension-development-system-mo.md) | Direkte Importe aus dem Kern: extension-development, system-monitor, pull-requests und harness-details | 58, 76, 78, 81, 82, Paket 16 |
| [erweiterungen/93](../../erweiterungen/issues/93-corecontext-core-entfernen-die-erlaubnisliste-faellt-eine-gr.md) | `CoreContext.core` entfernen: Die Erlaubnisliste fällt, eine Grenze hält die Haupt-Teile | 58, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 88, 89, 90, 91, 92, azure-devops/19, Paket 16 |
| [always-on-agents/35](../../always-on-agents/issues/35-autopilot-entscheidungen-und-rueckfragen-der-laeufe-ueber-op.md) | Autopilot: Entscheidungen und Rückfragen der Läufe über Operationen | Paket 03, Paket 11, Paket 16 |
| [sessions/92](../../sessions/issues/92-schreibreservierung-ueber-den-katalog-arbeitskopie-belegen-s.md) | Schreibreservierung über den Katalog: Arbeitskopie belegen, Session leihen, Terminal übernehmen | Paket 03, Paket 06, Paket 16 |
| [sessions/93](../../sessions/issues/93-terminals-fuer-kern-erweiterungen-einen-auftrag-nur-fuer-den.md) | Terminals für Kern-Erweiterungen: einen Auftrag nur für den Menschen tippen | Paket 03, Paket 06, Paket 16 |
| [azure-devops/19](../../azure-devops/issues/19-azure-devops-ohne-technische-eintraege.md) | Azure DevOps ohne technische Einträge: Host-Dienste und eigene Ports | Paket 11, Paket 16 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/17-sonderrechte-abbauen` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
