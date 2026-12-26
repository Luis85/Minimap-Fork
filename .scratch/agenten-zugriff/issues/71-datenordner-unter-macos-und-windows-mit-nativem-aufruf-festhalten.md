# 71: Datenordner unter macOS und Windows mit einem nativen Aufruf festhalten

**What to build:** Der Datei-Port hält unter macOS und Windows den geprüften Ordner beim Auflisten, Schreiben und Löschen fest, wie heute schon unter Linux, damit ein getauschter Ordner nicht mehr in Minimaps Datenordner führt. Der Weg ist offen; vorgeschlagen ist: erst messen, dann entscheidet der Nutzer, dann bauen.

**Type:** task

**Blocked by:** 65

**Status:** needs-triage

Plan: [Zielarchitektur](../../architecture/specs/zielarchitektur.md) · Schritt 3 · Entscheidungen 84, 278, 302

**Anforderungen:** A3, A11

Unter Linux bleibt der Ordner des Ziels offen, und der Zugriff läuft über `/proc/self/fd/<n>` (`heldDoor` in `src/main/adapters/node-files/door.ts`). Für macOS und Windows gibt es das nicht, und Node hat kein `openat`. `watchedDoor` vergleicht dort nur davor und danach. Tauscht ein anderer Prozess dazwischen einen Ordner gegen einen Verweis, kann eine Liste einen Namen aus dem Datenordner nennen, und ein Schreiben oder Löschen kann dort wirken. Dateiinhalte kommen beim Lesen nicht heraus.

Gemessen hat das bisher nur das Review (M2-83), mit `watchedDoor` unter Linux: `writeText` änderte bei 4.000 Aufrufen mindestens zehnmal etwas im Datenordner, `createExclusive` neunmal bei 3.000, `list_dir` nannte viermal in 6.000 Aufrufen einen fremden Namen. Auf macOS und Windows ist nichts davon gelaufen. Der Nutzer nimmt die Lücke vorerst an (E302); dieses Ticket hält darum nichts auf.

**Auslegung, nicht entschieden:** E302 verlangt nur ein eigenes Ticket für einen nativen Aufruf. Die Reihenfolge aus Messung, Gegenüberstellung, ADR und Entscheidung des Nutzers und der Ausgang „die Grenze bleibt“ sind ein Vorschlag des Autors; die Triage bestätigt oder ändert ihn.

## Abnahmekriterien

- [ ] Gemessen auf macOS und Windows: wie oft Auflisten, Schreiben, Anlegen, Verschieben und Löschen bei einem Tausch im Datenordner ankommen, und was die Handlungen heute kosten. Zahlen, System und Vorgehen stehen im Ticket.
  - Prüfung: review · Messung mit einem zweiten Prozess, der Ordner und Verweis tauscht, je System · manual
- [ ] Die möglichen Wege stehen mit Vor- und Nachteilen im Ticket: nativer Aufruf aus eigenem Code, aus einer Abhängigkeit, über ein Hilfsprogramm, oder die Grenze bleibt. Je Weg: ob er die Lücke auf dem System schließt, Folgen für Paket, Signatur und Bau, Pflege. Mindestens der empfohlene ist auf beiden Systemen erprobt.
  - Prüfung: review · Gegenüberstellung mit Probelauf · manual
- [ ] Braucht der Weg eine neue Abhängigkeit oder nativen Code, liegt dem Nutzer vor dem Bau ein ADR als Vorschlag vor. Ohne seine Entscheidung wird nichts davon eingebaut.
  - Prüfung: critical · ADR und Entscheidung des Nutzers, mit Datum im Ticket · manual
- [ ] Nach dem Bau trifft unter macOS und Windows kein Auflisten, Schreiben, Anlegen, Verschieben oder Löschen den Datenordner, wenn ein Ordner währenddessen getauscht wird. Entfällt, wenn der Nutzer die Grenze behält.
  - Prüfung: critical · Plattformtest je System und Handlung mit derselben Messung wie oben: null Treffer · manual
- [ ] Die Dokumente nennen den neuen Stand: `docs/architecture.md`, der Kopf von `door.ts` und „Nicht abgedeckt“ in [65](65-minimaps-datenordner-bleibt-fuer-alle-ausser-dem-besitzer-zu.md).
  - Prüfung: standard · Dokumente im Diff · manual

## Comments

- 2026-12-26: Angelegt nach E302 (`az65-openat`, Befund M2-83 aus `.scratch/architecture/reviews/m2-datenordner.md`, Branch `pr-369/reviews-m2`). `needs-triage`, weil der Weg offen ist und die Messung einen Mac und einen Windows-Rechner braucht; zählt bis dahin nicht zum Bausatz.
