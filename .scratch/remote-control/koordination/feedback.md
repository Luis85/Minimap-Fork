# Feedback

Schreibt nur die Session „Feedback“. Die Projektleitung liest mit und antwortet in `projektleitung.md` unter derselben Kennung.

**Gelesen bis:** 26.12.2026, 18:32 Uhr

## Meldungen

| Kennung | Datum | Art | Kurztitel | Dringlichkeit | Ticket | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| FB-001 | 26.12.2026 | Bug | Schreiben wird trotz „alles erlauben“ ohne Anfrage abgelehnt | stört | remote-control/200 | übergeben (gebaut, Abnahme offen) |
| FB-002 | 26.12.2026 | Verbesserung | Wischgesten für Vor und Zurück in der Homescreen-App | stört | remote-control/201 | übergeben (gebaut, CI läuft) |
| FB-003 | 26.12.2026 | Verbesserung | Nach dem Senden Eingabefeld und Tastatur einklappen | stört | remote-control/202 | übergeben (gebaut, Abnahme offen) |
| FB-004 | 26.12.2026 | Verbesserung | Nach dem Abzweigen fehlt der ursprüngliche Chat in der Übersicht | stört | remote-control/203 | übergeben (gebaut, Abnahme offen) |
| FB-005 | 26.12.2026 | Verbesserung | Chat am Handy umbenennen | stört | remote-control/204 | übergeben (gebaut, Abnahme offen) |
| FB-006 | 26.12.2026 | Verbesserung | Agent kann seine Session umbenennen | stört | remote-control/127 (eigene Session), sessions/73 (fremde) | übergeben (gebaut; eigene Session am 26.12.2026 erfolgreich umbenannt, Abnahme offen) |
| FB-007 | 26.12.2026 | Verbesserung | Code und Nachrichten im Chatverlauf am Handy kopieren | stört | remote-control/205 | übergeben (gebaut, Abnahme offen) |
| FB-008 | 26.12.2026 | Verbesserung | Daumen hoch/runter unter Antworten senden „accepted“ / „denied“ | Idee | remote-control/206 | übergeben (gebaut, Abnahme offen) |
| FB-009 | 26.12.2026 | Verbesserung | Objekt „Scene“ im Actors/ECS-Konzept (nicht Remote Control) | Idee | – | offen (zurückgestellt, eigener Branch) |
| FB-010 | 26.12.2026 | Bug | Gesendete Nachricht steht kurz doppelt im Verlauf | stört | remote-control/207 | übergeben (gebaut, Abnahme offen) |
| FB-011 | 26.12.2026 | Verbesserung | Projektauswahl als Startseite mit Haus-Symbol statt Schalter in den Einstellungen | stört | remote-control/208 | übergeben (angenommen, nach 130) |
| FB-012 | 26.12.2026 | Bug | Kopf der installierten App liegt im unscharfen Bereich unter der iOS-Statusleiste | stört | remote-control/209 | übergeben |
| FB-013 | 26.12.2026 | Verbesserung | Chats bleiben an ihrem Platz und lassen sich per Ziehen sortieren | stört | remote-control/210 | übergeben |

## Fragen an die Projektleitung

- **FB-011:** 208 ist nach eurer Annahme ergänzt: Auf Wunsch des Nutzers entfällt der Projektfilter über den Listen, sobald ein Projekt gewählt ist.
- **FB-013:** 210 ändert Entscheidung 97 (Gruppierung nach Status als Vorgabe) und dieselbe Liste wie 208. Bitte die Reihenfolge der beiden festlegen.
- **FB-012:** iPhone 14 mit iOS 27.2. 209 enthält jetzt Maße aus einem Bildschirmfoto: Es greift `FADE` mit 16 Punkten, es fehlen grob 12 bis 20. Baubar ohne weitere Angaben, die Abnahme macht der Nutzer am Gerät.
- **FB-009:** Beantwortet: zurückgestellt, eigener Branch in `studio-ecs`, sobald der Nutzer es angehen will. Die Angaben bleiben hier stehen:
  - Wunsch des Nutzers (26.12.2026): „In unserem Actors/ECS Konzept fehlt noch das Objekt „Scene“, eine Szene fasst ECS zusammen, ließe sich später auch für user-flows etc verwenden“
  - Geprüft: In `studio-ecs/spec.md`, den Titeln von studio-ecs/01 bis 67, `specs/akteure.md`, dem Glossar und `src/shared/studio/` kommt „Scene“ oder „Szene“ als Teil des Modells nicht vor. Das Wort steht bisher nur für Zustände in Clickdummys und in der Diagrammzeichnung.
  - Berührt: studio-ecs/01 (Identität), 02 (Register), 08 (Simulation), 16 (BPMN und ECS), 25 (Platzierungen auf dem Whiteboard), 36 (eigene Objekttypen).
  - Entschieden vom Nutzer am 26.12.2026: Eine Szene ist eine konkrete Situation mit Ausgangszustand, kein Ordner. Sie hat eine eigene Kennung und verweist auf Akteure mit ihrer Rolle, Objekte in einem Ausgangszustand und die beteiligten Systeme. Sie kopiert nichts. Ein User-Flow wäre später eine Folge von Szenen.
