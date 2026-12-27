# Paket 12: Sessions im Katalog

**Branch:** `paket/12-sessions-im-katalog` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Alles, was das Fenster heute mit Sessions tut, geht über den Katalog: lesen, fortsetzen, übergeben, importieren, abzweigen, löschen.

## Voraussetzungen

Diese Pakete müssen in `pr-369/stand-m3` gemergt sein: 03 Board und Workflows, 06 Session-Kern, 07 Harness und Agenten. Tickets, deren Blocker schon erfüllt sind, gehen auch vorher.

## Umfang

12 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [sessions/80](../../sessions/issues/80-sessions-lesen-routen-des-fensters-auf-dem-session-kern-und.md) | Sessions lesen: Routen des Fensters auf dem Session-Kern und Übersicht über mehrere Ordner | Paket 06, Paket 07 |
| [sessions/81](../../sessions/issues/81-sessions-lesen-anbieter-und-ordner-vor-dem-start-einer-nativ.md) | Sessions lesen: Anbieter und Ordner vor dem Start einer nativen Session | 80 |
| [sessions/82](../../sessions/issues/82-sessions-lesen-details-einer-nativen-session.md) | Sessions lesen: Details einer nativen Session | 81 |
| [sessions/83](../../sessions/issues/83-sessions-lesen-startdialog-und-harness-details.md) | Sessions lesen: Startdialog und Harness-Details | 82 |
| [sessions/84](../../sessions/issues/84-sessions-lesen-import-von-aussen.md) | Sessions lesen: Import von außen | 83 |
| [sessions/85](../../sessions/issues/85-sessions-schreiben-fortsetzen-abbruch-eines-starts-und-die-r.md) | Sessions schreiben: Fortsetzen, Abbruch eines Starts und die Routen des Fensters | 84, Paket 06 |
| [sessions/86](../../sessions/issues/86-sessions-schreiben-uebergabe-unter-sessions-und-post-zwische.md) | Sessions schreiben: Übergabe, Unter-Sessions und Post zwischen Sessions | 85, Paket 06, Paket 07 |
| [sessions/87](../../sessions/issues/87-sessions-vorschau-einer-nativen-session-und-automationen.md) | Sessions: Vorschau einer nativen Session und Automationen | 86 |
| [sessions/88](../../sessions/issues/88-sessions-schreiben-arbeitsordner-entwuerfe-und-protokolle-ei.md) | Sessions schreiben: Arbeitsordner, Entwürfe und Protokolle einer Session | 87 |
| [sessions/89](../../sessions/issues/89-sessions-schreiben-import-von-aussen.md) | Sessions schreiben: Import von außen | 88 |
| [sessions/90](../../sessions/issues/90-sessions-abzweigen-archivieren-verdichten-und-endgueltig-loe.md) | Sessions: abzweigen, archivieren, verdichten und endgültig löschen | 89 |
| [sessions/91](../../sessions/issues/91-sessions-was-nur-der-mensch-ausloest-anmeldung-remote-contro.md) | Sessions: was nur der Mensch auslöst (Anmeldung, Remote Control, Freigaben, Läufe ohne Aufsicht) | 90, Paket 03 |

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/12-sessions-im-katalog` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Teillieferung 80 und 81 nach Vorrang 17:46. Unter Linux geprüft mit Ersatzanbietern, Katalogvergleich und Datenordnerproben. Startseite ohne Umgebung und offene Abnahmen siehe Tickets. Andere Betriebssysteme und gekoppelte Geräte nicht geprüft. Weitere Tickets warten.
