# 48: Kanal: Reste aus der Prüfung von Inkrement T

**What to build:** Die kleineren Befunde der unabhängigen Prüfung sind behoben, jeder mit einem Test.

**Type:** task

**Blocked by:** 25, 44

**Status:** ready-for-agent

Plan: [Vom Konto bis zur laufenden Factory](../specs/work-backlog-factory-reise.md)

Herkunft: Prüfung von `071684a975` durch den Delivery Manager, 01.01.2027, alles P3. Nach dem ersten Durchlauf.

## Abnahmekriterien

- [ ] Wechselt das Format zwischen Lesen und Schreiben, schreibt der Befehl nichts.
  - Prüfung: critical · Test · manual
- [ ] `warten` meldet ein unbekanntes Format, statt „Nichts Neues“ zu sagen. `rollen` und `zeigen` lehnen es ab.
  - Prüfung: standard · Test · manual
- [ ] Der Filter für private Pfade erkennt `/home/user-kim`, `/home/ömer` und `/var/home/kim` und lässt `/home/node` und Wege wie `/home/settings` einer App durch.
  - Prüfung: standard · Test · manual
- [ ] Die Pflichtzeilen einer Frage brauchen echten Inhalt („Arbeit: -“ genügt nicht), und ein Tabulator nach dem Doppelpunkt ist erlaubt.
  - Prüfung: standard · Test · manual

## Comments
