# Paket 19: Rahmen: Umzüge

**Branch:** `paket/19-rahmen-umzuege` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-357/stand`

## Ziel

Jeder Bereich der App zieht als Kern-Erweiterung hinter die schmale API. Am Ende importiert der Rahmen aus keinem Bereich mehr.

## Voraussetzungen

Diese Pakete müssen in `pr-357/stand` gemergt sein: 04 Rahmen: Ansichten, 17 Sonderrechte abbauen, 18 Rahmen: Bausteine. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

Beginne erst, wenn die Entscheidungstickets [oberflaechen-architektur/39](../../oberflaechen-architektur/issues/39-weiter-oder-parken.md) und [oberflaechen-architektur/44](../../oberflaechen-architektur/issues/44-invarianten-der-sessions.md) (wem die Regeln der Sessions gehören) vom Nutzer beantwortet sind. Fehlt eine Antwort, halte an und frage.

## Umfang

27 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [oberflaechen-architektur/45](../../oberflaechen-architektur/issues/45-sessions-raster-und-uebersicht-als-ansichten.md) | Sessions: Raster und Übersicht als Ansichten | Paket 18 |
| [oberflaechen-architektur/46](../../oberflaechen-architektur/issues/46-sessions-stores-und-composables.md) | Sessions: Stores und Composables | 45, Paket 18 |
| [oberflaechen-architektur/47](../../oberflaechen-architektur/issues/47-sessions-dialoge.md) | Sessions: Dialoge | 46, Paket 18 |
| [oberflaechen-architektur/48](../../oberflaechen-architektur/issues/48-terminal-zieht-um.md) | Terminal: zieht um | Paket 04, Paket 18 |
| [oberflaechen-architektur/49](../../oberflaechen-architektur/issues/49-board-zieht-um.md) | Board: zieht um | Paket 18 |
| [oberflaechen-architektur/50](../../oberflaechen-architektur/issues/50-workflows-zieht-um.md) | Workflows: zieht um | Paket 18 |
| [oberflaechen-architektur/51](../../oberflaechen-architektur/issues/51-vorschau-zieht-um.md) | Vorschau: zieht um | Paket 18 |
| [oberflaechen-architektur/52](../../oberflaechen-architektur/issues/52-arbeitsstaende-zieht-um.md) | Arbeitsstände: zieht um | Paket 18 |
| [oberflaechen-architektur/53](../../oberflaechen-architektur/issues/53-einstellungen-ziehen-um.md) | Einstellungen: ziehen um, mit Datei der Umgebung | Paket 18 |
| [oberflaechen-architektur/54](../../oberflaechen-architektur/issues/54-autopilot-zieht-um.md) | Autopilot: zieht um | Paket 18 |
| [oberflaechen-architektur/55](../../oberflaechen-architektur/issues/55-agentenzugriff-zieht-um.md) | Agentenzugriff: zieht um, mit MCP-Server | Paket 18 |
| [oberflaechen-architektur/56](../../oberflaechen-architektur/issues/56-projektkarte-zieht-um.md) | Projektkarte: zieht um | Paket 18 |
| [oberflaechen-architektur/57](../../oberflaechen-architektur/issues/57-import-zieht-um.md) | Import: zieht um | Paket 18 |
| [oberflaechen-architektur/58](../../oberflaechen-architektur/issues/58-whiteboard-zieht-um.md) | Whiteboard: zieht um | Paket 18 |
| [oberflaechen-architektur/59](../../oberflaechen-architektur/issues/59-konten-ziehen-um.md) | Konten: ziehen um | Paket 18 |
| [oberflaechen-architektur/60](../../oberflaechen-architektur/issues/60-worktrees-und-git-dialoge.md) | Worktrees und Git: Dialoge und Stores | Paket 18 |
| [oberflaechen-architektur/61](../../oberflaechen-architektur/issues/61-folger-der-umgebung-als-beitraege.md) | Die Folger der Umgebung als Beiträge | Paket 18 |
| [oberflaechen-architektur/62](../../oberflaechen-architektur/issues/62-behaelter-nach-mass-in-faehigkeiten.md) | Behälter nach Maß: die letzten vier und der leere Durchreicher | 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 79, 80, 81, 82, Paket 17 |
| [oberflaechen-architektur/63](../../oberflaechen-architektur/issues/63-rezepte-und-leere-erlaubnisliste.md) | Rezepte nachführen, die Erlaubnisliste ist leer | 62, 64, 65, 66, 84, Paket 18 |
| [oberflaechen-architektur/64](../../oberflaechen-architektur/issues/64-einrichtung-und-start-ohne-importe.md) | Einrichtung und Start ohne Importe aus Bereichen | Paket 18 |
| [oberflaechen-architektur/65](../../oberflaechen-architektur/issues/65-suche-und-ui-ohne-importe.md) | Suche und `ui` ohne Importe aus Bereichen | Paket 18 |
| [oberflaechen-architektur/66](../../oberflaechen-architektur/issues/66-importe-ohne-art-von-beitrag.md) | Importe des Rahmens ohne passende Art von Beitrag | 58, Paket 04, Paket 17, Paket 18 |
| [oberflaechen-architektur/79](../../oberflaechen-architektur/issues/79-faehigkeiten-der-einstellungen.md) | Einstellungen: Beiträge nach Maß als Fähigkeiten | 53 |
| [oberflaechen-architektur/80](../../oberflaechen-architektur/issues/80-faehigkeiten-der-sessions.md) | Sessions und Terminal: Beiträge nach Maß als Fähigkeiten | 45, 46, 48 |
| [oberflaechen-architektur/81](../../oberflaechen-architektur/issues/81-faehigkeiten-des-boards.md) | Board: Beiträge nach Maß als Fähigkeiten | 49, 51 |
| [oberflaechen-architektur/82](../../oberflaechen-architektur/issues/82-faehigkeiten-des-design-studios.md) | Design-Studio: Beiträge nach Maß als Fähigkeiten | Paket 17 |
| [oberflaechen-architektur/84](../../oberflaechen-architektur/issues/84-uebrige-bereiche-auf-die-schmale-api.md) | Die übrigen Bereiche nutzen die schmale API | Paket 04, Paket 18 |

## Auftrag

Setze das ganze Paket um. Wie du vorgehst, womit du arbeitest und in welchen Schritten, entscheidest du. Der Skill `factory` wird dafür nicht verwendet.

1. Hole `pr-357/stand` und merge ihn in diesen Branch. Brauchst du etwas aus dem Umbau, merge dazu `pr-369/stand-m3`.
2. Lies `AGENTS.md`, `docs/architecture.md`, den Plan ([App-Rahmen als reine Hülle](../../oberflaechen-architektur/specs/app-rahmen-als-huelle.md) und [Zielarchitektur](../../architecture/specs/zielarchitektur.md)) und die Tickets. Für Codex gilt zusätzlich `docs/agents/codex.md`.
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
- `npm run check`, `npm run quality:change -- --base origin/pr-357/stand` (oder wie dein Remote für den Fork heißt) und die betroffenen E2E-Tests (`node tests/e2e/run.mjs --affected`) sind grün. Was du nicht prüfen konntest, etwa ein anderes System, steht dabei.
- Der aktuelle `pr-357/stand` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/19-rahmen-umzuege` gepusht. In `pr-357/stand` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
