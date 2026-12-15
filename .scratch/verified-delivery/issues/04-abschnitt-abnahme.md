# 04: Eigene Prüfseite für die Abnahme

**What to build:** Die Prüfseite zeigt im Hauptbereich für ein Ticket in der Prüfspalte die Abnahme mit Belegen, Änderungen und Prüfnotizen. Der Auftrag steht über den Kriterien. Der Belegstatus steht links, der Beleg unter dem Kriterium.

**Type:** task

**Blocked by:** 03, aenderungen-pruefen/04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Ein Eintrag unter „Zu prüfen“ öffnet direkt die Prüfseite im Hauptbereich (Q23). Abnehmen und Zurückgeben sind aus der Prüfung der Kriterien, Änderungen und Notizen erreichbar, solange das Ticket in der Prüfspalte steht. Die regulären Ticket-Details bleiben unverändert.
- [ ] Je Beleg ein Stand als Wort, bei fehlendem Beleg ein entsprechender Hinweis: „aktuell“ (Beleg am Commit des Worktrees, keine offenen Änderungen), „veraltet“ (anderer Commit oder offene Änderungen ohne gesichert unveränderte Grundlagen, Q12 und Q46), „ohne Beleg“, „unbekannt“ (Ticket ohne Worktree, Q11, oder Commit nicht lesbar). Farbe nur zusätzlich zum Wort.
- [ ] Auf der Prüfseite die Zählung („4 nachgewiesen, 1 gemeldet, 1 Klärungsbedarf“) und die Änderungen des Tickets („12 Dateien, +340 −88“), ein Klick öffnet sie in „Änderungen prüfen“; ohne Worktree „Kein Worktree“, ohne bekannte Basis „Basis unbekannt“, keine Zahl.
- [ ] Das jüngste Urteil einer Review-Session (`Review: abnehmen` oder `Review: zurückgeben` unter `## Comments`, Q14) steht oben als Wort, mit Datum und Begründung im Tooltip.
- [ ] Die Liste der Prüfnotizen zeigt ihren Bearbeitungsstand und den Bezug zum Ticket oder zur Diff-Zeile (Q29, Q45).
- [ ] Der Stand wird beim Öffnen und bei Meldungen des Worktree-Beobachters neu bestimmt, nie in einem eigenen Abstand; die Entscheidung liegt als reine Funktion in `src/shared/`.
- [ ] UI-Texte nur aus dem Katalog (de, en); Unit-Tests für die reine Funktion und die Komponente, ein E2E-Fall mit einem Fake-Worktree.
- [ ] Veraltete, fehlende und unbekannte Belege sind in der Zusammenfassung getrennt gezählt. Tickets ohne Kriterien zeigen „Keine Abnahmekriterien“.
- [ ] Der Auftrag bleibt über den Kriterien aufgeklappt. Der Stand ist links am Kriterium ausgerichtet, jeder Beleg direkt darunter. Nicht abgehakte Kriterien zeigen zusätzlich „Offen“. Text und Belege bleiben auch bei schmalen Fenstern vollständig lesbar (Q26).
- [ ] Der Reiter „Runbook“ führt zur Übersicht der Auslieferung aus [07](07-runbook.md).
- [ ] Im Reiter „Änderungen“ liegen Beschriftung sowie Anzahl der Dateien und Zeilen auf einer Grundlinie. Der Reiterwechsel verschiebt die Leiste nicht (Q28).
- [ ] Der bei Umsetzungsbeginn festgehaltene Auftrag umfasst Kriterien, Designentscheidungen und verknüpfte Prototypen. Die Prüfseite zeigt auch entfernte Anforderungen und macht Änderungen gegenüber diesem Stand erkennbar (Q33).
- [ ] Die Prüfseite zeigt die Herkunft der Belege nach Q35. Abweichungen, ungeprüfte Kriterien und offene Rückfragen sind zuerst sichtbar. Erfolgreich nachgewiesene Kriterien bleiben aufklappbar (Q36).
- [ ] Für UI-Tickets lassen sich freigegebener Entwurf und Umsetzung im gleichen Zustand und bei gleicher Fenstergröße vergleichen. Der Studio-Prüftab bleibt für die interaktive Prüfung erreichbar (Q37).
- [ ] Die Prüfseite unterscheidet „Nachgewiesen“, „Gemeldet“ und „Klärungsbedarf“ (Q38). Ein aktueller Agentenbericht allein bleibt „Gemeldet“. Eine fehlgeschlagene oder widersprüchliche Prüfung bleibt sichtbar, auch wenn ein anderer Beleg Erfolg meldet.
- [ ] Nur „Nachgewiesen“ ist anfangs zusammengefasst. Die Zählung trennt die drei Zustände und stimmt mit den aufklappbaren Kriterien überein (Q36, Q38).
- [ ] Nach einer Rückgabe führt der Einstieg direkt zur [Wiederprüfung](12-wiederpruefung.md). Der ursprüngliche Auftrag bleibt zugänglich (Q43, Q44).
- [ ] Die Übersicht entsteht aus demselben Prüfstand wie die Kriterienliste. Von Befunden, zusätzlichen Änderungen und Rückfragen gelangt man zum passenden Detail (Q49).
- [ ] Auf der Abnahmeseite ist genau eine zum Zustand passende Handlung hervorgehoben (Q53). Bei einer offenen Abweichung, ausstehenden Antwort oder ungeklärten Korrektur bleibt „Abnehmen“ nachrangig.
- [ ] Gemeinsame Ursachen sind gebündelt. Die einzelnen Befunde bleiben vollständig erreichbar. Der Balken ist eine Anzeige, die Tastatur erreicht die nächste Handlung ohne einen Tabstopp pro Kriterium (Q54).
- [ ] „Geführt prüfen“ zeigt jeweils einen offenen Befund mit Erwartung, Beobachtung und passender Prüfung. Wechsel zur Detailansicht und zurück erhält den Punkt. Eine Sichtung kann einen fehlenden Nachweis nicht ersetzen (Q55).
- [ ] Die abschließende Übersicht zeigt zurückgestellte und beanstandete Punkte. Erst die explizite Entscheidung über das Ticket schließt es oder gibt es zurück.
- [ ] Pfeile, J und K bleiben innerhalb der Prüfpunkte. Zur Entscheidung führt eine beschriftete Aktion. Auf der Entscheidung bleibt die Pfeilleiste am selben Ort und führt zum letzten besuchten Punkt. Das gilt auch bei nur einem Punkt (Q58).
- [ ] Jeder Schritt und die Entscheidung zeigen dieselben Datei- und Zeilenzahlen wie „Änderungen“. Ein Klick öffnet den Diff direkt unter dem Prüfpunkt oder der Entscheidung. Schließen bewahrt Position, Notizen und Serie. Ohne belastbare Zahlen steht der Grund im Kopf (Q59).
- [ ] Manuelle Bestätigungen zählen in Prüfung und Entscheidung für denselben Stand. Navigation bestätigt nichts (Q60).
- [ ] Belege und Anhänge lassen sich je Prüfpunkt hinzufügen und entfernen. Ein Bugreport erzeugt ein eigenes verknüpftes Ticket im Backlog (Q61, Q62).
- [ ] Der Standvergleich benennt betroffene Kriterien und zeigt laufende und abgeschlossene Wiederholungen getrennt vom Gesamtfortschritt (Q63).
- [ ] Der Abschluss benennt Status, Stand und offene Punkte. Die Dateiprüfung erklärt ihren eigenen Zähler und zeigt die zuletzt geöffnete Datei auch nach Filterwechsel (Q64, Q65).
- [ ] „Erfüllt“ bestätigt und führt weiter. Manuelle Bestätigung bleibt von reiner Navigation getrennt. Zurücknehmen einer Beanstandung bewahrt Notizen und Bugverweise (Q66).
- [ ] Im Reiter „Abnahme“ folgt die Entscheidungszeile auf die offenen Punkte. Danach kommen die aufklappbaren Abschnitte. Das Akzeptieren einer Datei ist von dieser Entscheidung unabhängig (Q68, Q69).

## Comments
