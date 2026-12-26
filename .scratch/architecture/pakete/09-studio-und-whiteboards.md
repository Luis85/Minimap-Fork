# Paket 09: Studio und Whiteboards

**Branch:** `paket/09-studio-und-whiteboards` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Design-Studio, Studio-Assistenten und Whiteboards sind über den Katalog lesbar und änderbar.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 05 Einstellungen, 06 Session-Kern, 07 Harness und Agenten. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

15 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [design-studio/30](../../design-studio/issues/30-studio-lesen-prototypen-rueckmeldungen-auftraege-und-pruefta.md) | Studio lesen: Prototypen, Rückmeldungen, Aufträge und Prüftab | nichts |
| [design-studio/31](../../design-studio/issues/31-studio-schreiben-prototypen-rueckmeldungen-und-auftraege.md) | Studio schreiben: Prototypen, Rückmeldungen und Aufträge | 33 |
| [design-studio/32](../../design-studio/issues/32-studio-assistenten-lesen-interviews-ideen-personas-und-forsc.md) | Studio-Assistenten lesen: Interviews, Ideen, Personas und Forschungsnotizen | 30 |
| [design-studio/33](../../design-studio/issues/33-studio-produktmodell-ecs-lesen-und-aendern.md) | Studio: Produktmodell (ECS) lesen und ändern | 32 |
| [design-studio/34](../../design-studio/issues/34-studio-schreiben-designsysteme.md) | Studio schreiben: Designsysteme | 31 |
| [design-studio/35](../../design-studio/issues/35-studio-assistenten-laeufe-zum-modell-haengen-am-aufrufer-sta.md) | Studio-Assistenten: Läufe zum Modell hängen am Aufrufer statt am Fenster | 34, Paket 07 |
| [design-studio/36](../../design-studio/issues/36-studio-assistenten-einwilligung-erteilen-als-operation-nur-f.md) | Studio-Assistenten: Einwilligung erteilen als Operation nur für den Menschen | 35, Paket 03 |
| [design-studio/37](../../design-studio/issues/37-studio-assistenten-schreiben-interviews-ideen-personas-und-f.md) | Studio-Assistenten schreiben: Interviews, Ideen, Personas und Forschungsnotizen | 34, 35, 36 |
| [design-studio/38](../../design-studio/issues/38-studio-canvas-zeigen-beobachten-und-speichern.md) | Studio: Canvas zeigen, beobachten und speichern | 37 |
| [design-studio/39](../../design-studio/issues/39-studio-nur-der-mensch-auftraege-zustellen-und-prueftab-freig.md) | Studio, nur der Mensch: Aufträge zustellen und Prüftab freigeben | 38, Paket 03, Paket 06 |
| [design-studio/40](../../design-studio/issues/40-studio-lesen-designsysteme-beobachten.md) | Studio lesen: Designsysteme beobachten | 32 |
| [app-whiteboards/08](../../app-whiteboards/issues/08-whiteboards-lesen-liste-und-zeichnung.md) | Whiteboards lesen: Liste und Zeichnung | nichts |
| [app-whiteboards/09](../../app-whiteboards/issues/09-whiteboards-schreiben-zeichnung-speichern.md) | Whiteboards schreiben: Zeichnung speichern | 08 |
| [whiteboards/12](../../whiteboards/issues/12-bibliothek-lesen-und-beobachten.md) | Whiteboard-Bibliothek lesen und beobachten | design-studio/38, Paket 03, Paket 05 |
| [whiteboards/13](../../whiteboards/issues/13-bibliothek-schreiben.md) | Whiteboard-Bibliothek schreiben: Boards, Gruppen, Vorlagen, Ansichten | 12, Paket 03 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/09-studio-und-whiteboards` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

_Noch nicht begonnen._
