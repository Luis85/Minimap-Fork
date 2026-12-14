# 04: Abschnitt „Abnahme“ in den Ticket-Details

**What to build:** Die Ticket-Details zeigen für ein Ticket in einer Prüfspalte den Abschnitt „Abnahme“: jedes Kriterium mit Haken, Beleg und Stand als Wort, dazu die Änderungen des Tickets in einer Zeile mit Absprung in die Diff-Ansicht.

**Type:** task

**Blocked by:** 03, aenderungen-pruefen/04

**Status:** needs-triage

## Abnahmekriterien

- [ ] Der Abschnitt erscheint nur in Prüfspalten; außerhalb bleiben die Ticket-Details wie heute.
- [ ] Je Kriterium ein Stand als Wort: „aktuell“ (Beleg am Commit des Worktrees, keine offenen Änderungen), „veraltet“ (der Worktree hat einen anderen Commit als der Beleg oder offene Änderungen, Q12), „ohne Beleg“, „unbekannt“ (Ticket ohne Worktree, Q11, oder Commit nicht lesbar). Farbe nur zusätzlich zum Wort.
- [ ] Im Kopf des Abschnitts die Zählung („5 von 6 belegt, 1 veraltet“) und die Änderungen des Tickets („12 Dateien, +340 −88“), ein Klick öffnet sie in „Änderungen prüfen“; ohne Worktree „Kein Worktree“, ohne bekannte Basis „Basis unbekannt“, keine Zahl.
- [ ] Das jüngste Urteil einer Review-Session (`Review: abnehmen` oder `Review: zurückgeben` unter `## Comments`, Q14) steht oben als Wort, mit Datum und Begründung im Tooltip.
- [ ] Die offenen Prüfnotizen des Tickets (`aenderungen-pruefen/05`) stehen als Liste mit Datei und Zeile.
- [ ] Der Stand wird beim Öffnen und bei Meldungen des Worktree-Beobachters neu bestimmt, nie in einem eigenen Abstand; die Entscheidung liegt als reine Funktion in `src/shared/`.
- [ ] UI-Texte nur aus dem Katalog (de, en); Unit-Tests für die reine Funktion und die Komponente, ein E2E-Fall mit einem Fake-Worktree.

## Comments
