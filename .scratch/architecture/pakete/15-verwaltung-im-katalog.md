# Paket 15: Verwaltung im Katalog

**Branch:** `paket/15-verwaltung-im-katalog` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Erweiterungen, MCP, Agenten-API und die App selbst stehen im Katalog. Danach gilt die Regel: Jeder Eintrag des Fenstervertrags steht im Katalog oder in einer geschlossenen Liste.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 05 Einstellungen, 06 Session-Kern, 07 Harness und Agenten, 08 Dateien und Git, 09 Studio und Whiteboards, 10 Arbeitsstände, 11 Kleinere Bereiche, 12 Sessions im Katalog. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

14 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [erweiterungen/54](../../erweiterungen/issues/54-erweiterungen-und-ereignisse-lesen-ereignisstrom-abonnieren.md) | Erweiterungen und Ereignisse lesen: Ereignisstrom abonnieren und nachlesen | Paket 03 |
| [erweiterungen/55](../../erweiterungen/issues/55-erweiterungen-nur-der-mensch-vertrauen-neustart-entwicklungs.md) | Erweiterungen, nur der Mensch: Vertrauen, Neustart, Entwicklungsordner und Aufruf einer MCP-Erweiterung | 61, Paket 03 |
| [erweiterungen/60](../../erweiterungen/issues/60-erweiterungen-lesen-nutzer-erweiterungen-und-entwicklungsord.md) | Erweiterungen lesen: Nutzer-Erweiterungen und Entwicklungsordner | 54 |
| [erweiterungen/61](../../erweiterungen/issues/61-erweiterungen-mcp-erweiterung-einer-nativen-session-pruefen.md) | Erweiterungen: MCP-Erweiterung einer nativen Session prüfen, auflisten und abbrechen | 60, Paket 06, Paket 12 |
| [mcp-server/15](../../mcp-server/issues/15-mcp-und-agenten-api-lesen-endpunkt-zugriffe-und-client-token.md) | MCP und Agenten-API lesen: Endpunkt, Zugriffe und Client-Tokens | Paket 05 |
| [mcp-server/16](../../mcp-server/issues/16-mcp-nur-der-mensch-endpunkt-tokens-monitor-und-projektdatei.md) | MCP, nur der Mensch: Endpunkt, Tokens, Monitor und Projektdatei | 15, Paket 03 |
| [mcp-server/17](../../mcp-server/issues/17-agenten-api-nur-der-mensch-zugriff-erteilen-ablehnen-und-ent.md) | Agenten-API, nur der Mensch: Zugriff erteilen, ablehnen und entziehen | 16, Paket 03, Paket 05 |
| [app-rahmen/126](../../app-rahmen/issues/126-app-lesen-status-der-anbieter-fehler-der-kern-erweiterungen.md) | App lesen: Status der Anbieter, Fehler der Kern-Erweiterungen, Sprache und zuletzt geöffnete Umgebungen | 128, Paket 05 |
| [app-rahmen/127](../../app-rahmen/issues/127-app-nur-der-mensch-sprache-waehlen-umgebungen-vergessen-und.md) | App, nur der Mensch: Sprache wählen, Umgebungen vergessen und zurückholen | 130, Paket 03, Paket 05 |
| [app-rahmen/128](../../app-rahmen/issues/128-einstellungen-lesen-prompts-cli-aufrufe-und-vorlagenvariable.md) | Einstellungen lesen: Prompts, CLI-Aufrufe und Vorlagenvariablen | Paket 05 |
| [app-rahmen/129](../../app-rahmen/issues/129-einrichtung-und-environment-md-stand-lesen-vorschau-und-spei.md) | Einrichtung und `ENVIRONMENT.md`: Stand lesen, Vorschau und Speichern | 126 |
| [app-rahmen/130](../../app-rahmen/issues/130-einstellungen-nur-der-mensch-prompts-und-cli-aufrufe-aendern.md) | Einstellungen, nur der Mensch: Prompts und CLI-Aufrufe ändern, Ordner einrichten | 129, Paket 03 |
| [app-rahmen/131](../../app-rahmen/issues/131-app-pruefung-der-anbieter-neu-starten.md) | App: Prüfung der Anbieter neu starten | 126 |
| [app-rahmen/132](../../app-rahmen/issues/132-regel-jeder-eintrag-des-fenstervertrags-steht-im-katalog-ode.md) | Regel: Jeder Eintrag des Fenstervertrags steht im Katalog oder in einer geschlossenen Liste | 127, 131, erweiterungen/55, mcp-server/17, Paket 03, Paket 07, Paket 08, Paket 09, Paket 10, Paket 11, Paket 12 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/15-verwaltung-im-katalog` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
