# Ein Model-Router im Kern wählt Anbieter und Modell

30. Dezember 2026 · Status: angenommen, nichts davon gebaut · Plan: [Zielarchitektur](../../.scratch/architecture/specs/zielarchitektur.md), E405 bis E411

## Ausgangslage

Minimap spricht mit mehreren Anbietern ([ADR 0020](0020-agent-provider.md), [ADR 0029](0029-ollama-als-eigener-anbieter.md)). Künftig soll ein Prompt oder eine Aufgabe automatisch an den Anbieter gehen, der am besten passt. Dafür braucht es eine Stelle, die entscheidet, und eine Reihenfolge, nach der sie das tut.

## Entscheidung

- **Der Model-Router ist ein Modul des Kerns.** Er wählt Anbieter und Modell. Den Aufruf führt das Plugin des gewählten Anbieters aus. Der Router kennt keine Protokolle und keine Anmeldung.
- **Feste, sichtbare Regeln je Aufgabentyp.** Der Nutzer kann die Wahl jederzeit überstimmen. Der Router lernt vorerst nicht selbst.
- **Fünf Aufgabentypen zum Anfang:** Planen, Umsetzen, Prüfen, Recherchieren und Kleinkram (etwa Titel oder Zusammenfassungen). Den Typ legt der Auslöser fest, zum Beispiel der Schritt eines Workflows. Der Nutzer kann ihn ändern. Ein freier Prompt aus dem Composer gilt als „Umsetzen“, bis der Nutzer etwas anderes wählt; Minimap rät den Typ nicht mit einem Modell.
- **Ort der Regeln:** Minimap liefert Standardregeln mit, das Projekt kann sie überschreiben. Bearbeitet werden sie in den Einstellungen als Tabelle.
- **Ausfall oder leeres Kontingent:** Vor dem Start nimmt der Router den nächsten erlaubten Anbieter und sagt es als Satz. Im laufenden Gespräch bietet Minimap eine neue, verknüpfte Session an. Wird der Ersatz je Aufruf bezahlt, fragt es vorher; läuft niemand mit, wartet die Aufgabe.
- **Rangfolge der Kriterien:**
  1. Datenschutz als harte Grenze: Was lokal bleiben muss, geht nie an einen Cloud-Anbieter.
  2. Eignung für den Aufgabentyp.
  3. Freies Kontingent und Kosten.
  4. Tempo, wenn sonst Gleichstand herrscht.
- **Terminal-Sessions routet er nicht.** Dort wählt der Nutzer den Anbieter bewusst.
- **Lokal bleiben:** Eine Einstellung je Projekt legt fest, ob Aufgaben lokal bleiben müssen. Eine einzelne Aufgabe kann das nur verschärfen, nie lockern.
- **Ort im Ablauf:** Der Router entscheidet, bevor die Harness-Laufzeit ein Backend startet. Die Harness-Laufzeit bleibt der eine Weg zum Modell.
- **Zeitpunkt:** Er wählt beim Start einer Session oder eines Laufs. Mitten im Gespräch wechselt er nicht, denn ein anderer Anbieter bedeutet eine neue, verknüpfte Session (ADR 0020, E372).
- **Kein passender Anbieter:** Der Start wird mit Grund abgelehnt. Der Router weicht nie still auf einen Anbieter aus, den die Datenschutzgrenze ausschließt.
- **Überstimmen:** Eine ausdrückliche Wahl des Nutzers geht den Kriterien 2 bis 4 vor. Die Datenschutzgrenze ändert er nur an ihrer eigenen Einstellung, nicht nebenbei beim Start.
- **Nur Erlaubtes:** Zur Wahl stehen nur Anbieter, die in der Umgebung erlaubt und angemeldet sind. Konten wechselt der Router nicht; das darf nur der Mensch (E119).
- **Nachvollziehbar:** Jede Wahl steht mit Regel und Grund im Journal.

## Folgen

- Ein neuer Anbieter kommt als Plugin dazu und meldet seine Modelle und Fähigkeiten. Der Router muss dafür nicht umgebaut werden.
- Kontingent und Kosten müssen je Anbieter vergleichbar vorliegen. Fehlt ein Wert, gilt er als unbekannt und nicht als null.
- Ausgeschlossen sind ein Router in einem einzelnen Client, eine eigene Auswahl je Plugin und ein externer Gateway-Dienst als Pflicht.

## Tickets

agent-providers/47 bis 53, angelegt am 30. Dezember 2026.
