# 105: Roter Nachtlauf legt ein Ticket an

**What to build:** Scheitert ein nächtlicher Lauf auf `main` (Prüfungen, Electron E2E, Flakes), entsteht ein Ticket unter `.scratch/testing/issues/` oder ein offenes wird ergänzt, mit Fall, System, erster Meldung und Link zum Lauf.

**Type:** task

**Status:** ready-for-agent

Aus dem [Review der Testsuite](../../../docs/review/testsuite-review-2026-12-18.md), Befund 2. Am 17. Dezember waren die nächtliche E2E (macOS) und der Flake-Lauf (Linux, macOS) rot, ohne dass daraus Arbeit wurde.

## Abnahmekriterien

- [ ] Ein roter Nachtlauf erzeugt je gescheitertem Fall höchstens ein offenes Ticket; ein zweiter roter Lauf ergänzt es unter `## Comments`, statt ein neues anzulegen.
  - Prüfung: standard · zwei rote Läufe hintereinander ergeben ein Ticket mit zwei Einträgen · manual
- [ ] Das Ticket hat das Format aus `docs/agents/issue-tracker.md` (Typ `bug`, `## Was passiert`, Status `needs-triage`) und erscheint im Board.
  - Prüfung: standard · Board zeigt die Karte im Eingang · manual
- [ ] Der Weg ins Repository ist entschieden und beschrieben (etwa ein Bot-Pull-Request mit den Tickets, oder ein GitHub-Issue, das ein lokaler Befehl in ein Ticket übernimmt), samt nötiger Rechte.
  - Prüfung: review · keine Schreibrechte auf `main` ohne Review · manual
- [ ] Die Flake-Liste unterscheidet „scheitert immer“ von „wackelt“; ein Fall mit allen Durchgängen rot wird als Fehler gemeldet, nicht als Flake.
  - Prüfung: standard · Zusammenfassung des Laufs trennt beide · manual

## Comments

- 2026-12-18, Entscheidung des Nutzers: Weg über ein GitHub-Issue (nur issues: write), das ein lokaler Befehl als Ticket nach .scratch/testing/ übernimmt; kein Bot-Pull-Request.
