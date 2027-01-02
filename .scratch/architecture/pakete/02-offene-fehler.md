# Paket 02: Offene Fehler

**Branch:** `paket/02-offene-fehler` im Repository `Luis85/Minimap-Fork`, **Basis:** `pr-369/stand-m3`

## Ziel

Bekannte Fehler sind behoben, die in der Prüfung aufgefallen sind: vor allem Datenverlust in PR-Akten und in Ticket-Köpfen. Mehrere Behebungen sind halb fertig und brauchen nur den Rest.

## Voraussetzungen

Keine, das Paket kann sofort beginnen.

## Umfang

14 Tickets. Jedes Ticket beschreibt, was zu bauen ist, und seine Kriterien. Die Reihenfolge ergibt sich aus „Blocked by“ in den Tickets.

| Ticket | Titel | Braucht zuerst |
| --- | --- | --- |
| [native-pull-requests/33](../../native-pull-requests/issues/33-akte-laesst-sich-nur-einmal-aendern.md) | Eine PR-Akte lässt sich nur einmal ändern, wenn ihr Branch nirgends ausgecheckt ist | nichts |
| [native-pull-requests/34](../../native-pull-requests/issues/34-zweiter-pr-neben-beschaedigter-akte.md) | Neben einer beschädigten Akte lässt sich ein zweiter Pull Request für denselben Branch anlegen | nichts |
| [native-pull-requests/35](../../native-pull-requests/issues/35-bearbeiten-ueberschreibt-fremde-aenderungen.md) | Bearbeiten eines Pull Requests überschreibt nach „Neu laden“ still, was andere inzwischen geschrieben haben | nichts |
| [native-pull-requests/36](../../native-pull-requests/issues/36-eigener-text-im-rumpf-der-akte-geht-verloren.md) | Eigener Text im Rumpf einer PR-Akte geht verloren oder verdoppelt sich | nichts |
| [native-pull-requests/37](../../native-pull-requests/issues/37-zahlen-im-kopf-der-akte-aendern-ihre-schreibweise.md) | Zahlen im Kopf einer PR-Akte ändern beim Speichern ihre Schreibweise | nichts |
| [sessions/96](../../sessions/issues/96-pruefnotiz-nur-in-das-terminal-der-gewaehlten-session.md) | Prüfnotiz nur in das Terminal der gewählten Session | nichts |
| [workflows/91](../../workflows/issues/91-starts-je-tag-auch-fuer-ausloeser-durch-tickets.md) | „Starts je Tag“ gilt auch für Auslöser durch Tickets | nichts |
| [agent-driven-interactions/84](../../agent-driven-interactions/issues/84-beispiel-eigene-seite-ohne-wirkung.md) | Das Beispiel für eigene Seiten, das Agenten kopieren sollen, meldet keine Auswahl | nichts |
| [native-agent-sessions/120](../../native-agent-sessions/issues/120-nur-den-sichtbaren-entwurf-bestaetigen.md) | „Bestätigen“ kann den falschen Entwurf eines Arbeitsstands übernehmen | native-agent-sessions/118 |
| [native-agent-sessions/121](../../native-agent-sessions/issues/121-vorgangsrevision-nach-verlorener-antwort.md) | Nach verlorener Antwort überschreibt der nächste Klick eine fremde Änderung | native-agent-sessions/120 |
| [native-agent-sessions/122](../../native-agent-sessions/issues/122-endgueltig-geloeschte-arbeitsstaende-ausblenden.md) | Alte Antworten zeigen einen endgültig gelöschten Arbeitsstand wieder an | native-agent-sessions/121 |
| [dateien/99](../../dateien/issues/99-zurueckgenommene-aenderung-kommt-wieder.md) | Eine während des Sicherns zurückgenommene Änderung steht danach doch in der Datei | nichts |
| [dateien/101](../../dateien/issues/101-verworfenen-text-nach-neuer-eingabe-sichern.md) | Erneut eingegebener Markdown-Text bleibt nach „Verwerfen“ ohne Sicherung | dateien/99 |
| [workflow-board/92](../../workflow-board/issues/92-felder-in-mehrzeiligen-koepfen-falsch-geschrieben.md) | Eine Änderung am Board beschädigt den Kopf von Tickets und `spec.md`, wenn er mehrzeilige Werte oder Klammern enthält | nichts |

Einige dieser Tickets tragen noch `needs-triage`. Startet der Nutzer das Paket, sind sie damit freigegeben.

## Schon da

Alle Branches heißen `pr-369/befunde-…`. Belege, offene Fragen und Konflikte dazu stehen in [improvement-rest.md](https://github.com/Luis85/Minimap-Fork/blob/pr-369/befunde-rest/.scratch/architecture/reviews/improvement-rest.md); auch die dort genannten kleineren Punkte gehören zum Umfang.

| Branch | Stand |
| --- | --- |
| `akten-gesamt-3` | Fertig und geprüft. Kommt mit dem nächsten Push in den gemeinsamen Stand; fehlt er dort noch, merge ihn zuerst. Enthält auch `rel-146`. |
| `zugriff-fenster` | Fertig und geprüft, bis auf den Commit `861c928368`. |
| `rel-155` | Fertig und geprüft. |
| `rel-154b` | Gebaut, noch nicht geprüft: das Überschreiben fremder Änderungen an Pull Requests (native-pull-requests/35). Danach bleiben zwei kleinere Punkte. |
| `release-texte-3` | Gebaut, noch nicht geprüft. |
| `ticket-kopf-4` | Geprüft, zwei schwere Einwände offen (workflow-board/92), siehe [Bericht](https://github.com/Luis85/Minimap-Fork/blob/pr-369/reviews-m2/.scratch/architecture/reviews/m2-ticket-kopf.md). |
| `akten-rumpf-zahlen` | Halb fertig (native-pull-requests/36 und 37). Drei Regeltests sind rot, bis `akten-gesamt-3` hineingemergt ist. |
| `agent-gruende-4` | Halb fertig, drei Punkte fehlen. |

Die Nacharbeit zu dateien/99 steht unter „Ergebnis“. dateien/98 gehört zu Paket 04. Prüfe jeden Branch selbst, bevor du ihn übernimmst.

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
- Der aktuelle `pr-369/stand-m3` ist hineingemergt, `npm run check:push` ist grün und alles ist auf `paket/02-offene-fehler` gepusht. In `pr-369/stand-m3` übernommen wird das Paket erst danach und nicht von dir.
- Unter „Ergebnis“ steht kurz: was gebaut ist, was offen ist, welche Fragen der Nutzer entscheiden muss, was nicht geprüft ist.

## Ergebnis

Zwischenstand am 28.12.2026 auf `5cb9607a57`. [dateien/99](../../dateien/issues/99-zurueckgenommene-aenderung-kommt-wieder.md) schützt die Rücknahme während eines laufenden Schreibens beim Wechsel des Feldes und beim Schließen. Nach einem erfolgreichen Auftrag im Hintergrund bleibt die nächste Eingabe gesichert. Beim Wiederherstellen prüft Minimap den aktuellen Stand der Sicherung und beachtet die Speicherautomatik. Die Nacharbeit erhält den Schutz neuerer Eingaben aus dateien/98. Belege und Grenzen der Linux-Läufe stehen im Ticket. Die gemeinsame Prüfung des neuen Stands und die übrigen Tickets sind offen.
