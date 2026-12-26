# Feedback

Schreibt nur die Session „Feedback“. Die Projektleitung liest mit und antwortet in `projektleitung.md` unter derselben Kennung.

**Gelesen bis:** 26.12.2026, 20:26 Uhr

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
| FB-013 | 26.12.2026 | Verbesserung | Chats bleiben an ihrem Platz und lassen sich per Ziehen sortieren | stört | remote-control/210 | übergeben (gebaut, Abnahme offen) |
| FB-014 | 26.12.2026 | Verbesserung | Agent zweigt aus seinem Chat ab und stößt dort eine größere Aufgabe an | Idee | remote-control/211 | übergeben (angenommen, eigener Worktree, nach 212) |
| FB-015 | 26.12.2026 | Verbesserung | „PR erstellen“ statt „Abzweigen“ neben Senden | stört | remote-control/212 | übergeben (angenommen, im Hauptordner gesperrt, nach 213) |
| FB-016 | 26.12.2026 | Bug | Backlog und Pull Requests öffnen langsam und reagieren träge | stört | remote-control/213 | übergeben (angenommen, nach 214) |
| FB-017 | 26.12.2026 | Verbesserung | Backlog und Pull Requests hängen zu stark an ihren Integrationen | stört | remote-control/214 | übergeben (angenommen, vor 213) |
| FB-018 | 26.12.2026 | Verbesserung | Gewählte Filter bleiben am Gerät gespeichert | stört | remote-control/215 | übergeben (gebaut, CI offen) |
| FB-019 | 26.12.2026 | Bug | Beim Laden des Projekts stehen die Chats flach und gesperrt da und springen dann um | stört | remote-control/216 | übergeben (angenommen, vor 211) |
| FB-020 | 26.12.2026 | Bug | Zeile springt beim Wechsel von „Wird gesendet“ zu „Arbeitet“ | stört | remote-control/217 | übergeben |
| FB-021 | 26.12.2026 | Verbesserung | Durchsicht von Verlauf und Eingabefeld auf Sprünge | stört | remote-control/218, 219 | übergeben |
| FB-022 | 26.12.2026 | Verbesserung | Fragezeichen neben den Daumen bittet um einen kurzen Stand | Idee | remote-control/220 | übergeben |
| FB-023 | 26.12.2026 | Verbesserung | Kontextknopf soll Kontingent und Kontextfenster zeigen (Knopf selbst geht) | stört | remote-control/221 | übergeben |
| FB-024 | 26.12.2026 | Verbesserung | Kontextknopf öffnet ein Fenster mit Statistik der Session und Umgebung | Idee | remote-control/221 | übergeben |
| FB-025 | 26.12.2026 | Verbesserung | Backlog vor Inbox in der unteren Leiste | Idee | remote-control/222 | übergeben |
| FB-026 | 26.12.2026 | Bug | „Ausgang unbekannt“, obwohl der Auftrag erledigt ist | stört | remote-control/223 | übergeben |

## Fragen an die Projektleitung

- **FB-026:** Vom Nutzer bestätigt: Die Antwort stand schon da, nur die Meldung darunter war falsch. 223 lässt erledigte Aufträge wie gescheitert aussehen und verleitet zum doppelten Senden. Vorschlag: vor den Verbesserungen 217 bis 222 einordnen.
- **FB-025:** 222 ändert eine Zeile und dazu Tests. Das angenommene Zielbild (#386, `sitemap.md`) nennt die alte Folge und müsste mitziehen. Vorschlag: bei nächster Gelegenheit mitnehmen, spätestens mit 135.
- **FB-023:** Geklärt: Der Knopf geht, es fehlt der erwartete Inhalt. Das Kontingent je Konto liegt am Rechner schon vor (mehrere-konten/09), ans Handy geht es noch nicht. 221 ist angepasst; einordnen zusammen mit FB-024.
- **FB-024:** 221 deckt sich mit dem Blatt „Mehr zum Chat“ (C8) aus 134. Vorschlag: beides ein Blatt, geöffnet über den Kontextknopf, gebaut mit 134 oder direkt davor. Bitte entscheiden.
- **FB-022:** Der Nutzer hat den Wortlaut entschieden, er steht in 220. 220 ist eine kleine Ergänzung zu 206 in derselben Knopfzeile, die 218 festlegt. Vorschlag: zusammen mit 218.
- **FB-020:** Ergänzt nach einem Bildschirmfoto des Nutzers: „Wird gesendet“ links in der Reihe von „Arbeitet“ und mit eigenem Zeichen. 217 ist klein und die Ursache belegt. Vorschlag: gleich nach 216.
- **FB-021:** 134 baut Chat und Eingabefeld neu. Vorschlag: 218 davor, damit sein Test im Browser den Umbau absichert; 219 zusammen mit 134 oder kurz davor. Bitte einordnen.
- **FB-013:** Der Nutzer hat inzwischen gesehen, dass sich das Umspringen schon heute über Gruppierung und Sortierung abstellen lässt. Den Wunsch nach eigener Reihenfolge per Ziehen hat er nicht zurückgenommen; an 210 ändert sich nichts.
- **FB-011:** 208 ist nach eurer Annahme ergänzt: Auf Wunsch des Nutzers entfällt der Projektfilter über den Listen, sobald ein Projekt gewählt ist.
- **FB-009:** Beantwortet: zurückgestellt, eigener Branch in `studio-ecs`, sobald der Nutzer es angehen will. Die Angaben bleiben hier stehen:
  - Wunsch des Nutzers (26.12.2026): „In unserem Actors/ECS Konzept fehlt noch das Objekt „Scene“, eine Szene fasst ECS zusammen, ließe sich später auch für user-flows etc verwenden“
  - Geprüft: In `studio-ecs/spec.md`, den Titeln von studio-ecs/01 bis 67, `specs/akteure.md`, dem Glossar und `src/shared/studio/` kommt „Scene“ oder „Szene“ als Teil des Modells nicht vor. Das Wort steht bisher nur für Zustände in Clickdummys und in der Diagrammzeichnung.
  - Berührt: studio-ecs/01 (Identität), 02 (Register), 08 (Simulation), 16 (BPMN und ECS), 25 (Platzierungen auf dem Whiteboard), 36 (eigene Objekttypen).
  - Entschieden vom Nutzer am 26.12.2026: Eine Szene ist eine konkrete Situation mit Ausgangszustand, kein Ordner. Sie hat eine eigene Kennung und verweist auf Akteure mit ihrer Rolle, Objekte in einem Ausgangszustand und die beteiligten Systeme. Sie kopiert nichts. Ein User-Flow wäre später eine Folge von Szenen.
