# Stand 05 · Was sich gegenüber Stand 04 ändert

[Concept-Board](README.md) · [Frühere Screens](../stand-04/README.md) · [Recherche und Testplan](../stand-04/recherche.md)

## Die zwölf Entscheidungen

Die Nummern links beziehen sich auf Stand 04. Rechts stehen die neuen Bilder. Mehrere Bilder zeigen nacheinander denselben Chat.

| Bisher | Vereinbart | Stand 05 |
| --- | --- | --- |
| 01 · Prüfanfrage | Die Anfrage steht im Chat. Die Inbox bündelt offene Anfragen und führt direkt zur richtigen Nachricht. Nach Erledigung verschwindet der offene Eintrag. | [01](01.png) |
| 02 · Vergleich | „Ausprobieren“ führt direkt zum relevanten Schritt. „Änderungen ansehen“ zeigt auf Wunsch vorher und nachher. | [01](01.png), [B](B.png) |
| 03 · Vorschau | Vollbild für Clickdummy oder App mit „Zurück“ und „Feedback“. Die Prüffrage bleibt bei Bedarf einblendbar. Keine permanenten Bewertungsaktionen. | [02](02.png) |
| 04 · Rückmeldung | Der vertraute Composer liegt über der Vorschau. Ansicht, Zustand, Fassung und letzter Schritt bleiben am Feedback. Ein klarer Auftrag startet sofort die erlaubte Umsetzung. Eine Beobachtung wird dokumentiert. Nur bei Bedarf fragt der Agent nach. | [03](03.png), [A](A.png) |
| 05 · Erneut prüfen | Die Antwort hängt an der ursprünglichen Nachricht. Die Vorschau meldet eine neue Fassung. Erst der Nutzer aktualisiert. Der erneute Test öffnet dieselbe Stelle mit denselben Testdaten. | [04](04.png), [05](05.png), [B](B.png) |
| 06 · Fachliche Bestätigung | Eine Antwort im Chat erledigt genau den getesteten Punkt in der getesteten Fassung. Weitere Wünsche starten die nächste Runde. Vertagte Punkte bleiben offen. | [06](06.png) |
| 07 · Arbeitsstand | Der Chatkopf zeigt dauerhaft einen kurzen Status des Teams. Fortschritt, aktive Agenten, Aufgaben, offene Entscheidungen und Ergebnisse stehen im Vorhaben. Benachrichtigungen bei notwendiger Mitwirkung und vereinbarten Meilensteinen. | [06](06.png), [08](08.png), [D](D.png) |
| 08 · Technische Prüfung | Ein unabhängiger Agent prüft Anforderungen, Architekturvorgaben, Änderungen und Tests. Das Team korrigiert innerhalb seiner Rechte selbstständig. Die Zusammenfassung steht im Chat. Details sind über das Vorhaben erreichbar. | [07](07.png), [C](C.png), [D](D.png) |
| 09 · Übernahme | Die Freigabekarte ersetzt den Composer. Fassung, Ziel, Wirkung und alle vier Aktionen stehen offen da. Ein Tipp auf „Fassung 4 übernehmen“ genügt. Bei neuer Fassung ist eine neue Freigabe nötig. | [07](07.png), [E](E.png) |
| 10 · Warten | Die Karte wird zur Statusmeldung. Der Composer ist sofort wieder frei. Der Chatkopf zeigt „Übernahme läuft“. Der Agent überwacht den Auftrag. Nur bei ungelösten Problemen entsteht eine neue Anfrage. | [08](08.png) |
| 11 · Abgeschlossen | Nach bestätigter Übernahme meldet der Chat das Ergebnis. Das Vorhaben verlässt Work. Gespräche, Artefakte und Entscheidungen bleiben erhalten. Im abgeschlossenen Chat erzeugt ein neuer Änderungswunsch ein verknüpftes Vorhaben. | [09](09.png), [F](F.png) |
| 12 · Ergebnis | „Feature ansehen“ öffnet die bestehende Detailansicht mit Beschreibung, Vorschau, Vorhaben, Entscheidungen und Verlauf. Jedes Feature besitzt einen dauerhaften Chat für seine Weiterentwicklung. Kein eigener Abschlussbildschirm. | [10](10.png), [11](11.png), [12](12.png) |

## Was bewirkt eine Nachricht?

| Situation | Beispiel | Folge |
| --- | --- | --- |
| Laufender Test | „Hier verliere ich den Überblick.“ | Beobachtung mit Kontext speichern. Bei Bedarf nachfragen. |
| Laufendes Vorhaben | „Bitte zeige eine Aktion zum Zurücknehmen.“ | Das Team beginnt die Änderung im selben Vorhaben. |
| Direkt nach dem Test | „Ja, passt.“ | Den eindeutig zugeordneten Feedbackpunkt schließen. Bei unklarem Bezug nachfragen. |
| Thema vertagt | „Das klären wir später.“ | Punkt offen halten. |
| Vorhaben abgeschlossen | „Warum bleibt der Artikel sichtbar?“ | Im bestehenden Chat mit Verweis auf die Entscheidung antworten. |
| Feature-Chat oder abgeschlossenes Vorhaben | „Bitte ergänzt Mengen.“ | Neues Vorhaben unter demselben Feature anlegen und von der auslösenden Nachricht aus verlinken. |

## Ein Feature, mehrere Gespräche

```mermaid
flowchart TB
  F["Feature · Gemeinsame Einkaufsliste"] --- C["Dauerhafter Feature-Chat"]
  F --- A["Liste teilen · abgeschlossen"]
  F --- B["Einkäufe abhaken · abgeschlossen"]
  F --- N["Mengen ergänzen · in Work"]
  A --- A1["Chat zu Einladungen"]
  B --- B1["Chat zum Abhaken"]
  C -->|"Neuer Wunsch"| N
  B1 -.->|"Alternativer Ausgangspunkt"| N
  N --- N1["Eigener Chat zur Ideation"]
  N1 -.->|"Ergebnis und Entscheidungen"| F
```

Der Feature-Chat überdauert einzelne Vorhaben. Er beantwortet Fragen mit dem jeweils relevanten Zusammenhang und verweist auf die ursprünglichen Gespräche. Ein Vorhaben hat einen eigenen Fortschritt, eigene Sitzungen und einen eigenen Arbeitsstand. In Work führt es weiter zum zuletzt aktiven Chat. Der Titel öffnet die Übersicht. Das Feature bleibt die lebende Dokumentation. Jeder Gesprächsknoten behält seinen Ursprung in der Minimap.

## Was automatisch geschieht und wo der Mensch entscheidet

- Die Freigabekarte ist für bewusste Phasenwechsel und die finale Übernahme vorgesehen. Ein „Passt“ oder eine neue Nachricht im Composer löst keine formale Übernahme aus.
- Die technische Prüfung läuft selbstständig. Ein Agent umgeht keine vorgeschriebene menschliche Prüfung. Eine ungelöste Frage erscheint mit ihrem Kontext im Chat und in der Inbox.
- Ein Tipp beauftragt nur die angezeigte Fassung für das angezeigte Ziel. Bei geänderten Voraussetzungen wird der alte Auftrag nicht auf einen anderen Stand übertragen. Bei unterbrochener Verbindung zuerst den Status des bestehenden Auftrags prüfen. Keine doppelte Beauftragung.
- Übernahme und Veröffentlichung bleiben getrennte Zustände. Löst die Übernahme automatisch eine Veröffentlichung aus, steht das vor dem Tipp auf der Karte. Das Beispiel zeigt eine separate Veröffentlichung.
- Die bekannten Sonderfälle aus [Stand 04](../stand-04/entscheidungen.md) bleiben fachlich relevant. Die Rückmeldung dazu erfolgt nach den Regeln aus Stand 05 im Gespräch, in der Vorschau oder in den optionalen Details.

**Darstellungsvorschläge für das Review:** Die Position des Aktualisierungshinweises, die Statusformulierungen und der Einstieg „Feature-Chat öffnen“ sind beispielhaft. Die Abbildungen zeigen den Ablauf ohne echte Ausführung.
