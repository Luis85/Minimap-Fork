# Validierung

Stand 22.12.2026. Drei Ebenen, von der Regel bis zur App. **Nicht geprüft** ist ein vollständiger Lauf mit echten Agenten und echten Entscheidungen; das bleibt für den ersten Einsatz.

| Ebene | Was echt ist | Was gestellt ist | Nachweis |
| --- | --- | --- | --- |
| Ablauf | BPMN-Dateien, Leser, Modellprüfung, Ablaufsteuerung | Antworten | `tests/unit/shared/workflows/bpmn/wertstrom.test.ts` |
| Lauf in der App | zusätzlich Bibliothek, Veröffentlichung, Freigaben, Journal, Teilläufe, Neustart | Arbeit der Agenten, Antworten | `tests/unit/main/workflows/monitor/wertstrom.test.ts` |
| Oberfläche | Dev-App mit eigenem Profil und Beispielordner | nichts gestartet | Von Hand am 22.12.2026: alle acht in der Bibliothek; Lieferung, Lösung und Hotfix im Editor; Hotfix „Keine Probleme gefunden“ und Simulation gestartet |

## Szenarien

| # | Szenario | Weg | Geprüfter Rücksprung oder Abbruch |
| --- | --- | --- | --- |
| 1 | Neue Produktidee | Discovery → Lösung → Verfeinerung → Lieferung → Release → Wirkung | Erst weiter forschen, dann weiter. 1b: verwerfen, nichts wird gebaut |
| 2 | Neues Minimap-Feature | Lösung → Verfeinerung → Lieferung | Entwurf zurück, beide Prüfungen laufen erneut, Anforderungen bleiben |
| 3 | Kleiner Bugfix | Lieferung in sieben Schritten | Unabhängiger Beleg bleibt auch bei `fast` |
| 4 | Komplexe Architekturänderung | Lösung ohne Oberfläche → Verfeinerung → Lieferung | Untragfähige Architektur geht zurück zur Technik |
| 5 | Kritischer Produktionsfehler | Hotfix → Release | Unbelegte Korrektur zurück zum Weg; Störung im neuen Release führt erneut zum Hotfix. 5b: zurückziehen ohne Release |
| 6 | UX-Verbesserung nach Rückmeldung | Wirkung → Discovery → … → Wirkung | Verfehlte Wirkung öffnet die Discovery |
| 7 | Unterbrochene Session | Pause, Sicherung, Fortsetzen am selben Schritt | Neustart der App mitten in einer Phase: Phase läuft weiter, Hauptlauf nach Abgleich |
| 8 | Geänderte Anforderung während der Umsetzung | Lieferung → Lösung → Verfeinerung → Lieferung | Gemergt wird nur einmal, nach der Änderung |

Dazu: „fertig“ mergt nicht ohne grüne CI und vollständige Belege, und ein Tippfehler fragt noch einmal.

## Was die Prüfung gefunden hat

- Eine parallele Verzweigung mit zwei Eingängen blockierte die Lösung bei jedem Profil. Korrigiert; die Modellprüfung meldet so etwas nicht ([Lücke 5](luecken.md)).
- Der Hauptlauf wertete zuerst Rückgaben der Phasen aus. Nach einem Neustart hätte er festgehangen. Jetzt führt jede Phase zur Wahl zurück ([Lücke 2](luecken.md)).
- Ein Aufruf endet ohne Frist nach einer Minute. Alle Aufrufe tragen jetzt die längste Frist, knapp 25 Tage.
- Die Beschreibungen der neuen Skills waren mit Doppelpunkt für den nativen Chat unlesbar. Korrigiert; bei elf vorhandenen Skills besteht der Fehler ([Lücke 7](luecken.md)).

## Grenzen

- Die Skills sind geschrieben und gegengelesen, aber noch nicht an echter Arbeit erprobt.
- Ob ein Agent einen Skill gut befolgt, sichern Gates und unabhängige Prüfung, kein Test.
- Eine Phase, die länger als knapp 25 Tage läuft, wird vom Hauptlauf abgebrochen. Einzeln gestartet hat sie keine Frist.
