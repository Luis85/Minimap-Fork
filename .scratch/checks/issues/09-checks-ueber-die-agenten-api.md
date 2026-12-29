---
stage: verify
---

# 09: Ein Agent bedient Checks von Anfang bis Ende

**What to build:** Ein Agent legt einen Check an, bittet um Freigabe, startet ihn vor dem Push, liest das Ergebnis und wertet die Laufzeit aus, ohne das Fenster zu brauchen.

Plan: [Lokale Checks](../spec.md)

**Type:** task

**Blocked by:** 04, 08, 10, 11

**Status:** ready-for-agent

## Hinweise

- Lesen, Starten und Abbrechen baut 04, die Laufzeiten 08. Hier kommen `checks.save` und `checks.remove` dazu und der Beweis am Stück.

## Abnahmekriterien

- [x] `checks.save` und `checks.remove` schreiben nur unter `.minimap/checks/`, prüfen vor dem Schreiben und weisen einen veralteten Stand ab.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/checks/writing.test.ts (schreibt nur Gültiges, nur über den gelesenen Stand, folgt keinem Verweis)
- [x] Ein Agent durchläuft den ganzen Weg über MCP; der Mensch klickt nur die Freigabe. Derselbe Weg geht über die CLI.
  - Prüfung: critical · E2E-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts „ein Agent legt über %s einen Check an, bittet um Freigabe, startet ihn und liest Ergebnis und Laufzeit“, je einmal über MCP und CLI. Die Freigabe erteilt dort der Test an Stelle des Menschen; den Klick prüfen GrantRequests.test.ts und Grants.test.ts
- [x] Ein Agent kann nichts freigeben. Bei einem nicht freigegebenen Check bekommt er diesen Grund genannt und den Weg, darum zu bitten.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/main/app/serve-core.checks.test.ts (`workflows.grant` scheitert, `denied` bleibt bis zur Freigabe); die Beschreibungen von `checks.run` und `workflows.start` nennen `workflows.request-grant`
- [x] Ein Check im Worktree des Agenten nennt, ob ungesicherte Änderungen dabei waren; so ein Ergebnis erfüllt keine Pflicht beim Pull Request.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · tests/unit/shared/checks/standing.test.ts „bestanden ist nur ein Lauf für genau diesen Commit in genau dieser Fassung“, tests/unit/shared/checks/measurements.test.ts
- [x] Jede Aktion der Ansichten für Checks hat eine Operation; die Ausnahmen aus V8 sind aufgezählt.
  - Prüfung: review · Gegenüberstellung · manual
  - Beleg: review · Gegenüberstellung in [spec.md](../spec.md#ansicht-und-operation)

## Comments

- 2026-12-29 · Aus der Vorgabe des Nutzers geschnitten, dass Agenten Workflows und Checks vollständig bedienen und beide in die Zielarchitektur passen.
- 2026-12-29 · Gebaut. Dazu kam `checks.source`: Es liest Text und Stand, auch von einer ungültigen Definition, damit ein Agent sie reparieren kann.
- 2026-12-29 · Beim Durchspielen in der App gefunden: Ein Agent blockierte seinen eigenen Check, weil seine Session den Ordner belegt. Der Nutzer entschied, dass bewusst gestartete Skripte und Befehle neben offenen Sessions laufen, für alle Workflows (Nachtrag zu ADR 0024).
