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

- 2027-01-01 · Der Nutzer will den ganzen Lebenszyklus lokal abbilden, GitHub ist nur ein Zusatz (gemeldet vom Orchestrator). In `factories.md` heißt Lieferung deshalb künftig: die lokale Akte auf dem Arbeitsbranch, mit ihrer Kennung statt einer GitHub-Nummer. Statt „CI grün“ steht dort ein Prüfergebnis zu genau diesem Commit. Wie es ohne GitHub abgelegt wird, hängt an der Sicht des Architekten.
- Stille: Nach der Nachfrage wartet die Main-Factory weitere vier Stunden, dann entscheidet der Nutzer. Gleich gefasst wie in [#43](https://github.com/Luis85/Minimap-Fork/pull/43).
