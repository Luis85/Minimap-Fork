# Protokolle, Laufzeiten und Traces im Systemmonitor

21. Dezember 2026 · [Systemmonitor](../spec.md) · [Architektureinstieg](../../../docs/howto/architektur-einstieg.md) · [App, Kern und Plugins](../../architecture/specs/plugin-app-core.md)

## Ziel

Eine Entwicklerin sieht, dass ihr Workflow auf einen Anbieter wartet. Im Systemmonitor findet sie die verantwortliche Instanz, den zeitlichen Ablauf und den zugehörigen Zustandswechsel. Eine Person im Studio sieht dasselbe Ergebnis in Alltagssprache. Sie muss keine Protokolldatei öffnen und darf aus der Ansicht keine Arbeit erneut auslösen.

## Was bereits vorhanden ist

- [Logger](../../../src/main/ports/logger.ts) und [Implementierung](../../../src/main/diagnostics/logger.ts) erzeugen strukturierte Einträge. [RequestContext](../../../src/main/diagnostics/request-context.ts) ordnet Arbeit einschließlich asynchroner Schritte einer Anfrage zu. Langlebige Arbeit wird bewusst mit `outsideRequests` gelöst.
- Die Erweiterungsschnittstelle hat bereits einen [Logger](../../../src/shared/extension-api/api.ts). Der Diagnosezugang ergänzt ihn kompatibel. Freie Texte aus Erweiterungen sind keine freigegebenen Monitorfelder.
- [User Timing](../../../src/renderer/src/util/performance.ts) und die [explizite Aufzeichnung](../../../src/main/ports/diagnostics.ts) bleiben eigene Werkzeuge. Für die laufende Anzeige ist kein Start einer Chromium-Aufzeichnung erforderlich.
- Der [Monitor](../../../src/main/system-monitor/monitor.ts) besitzt sein Abo und liefert sichtbaren Fenstern alle zwei Sekunden einen Stand. Q25 und Q28 gelten weiter. Das Ausblenden der Seite beendet die zusätzlichen Monitorarbeiten. Das normale Fehlerprotokoll der App bleibt unabhängig.

## Entscheidungen für den ersten Schnitt

1. **Schicht und Eigentümer.** Das Fachmodul entscheidet, welcher Vorgang stattfindet. Das Diagnosemodul verbindet Identität, Zeitpunkt, Dauer und Ergebnis. Die App reicht begrenzte Zugänge weiter. Der Monitor liest eine geprüfte Sicht. Kein gemessenes Modul importiert eine Monitor-Komponente oder sendet direkt an ein Fenster.
2. **Ein Vorgang, drei Sichten.** Ein strukturierter Eintrag nennt Quelle, Operation, Stufe und Ergebnis. Die Messung liefert die Dauer in Millisekunden. Ein Trace verbindet zusammengehörige Schritte über eine Ablaufkennung, eine Schrittkennung und den Bezug zum übergeordneten Schritt. Die Quelle und die Operation stammen aus einem geprüften Katalog.
3. **Zeit.** Dauern kommen aus einer monotonen Uhr im jeweiligen Prozess. Ein Zeitstempel dient der Einordnung. Laufzeiten paralleler Schritte dürfen nicht aufaddiert und als Gesamtdauer ausgegeben werden. Ein fehlender Messwert bleibt von null unterscheidbar.
4. **Datenminimierung.** Keine Prompts, Antworten, Umgebungsvariablen, Pfade, Nutzdaten, Rohfehler oder Befehlszeilen im Diagnosezusatz. Kein Netzwerkexport. Die bestehende Terminalansicht hat einen separaten Vertrag. Der Monitor liest keine ungefilterten Logdateien.
5. **Last und Ausfall.** Der erste Schnitt liefert nur den aktuellen Messdurchlauf im vorhandenen Snapshot. Die Erweiterung um mehrere Quellen braucht einen begrenzten Speicher mit sichtbaren Auslassungen und Abmeldung je Scope. Nie synchron pro Messung auf die Platte schreiben. Diagnosefehler dürfen das fachliche Ergebnis nicht ändern oder sich selbst erneut protokollieren.
6. **Korrelation.** `requestId` bezeichnet eine Anfrage. Eine Trace-Kennung bezeichnet einen zusammengehörigen Ablauf. Ein Watcher lebt länger als seine Startanfrage. Ein späterer Takt bekommt einen neuen Trace und kann auf die Ursache verweisen. Prozessübergreifende Elternbezüge werden vom Host geprüft. Ein Fremdmodul darf keine Identität oder fremde Umgebung vorgeben.
7. **Rückweg.** Einträge können eine fachliche Quelle, Fassung oder Laufkennung referenzieren. Auflösung und Berechtigung erfolgen beim Öffnen erneut im zuständigen Modul. Die Darstellung bleibt lesend. Die Wiedergabe einer Spur darf keine Automation, Session oder Workflow-Aufgabe starten.

## Lieferfolge

| Ticket | Umfang | Abhängigkeit |
| --- | --- | --- |
| [05](../issues/05-erste-messspur.md) | Vertikaler Schnitt am eingebauten Monitor. Eine Messung mit parallelen Schritten, Status und Dauer im selben Fenster. | Bestehender Monitor |
| [06](../issues/06-diagnosezugang.md) | Gemeinsamer begrenzter Zugang für interne Module, Logger und Laufzeitkontext. | 05 |
| [07](../issues/07-plugin-host.md) | An den Host gebundener Zugang für Nutzererweiterungen mit kontrollierter Weitergabe und Widerruf. | 06, erweiterungen/48 und /51, prozesse-und-zusammenbau/15 |
| [08](../issues/08-workflow-ecs.md) | Zusammenhang von Workflow, ECS-System, Auslöser, Agentenauftrag und Hintergrundarbeit. | 06, studio-ecs/07 und /18 |
| [09](../issues/09-monitor-details.md) | Verlauf, Filter und Detailansicht je Quelle samt verständlichen Lücken. | 06 |
| [10](../issues/10-diagnose-vertrag.md) | Gemeinsame Prüfung in zwei Umgebungen unter Last und bei Hostwechsel. | 07, 08 und 09 |

Die drei Folgewege nach 06 sind unabhängig. Der lokale Diagnosezugang ist keine Voraussetzung für das Anlegen von Objekten, die Regelbibliothek oder eine isolierte Simulation. Die Diagnose von produktiven Auslösern folgt den stabilisierten Arbeitswegen. Kein Weg setzt einen eingehenden Diagnosedatensatz mit einem fachlichen Ereignis gleich.

## Referenzfall zur Abnahme

Zwei Fenster beobachten zwei Projekte. Ein Workflow ruft in A eine Fähigkeit auf, der Anbieter wartet, eine Person bestätigt, danach startet der Host neu. Die Anzeige in A zeigt die Wartezeit getrennt von der aktiven Laufzeit, den wirklichen Anbieter und das Ergebnis oder „Ausgang unbekannt“. B sieht keine Einträge aus A. Schließen beider Monitorseiten beendet die zusätzlichen Abos. Ein synthetischer Test kontrolliert denselben Fall mit vertauschter Öffnungsreihenfolge und ohne echten Anbieter.
