# 09: Ein Agent bedient Checks von Anfang bis Ende

**What to build:** Ein Agent legt einen Check an, bittet um Freigabe, startet ihn vor dem Push, liest das Ergebnis und wertet die Laufzeit aus, ohne das Fenster zu brauchen.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04, 08, 10, 11

**Status:** ready-for-agent

## Hinweise

- Lesen, Starten und Abbrechen baut 04, die Laufzeiten 08. Hier kommen `checks.save` und `checks.remove` dazu und der Beweis am Stück.

## Abnahmekriterien

- [ ] `checks.save` und `checks.remove` schreiben nur unter `.minimap/checks/`, prüfen vor dem Schreiben und weisen einen veralteten Stand ab.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein Agent durchläuft den ganzen Weg über MCP; der Mensch klickt nur die Freigabe. Derselbe Weg geht über die CLI.
  - Prüfung: critical · E2E-Test · manual
- [ ] Ein Agent kann nichts freigeben. Bei einem nicht freigegebenen Check bekommt er diesen Grund genannt und den Weg, darum zu bitten.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein Check im Worktree des Agenten nennt, ob ungesicherte Änderungen dabei waren; so ein Ergebnis erfüllt keine Pflicht beim Pull Request.
  - Prüfung: critical · Unit-Test · manual
- [ ] Jede Aktion der Ansichten für Checks hat eine Operation; die Ausnahmen aus V8 sind aufgezählt.
  - Prüfung: review · Gegenüberstellung · manual

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
