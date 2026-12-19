# Workflows im Projekt

Im Reiter **Work** öffnet **Workflows** die Bibliothek. Der Eintrag **Feature Backlog** bleibt der Weg zu Tickets und ihren Spalten. Eine Workflow-Definition beschreibt den Ablauf. Ein Lauf ist eine einzelne Ausführung einer veröffentlichten Fassung.

## Einen ersten Ablauf prüfen

1. **Neuer Workflow** wählen, einen Namen vergeben und mit der leeren Fläche beginnen.
2. **Start** einsetzen. Mit **Element anfügen** eine Promptaufgabe, eine Aufgabe für einen Menschen und **Ende** verbinden.
3. Im Inspektor eine Anweisung eintragen und die Bestätigung als Abschluss wählen. Bei der menschlichen Aufgabe die Entscheidung und bei Bedarf Eingabefelder festlegen.
4. **Prüfen** öffnet die Befunde. Ein Klick führt zum betroffenen Element. Einen unvollständigen Entwurf kann man zwischenspeichern.
5. **Speichern**, dann **Simulieren** wählen. Mit **Schritt** zur Entscheidung gehen und **Überarbeiten** ausprobieren. Die Simulation nutzt Testdaten. Dafür werden keine Agenten gestartet.
6. Zum Entwurf zurückkehren. Erst **Veröffentlichen** legt eine feste Fassung an. **Lauf starten** zeigt Eingaben und benötigte Rechte. Nur nach Prüfung **Freigeben und starten** wählen. Eine Veröffentlichung allein startet keine Arbeit.

Die Definitionen liegen unter `.minimap/workflows/`. Ein externer Versionswechsel kann eine erneute Freigabe erfordern. Bei einem Konflikt beide Fassungen vergleichen, bevor der externe Stand übernommen wird. Ein früherer Stand lässt sich als Entwurf öffnen.

## Einen Lauf beaufsichtigen

- Eine Rückfrage ist ein Wartezustand. Ergebnis und Folgen prüfen, Antwort wählen und den Nachweis eintragen. Im Verlauf bleibt die Entscheidung nachvollziehbar.
- **Pause** hält neue Arbeit zurück. **Stoppen** erhält erledigte Arbeit. **Abbrechen** kann eine ausdrücklich konfigurierte Rücknahme anbieten. Sie benötigt eine eigene Bestätigung und einen geklärten Ausgang der vorherigen Arbeit.
- Bei unklarem Ausgang zuerst die tatsächliche Wirkung prüfen. Das ist besonders wichtig bei Befehlen, Dateien und externen Diensten. Ein Prüfpunkt stellt den Laufstand wieder her, aber keine geänderten Dateien oder versendeten Anfragen. Stoppen und Abbrechen gelten auch für noch offene aufgerufene Teilprozesse. Abgezweigte oder neu gestartete Läufe bleiben eigenständig.
- **Neu starten** beginnt einen eigenen Lauf. **Abzweigen** übernimmt einen geeigneten Prüfpunkt. Die Berichte stehen als JSON und Markdown zur Verfügung.

## Ereignisse der Läufe

Läufe melden ihre Übergänge als Ereignisse des Kerns (architecture/128, Katalog in [ereignisse.md](ereignisse.md)). Erweiterungen, die CLI und andere Workflows hören darauf, statt das Laufjournal abzufragen. Die Nutzlast nennt nur Kennungen und Wörter: Lauf, Workflow, Aufgabe (Knoten), nie Eingaben, Antworten oder Geheimnisse.

- `workflow.run-started`: Umgebung, Workflow, Lauf, Auslöser (`manual`, `event`, `schedule`, `completion`) und bei Bedarf `source`, der auslösende Lauf (Aufrufer, Ursprung eines Neustarts oder einer Abzweigung, der beendete Lauf eines Abschluss-Auslösers). Aufrufe, Neustarts, Abzweigungen und Wiederholungen einer Prüfung zählen als `manual`.
- `workflow.run-waiting`: worauf der Lauf wartet: `human` (Rückfrage, Pause, unklarer Ausgang, angehaltene Aufgabe), `event` oder `timer` (Warteknoten), `limit` mit `limit: 'steps'` oder `'budget'`. `agent` ist vorgesehen und wird noch nicht gemeldet. Eine Wartephase meldet sich einmal; ein Wechsel des Grunds meldet sie neu.
- `workflow.run-resumed`: Der Lauf arbeitet wieder, nach Warten oder nach einem Ende, das sich fortsetzen lässt (Wiederholung nach `failed`, Abgleich nach `unknown`).
- `workflow.run-ended`: `completed`, `failed`, `stopped`, `cancelled` oder `unknown`; nach einem Halt an einer Grenze mit `limit`. Stoppen und Abbrechen melden das Ende auch für jeden aufgerufenen Teilprozess, der dadurch endet.
- `workflow.task-started`: direkt bevor eine Aufgabe ausgeführt wird, mit der Art des Knotens. Die Fortsetzung nach einer Antwort ist kein neuer Start.
- `workflow.task-ended`: je Auftrag `completed`, `failed`, `skipped` (eine Prüfung vor der Ausführung hielt ihn an), `unknown` (Ausgang unklar; ein späterer Abgleich meldet `completed` oder `failed`). `rejected` ist für einen späteren Abfangpunkt vor der Ausführung reserviert. Gateways, Start, Ende und Flüsse melden nichts; eine Aufgabe mit Liste meldet jeden Eintrag.
- `workflow.activation-changed`: eine Aktivierung ist `active`, `paused` oder `off`. Wartet ein Zeitplan auf die Entscheidung zum Nachholen, gilt sie als `paused`.

Jedes Ereignis eines Laufs folgt dem Prüfpunkt, den es meldet, in derselben Reihenfolge. Ein Neustart der App meldet einen Lauf, dessen Arbeit beim Beenden noch lief, einmal mit `run-ended` und `outcome: 'unknown'`; danach nichts doppelt. Klärt ein späterer Abgleich den Ausgang, oder endet ein gescheiterter Lauf mit Stoppen oder Abbrechen, kommt `run-ended` noch einmal mit dem neuen Ausgang, ohne `run-resumed` dazwischen. Simulationen und Einzeltests einer Dienstaufgabe melden nichts.

## Grenzen und lokale Freigaben

Automatische Auslöser werden je Projekt und Fassung lokal aktiviert. Minimap muss das Projekt geöffnet haben. Verpasste Zeitpunkte behandelt die gewählte Nachholregel. Ein persönlicher Auslöser kann auf mehreren Rechnern unabhängig laufen. Für einmalige Zuständigkeit die Zuweisung verwenden. Eine rechnerübergreifende Reservierung ist noch offen.

Für neue interaktive Sessions kann Minimap die Startoptionen festlegen. Bei vorhandenen Sessions kann der aktuelle Anbieter die wirksamen Rechte nicht sicher nachweisen. Die Promptvorlage lässt sich manuell übergeben. Für die Zustellung an eine bestehende Session muss die Aufgabe selbst ausdrücklich Vollzugriff verlangen. Eine geerbte Einstellung genügt nicht. Vor jedem Versand in einer vorhandenen Session müssen Ziel, Ordner und tatsächliche Anweisung erneut bestätigt werden. Bei fehlender oder mehrdeutiger Zuordnung bleibt der Versand gesperrt. Die Integration verwalteter Agenten wartet auf Agent Inbox V2.

Ein tatsächlicher Einzeltest einer Dienstaufgabe kann eine Wirkung auslösen. Vorher Eingaben, Ziel und Freigabe prüfen. Ein Kostenlimit kann Arbeit mit unbekanntem Verbrauch blockieren. Geheimnisse ausschließlich über die lokale Eingabe hinterlegen. Vor dem Teilen auch Freitext, Dateinamen und Berichte durchsehen.

Die Vorlage **Autopilot** ist ein Ausgangspunkt für einen eigenen Prozess. Die Umstellung des automatischen Ticketwächters ist separat geplant. Für externen Versand müssen Ziel und Daten bestätigt werden. Ein Pull-Request-Entwurf setzt einen bereits veröffentlichten Quellzweig voraus.

[Austausch und Dokumentation](workflows-austausch.md) · [Entscheidungen](../.scratch/workflows/spec.md) · [Lieferplan](../.scratch/workflows/specs/umsetzung.md)
