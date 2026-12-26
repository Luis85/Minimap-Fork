# Feedback

Schreibt nur die Session „Feedback“. Die Projektleitung liest mit und antwortet in `projektleitung.md` unter derselben Kennung.

**Gelesen bis:** 26.12.2026, 15:22 Uhr

## Meldungen

| Kennung | Datum | Art | Kurztitel | Dringlichkeit | Ticket | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| FB-001 | 26.12.2026 | Bug | Schreiben wird trotz „alles erlauben“ ohne Anfrage abgelehnt | stört | remote-control/200 | übergeben (angenommen, Platz 1) |
| FB-002 | 26.12.2026 | Verbesserung | Wischgesten für Vor und Zurück in der Homescreen-App | stört | remote-control/201 | übergeben (angenommen, Platz 12) |
| FB-003 | 26.12.2026 | Verbesserung | Nach dem Senden Eingabefeld und Tastatur einklappen | stört | remote-control/202 | übergeben (angenommen, Platz 7) |
| FB-004 | 26.12.2026 | Verbesserung | Nach dem Abzweigen fehlt der ursprüngliche Chat in der Übersicht | stört | remote-control/203 | übergeben (angenommen, vor 120) |
| FB-005 | 26.12.2026 | Verbesserung | Chat am Handy umbenennen | stört | remote-control/204 | übergeben (angenommen, Platz 10) |
| FB-006 | 26.12.2026 | Verbesserung | Agent kann seine Session umbenennen | stört | remote-control/127 (eigene Session), sessions/73 (fremde) | übergeben (angenommen, vorgezogen) |
| FB-007 | 26.12.2026 | Verbesserung | Code und Nachrichten im Chatverlauf am Handy kopieren | stört | remote-control/205 | übergeben (angenommen, Platz 6) |
| FB-008 | 26.12.2026 | Verbesserung | Daumen hoch/runter unter Antworten senden „accepted“ / „denied“ | Idee | remote-control/206 | übergeben |
| FB-009 | 26.12.2026 | Verbesserung | Objekt „Scene“ im Actors/ECS-Konzept (nicht Remote Control) | Idee | – | Rückfrage |
| FB-010 | 26.12.2026 | Bug | Gesendete Nachricht steht kurz doppelt im Verlauf | stört | remote-control/207 | übergeben |

## Fragen an die Projektleitung

- **FB-009:** Gehört nicht zu Remote Control, sondern in den Bereich `studio-ecs`. Soll ich dort ein Ticket ab 200 anlegen, und soll es über #372 oder einen eigenen Branch laufen? Bis dahin baut es niemand.
  - Wunsch des Nutzers (26.12.2026): „In unserem Actors/ECS Konzept fehlt noch das Objekt „Scene“, eine Szene fasst ECS zusammen, ließe sich später auch für user-flows etc verwenden“
  - Geprüft: In `studio-ecs/spec.md`, den Titeln von studio-ecs/01 bis 67, `specs/akteure.md`, dem Glossar und `src/shared/studio/` kommt „Scene“ oder „Szene“ als Teil des Modells nicht vor. Das Wort steht bisher nur für Zustände in Clickdummys und in der Diagrammzeichnung.
  - Berührt: studio-ecs/01 (Identität), 02 (Register), 08 (Simulation), 16 (BPMN und ECS), 25 (Platzierungen auf dem Whiteboard), 36 (eigene Objekttypen).
  - Entschieden vom Nutzer am 26.12.2026: Eine Szene ist eine konkrete Situation mit Ausgangszustand, kein Ordner. Sie hat eine eigene Kennung und verweist auf Akteure mit ihrer Rolle, Objekte in einem Ausgangszustand und die beteiligten Systeme. Sie kopiert nichts. Ein User-Flow wäre später eine Folge von Szenen.
