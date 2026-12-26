# Paket 14: Agenten-Ausbau

**Branch:** `paket/14-agenten-ausbau` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Agenten haben ein eigenes Backlog, laufen im Autopiloten, stehen in Workflow-Schritten und sprechen miteinander. Dazu laufen Werkzeuge mit eigenem Code in einem eigenen Prozess.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 06 Session-Kern, 07 Harness und Agenten, 11 Kleinere Bereiche. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

9 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [agents-actors-and-personas/79](../../agents-actors-and-personas/issues/79-das-backlog-eines-agenten-als-sicht.md) | Das Backlog eines Agenten als Sicht | workflow-board/69, agent-inbox/68, Paket 03 |
| [agents-actors-and-personas/81](../../agents-actors-and-personas/issues/81-ein-agent-auf-autopilot.md) | Ein Agent auf Autopilot | 79, Paket 06, Paket 07 |
| [agents-actors-and-personas/82](../../agents-actors-and-personas/issues/82-ein-schritt-eines-workflows-nennt-einen-agenten.md) | Ein Schritt eines Workflows nennt einen Agenten | Paket 03, Paket 07 |
| [agents-actors-and-personas/83](../../agents-actors-and-personas/issues/83-sub-sessions-eines-agenten.md) | Sub-Sessions eines Agenten | Paket 07 |
| [agents-actors-and-personas/84](../../agents-actors-and-personas/issues/84-direkte-session-zwischen-zwei-agenten-als-faden-in-der-inbox.md) | Direkte Session zwischen zwei Agenten als Faden in der Inbox | 83, agent-inbox/68 |
| [agent-inbox/68](../../agent-inbox/issues/68-adressen-in-der-inbox-nutzer-und-agenten.md) | Adressen in der Inbox: Nutzer und Agenten | Paket 07, Paket 11 |
| [workflow-board/69](../../workflow-board/issues/69-ein-ticket-nennt-seinen-agenten.md) | Ein Ticket nennt seinen Agenten | Paket 03, Paket 07 |
| [agentenwerkzeuge/06](../../agentenwerkzeuge/issues/06-aktivierung-eines-werkzeugs-mit-code.md) | Aktivierung eines Werkzeugs mit Code | Paket 07 |
| [agentenwerkzeuge/07](../../agentenwerkzeuge/issues/07-ein-werkzeug-mit-code-im-eigenen-prozess-ausfuehren.md) | Ein Werkzeug mit Code im eigenen Prozess ausführen | 06, Paket 07 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/14-agenten-ausbau` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
