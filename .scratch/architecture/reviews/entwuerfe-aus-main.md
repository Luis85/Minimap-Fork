# Verlorene Eingaben beim Sichern, schon in `main`

Gefunden bei der Prüfung von oberflaechen-architektur/23, 26. Dezember 2026. **Selbst nachgestellt** mit echten Stores und nachgebauter Platte auf `main` (`bd8fa8bdc`), auf `5257141101` und auf `d338617e6`: überall gleich. Nicht in der echten App. Nach E279 hält das keinen Schnitt auf; es braucht je ein eigenes Ticket und wird offen genannt. Beide Zeitfenster sind eng, der Verlust ist trotzdem echt, darum P0 nach der Stufe „Datenverlust“.

## ENTWURF-1. P0, owner improvement · „Speichern“ schreibt den älteren Text über den neueren

*Regel: Ungespeichertes und Gesichertes geht nicht verloren (A16).* **Stelle:** `askLeave` (in `main` `confirmLeave`) in `src/renderer/src/stores/editing.ts` hält den Wächter von vor der Frage fest; holt ein neues Feld den Entwurf zurück, lebt der alte mit altem Text weiter.

**Beleg:** `c.md` „ALT“ tippen, `a.md` öffnen, den Tab von `c.md` schließen. Das Sichern scheitert, oder „Automatisch speichern“ ist aus. Vor der Antwort zu `c.md` zurück, „NEU“ tippen und sichern. Dann „Speichern“: Es folgt „„c.md“ wurde außerhalb geändert“, obwohl es der eigene Text ist; nach „Überschreiben“ steht „ALT“ auf der Platte, der Tab ist zu. „Abbrechen“ und „Verwerfen“ behalten „NEU“. Die Frage ist modal, in der App muss der Wechsel also vor ihr kommen.

**Vorschlag:** Ein abgelöster Wächter schreibt nicht mehr: beim Übernehmen als abgelöst markieren, und „Speichern“ nimmt den, der jetzt für den Pfad eingetragen ist. Dieselbe Stelle ändert RAHMEN23-1; darum nach dem Merge von Ticket 23 bauen oder mit der Rahmen-Sitzung absprechen.

## ENTWURF-2. P0, owner improvement · Zurückgenommene Änderung kommt still wieder

*Regel: wie oben.* **Stelle:** `dirty` in `src/renderer/src/composables/use-edit-model.ts` vergleicht während des Sicherns nur mit dem alten Grundstand.

**Beleg:** „Automatisch speichern“ an, „EINS“ tippen; während es sichert, den Text auf den alten Stand „x“ zurücknehmen und den Tab wechseln, später schließen. Keine Frage, auf der Platte steht „EINS“.

**Vorschlag:** Während des Sicherns zählt der Text auch dann als ungespeichert, wenn er dem alten Grundstand gleicht (`|| saving.value`). Im Unit-Test ausprobiert. Dazu je ein Test.

## Tickets

ENTWURF-1 ist dateien/98, ENTWURF-2 ist dateien/99 (Branch `pr-369/fehler-aus-main-4`, `8ec00f7f51f111302f73361edfc8873e47f7c131`). Beide geben die Befunde richtig wieder und sind weiter gefasst: 98 nennt auch den Verlust, wenn die Datei beim Schließen vorn bleibt, und den Wechsel des Workspace; 99 auch das Sichern mit Cmd+S. Diese Erweiterungen hat der Schreiber der Tickets nachgestellt, nicht das Review.
