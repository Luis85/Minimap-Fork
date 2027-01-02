# Stand 07 · Entscheidungen zum Composer

[Zum Rundgang](README.md) · [Vorheriger Stand](../stand-06/README.md)

## Was wir entschieden haben

| Schritt | Verhalten |
| --- | --- |
| 01 | Aktion, Ziel und Bezug bleiben verborgen, solange sie der Ansicht entsprechen. Nur Abweichungen werden sichtbar und lassen sich entfernen. |
| 02 | Ein Plus vereint Anhänge, Verknüpfungen und Aktionen. Die Ansicht beeinflusst die Reihenfolge. „Alle Aktionen“ und `/` bieten dieselbe Suche. |
| 03 | Feedback übernimmt Ansicht und Fassung. Im Feedbackmodus markiert ein Tipp optional ein Element. Außerhalb bedient er die Vorschau. |
| 04 | To-do, Aufgabe und Ticket sind eine Aufgabe mit unterschiedlichem Detailgrad. Ein Satz genügt. Beschreibung, Bezüge und Anhänge ergänzen ihn. Der Agent legt seine Aufgaben selbst an, pflegt und schließt sie. Manuelle Verwaltung bleibt möglich. |
| 05 | Die Ansicht bestimmt das Standardziel. Über `@` sind alle Entitäten der Minimap referenzierbar. Eine Erwähnung allein verschiebt nichts und beauftragt keinen Agenten. |
| 06 | Direkte Aktionen erhalten eine kurze Bestätigung mit „Öffnen“. Die Ansicht bleibt erhalten. Bei Fehlern bleibt der Entwurf stehen. Irreversible Aktionen und formale Freigaben erfordern eine bewusste Entscheidung. |
| 07 | Der Feature-Chat bleibt über alle Vorhaben erhalten. Ein aktiver Agent erkennt konkrete Änderungswünsche, startet ein verknüpftes Vorhaben und führt das Gespräch dort weiter. Bei Unklarheit fragt er kurz nach. |
| 08 | Auch bei Rückfragen, Entscheidungen und Freigaben bleibt der Composer bedienbar. Freier Text kann keine formale Freigabe erteilen. Nur die angezeigte Fassung lässt sich mit einem Tipp übernehmen. Eine neue Fassung entwertet die alte Freigabe. |

## Wohin die Eingabe gehört

| Ort | Standardziel |
| --- | --- |
| Haus und Backlog ohne Auswahl | Projekt |
| Feature und sein Chat | Feature |
| Vorhaben und sein Chat | Vorhaben |
| Vorschau | Zugehöriges Vorhaben mit Ansicht und Fassung |
| Inbox | Die Anfrage führt zum betreffenden Gespräch |

Bei der Aufgabe im Rundgang ist die Hafermilch die markierte Stelle, die Einkaufsliste ein zusätzlicher Verweis und „Einkäufe abhaken“ das Ziel. Nur ein ausdrückliches „Als Ziel verwenden“ ändert diese Zuordnung. Der sichtbare Zielhinweis lässt sich wieder entfernen.

## Was die Demo abbildet

Handy und Desktop teilen Aktionen, Zustände und Berechtigungsannahmen. Die Auswahl erscheint unten oder mittig. Alle Befehle sind per Tipp erreichbar. Eingabe setzt eine neue Zeile, Strg oder ⌘ mit Eingabe sendet. Das Plus funktioniert auch bei einer offenen Freigabe.

Die Demo arbeitet mit einem lokalen Beispielprojekt. Die Suche findet die hinterlegten Entitäten und neue Sitzungseinträge. Die Auswahl „Nur verknüpfen“ oder „Als Ziel verwenden“ ist ein Gestaltungsvorschlag für geeignete Ziele. Die Vorschau zeigt eine einzelne testbare Einkaufsliste. Ein geänderter Stand wird durch die Fassung simuliert.

Der Agent ist anfangs aus. Er nutzt einfache Satzmuster und einen zeitgesteuerten Aufgabenverlauf. Er gibt keine echten fachlichen Antworten. Dateien erscheinen nur mit Namen. Die Demo simuliert Freigabe und Prüfungen. Sie schreibt weder in ein Repository noch in die App. Echte Rechte, dauerhafte Speicherung, Synchronisierung und die Ausführung durch Agenten gehören zur späteren Umsetzung.
