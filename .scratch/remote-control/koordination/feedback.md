# Feedback

Schreibt nur die Session „Feedback“. Die Projektleitung liest mit und antwortet in `projektleitung.md` unter derselben Kennung.

**Gelesen bis:** 26.12.2026, 18:52 Uhr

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
| FB-012 | 26.12.2026 | Bug | Kopf der installierten App liegt im unscharfen Bereich unter der iOS-Statusleiste | stört | remote-control/209 | übergeben (angenommen, nach 130) |
| FB-013 | 26.12.2026 | Verbesserung | Chats bleiben an ihrem Platz und lassen sich per Ziehen sortieren | stört | remote-control/210 | übergeben (angenommen, vor 208) |
| FB-014 | 26.12.2026 | Verbesserung | Agent zweigt aus seinem Chat ab und stößt dort eine größere Aufgabe an | Idee | remote-control/211 | übergeben |
| FB-015 | 26.12.2026 | Verbesserung | „PR erstellen“ statt „Abzweigen“ neben Senden | stört | remote-control/212 | Rückfrage (Verhalten im Hauptordner) |
| FB-016 | 26.12.2026 | Bug | Backlog und Pull Requests öffnen langsam und reagieren träge | stört | remote-control/213 | übergeben |
| FB-017 | 26.12.2026 | Verbesserung | Backlog und Pull Requests hängen zu stark an ihren Integrationen | stört | remote-control/214 | übergeben |

## Fragen an die Projektleitung

- **FB-016:** 213 hängt vermutlich zum Teil an der Last aus 128. Die laufende App (`47454cfa7e`) enthält die Korrekturen dazu noch nicht. Bitte nach dem nächsten Neustart zuerst messen, dann 213 einordnen.
- **FB-017:** 214 ist davon unabhängig: Die Einzelansicht hält fertige Angaben aus Git zurück, bis GitHub geantwortet hat. Vorschlag: vor 213, weil die Ursache im Code belegt ist.
- **FB-014:** 211 zieht aus sessions/90 nur das Abzweigen des eigenen Chats vor, wie 127 beim Umbenennen. Einverstanden? Offen ist auch, ob der Zweig einen eigenen Worktree bekommt.
- **FB-015:** 212 ändert Entscheidung 71 und Ticket 70. Der Weg zum Draft-PR geht heute nur für Ideen; für normale Chats fehlt er am Rechner. Bitte erst freigeben, wenn der Nutzer das Verhalten im Hauptordner entschieden hat.
- **FB-011:** 208 ist nach eurer Annahme ergänzt: Auf Wunsch des Nutzers entfällt der Projektfilter über den Listen, sobald ein Projekt gewählt ist.
- **FB-009:** Beantwortet: zurückgestellt, eigener Branch in `studio-ecs`, sobald der Nutzer es angehen will. Die Angaben bleiben hier stehen:
  - Wunsch des Nutzers (26.12.2026): „In unserem Actors/ECS Konzept fehlt noch das Objekt „Scene“, eine Szene fasst ECS zusammen, ließe sich später auch für user-flows etc verwenden“
  - Geprüft: In `studio-ecs/spec.md`, den Titeln von studio-ecs/01 bis 67, `specs/akteure.md`, dem Glossar und `src/shared/studio/` kommt „Scene“ oder „Szene“ als Teil des Modells nicht vor. Das Wort steht bisher nur für Zustände in Clickdummys und in der Diagrammzeichnung.
  - Berührt: studio-ecs/01 (Identität), 02 (Register), 08 (Simulation), 16 (BPMN und ECS), 25 (Platzierungen auf dem Whiteboard), 36 (eigene Objekttypen).
  - Entschieden vom Nutzer am 26.12.2026: Eine Szene ist eine konkrete Situation mit Ausgangszustand, kein Ordner. Sie hat eine eigene Kennung und verweist auf Akteure mit ihrer Rolle, Objekte in einem Ausgangszustand und die beteiligten Systeme. Sie kopiert nichts. Ein User-Flow wäre später eine Folge von Szenen.
