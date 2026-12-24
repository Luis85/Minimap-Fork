# 19: Backlog nach Geschehen, mit Fortschritt und Abgleich

**What to build:** Die Liste der Pull Requests auf dem Handy heißt Backlog, ist nach Geschehen gruppiert, zeigt gebaute von allen Tickets und gleicht sich mit GitHub ab, solange sie offen ist.

**Type:** task

**Blocked by:** None

**Status:** needs-triage

Plan: [Von der Idee zum Backlog](../specs/idee-bis-pr.md) · Entscheidungen 7, 8

**Anforderungen:** A4

## Abnahmekriterien

- [ ] Die Gruppen Braucht dich, Autopilot arbeitet, Wartet auf Autopilot, Zur Prüfung und In Arbeit stehen in dieser Reihenfolge; leere fehlen, die alten Filter entfallen.
  - Prüfung: standard · Unit-Test der Zuordnung · studio
- [ ] Je Pull Request stehen „n von m Tickets gebaut“, Stufe und CI da; der Balken trägt den Text als Namen.
  - Prüfung: standard · Komponententest · studio
- [ ] Eine Änderung auf GitHub erscheint bei offener Liste ohne Zutun innerhalb einer Minute; bei geschlossener Liste fragt der Rechner nicht ab.
  - Prüfung: standard · Unit-Test mit falscher Uhr · manual
- [ ] Ist GitHub nicht erreichbar oder das Limit erreicht, steht der Grund mit dem Alter des letzten Stands da.
  - Prüfung: standard · Unit-Test je Grund · studio

## Comments

- Entwurf: [Clickdummy](../prototype/ausbau/README.md)
