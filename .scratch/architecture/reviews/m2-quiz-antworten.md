# QUIZ-1: Quiz verliert Antworten zu Kennungen wie `constructor`

Geprüft: `git diff e8b05e8e5 1a1247702` auf `1a1247702120eeec4372011cfc3ed9257825aed4` (`pr-369/befunde-quiz-antworten`), 25. Dezember 2026, allein gelesen. **Urteil: mergebar.**

- Neue Quizze mit `constructor`, `prototype` oder einem anderen Glied von Objekten als Aufgabe, Vorgabe oder Lücke werden mit Pfad und Regel abgewiesen. Gespeicherte bleiben lesbar und lösbar; die Antwort bleibt auf dem ganzen Weg erhalten (`keptRecord`).
- Eine Wiederholung desselben Aufrufs zu einem gespeicherten Quiz bekommt weiter den gespeicherten Stand; neuer Schlüssel oder andere Nutzdaten werden abgewiesen.
- Gegenprobe: Die neuen Tests gegen den alten Code: 28 von 50 rot.
- Keine Testzeile entfernt, keine Ausnahme verlängert. Kriterien des Tickets 82 durch Tests belegt; die gespeicherten Quizze sind nachgebaut, nicht von `main` geschrieben.
- **Läufe hier:** 1299 Regeltests, alle Typprüfungen, `quality:static`, `quality:change` und 3439 Tests zu Interaktionen grün. E2E und echte App nicht gefahren.

## M2-48 (P1, owner improvement, schon in `main`): Dieselbe Lücke außerhalb des Quiz

- **Regel:** Was der Nutzer antwortet, geht nie still verloren.
- **Beleg:** An den Schemata nachgestellt: Ein Grilling mit der Schritt-ID `prototype` wird angenommen, der Zweig mit der Antwort fehlt danach (`branchesSchema`). `constructor` weist das Grilling ab. Dasselbe Muster bei Compose (`composeValuesSchema`) und bei Formularwerten einer eigenen Seite (`readGuestState`), dort auch für `constructor`. Am Code gelesen, nicht nachgestellt: Anmerkungen im Bericht (`checkpoint.ts`) und `data` eines `request`.
- **Stufe:** wie QUIZ-1. `prototype` ist als Name eines Schritts naheliegend. Hält nach E279 keinen Schnitt, braucht ein Ticket.
- **Vorschlag:** überall `isPlainKey` für neue Kennungen und `keptRecord` für gespeicherte.
