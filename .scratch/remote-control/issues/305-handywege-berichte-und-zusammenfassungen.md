# 305: Berichte, Entwürfe und Zusammenfassungen gehen durch das Gerätetor

**What to build:** Diese Wege der Handyseite bekommen Operationen am Gerätetor und verschwinden aus der Übergangsliste: `pages.list`, `pages.read`, `pages.file`, `pages.ticket`, `pages.allow`, `abouts.read`, `abouts.readAtOnce` und `abouts.linked`.

**Type:** task

**Status:** needs-triage

Plan: [Remote Control per CLI, Übergang](../specs/cli-server.md) · Verwandt: agenten-zugriff/49, 53 und 61, E167

## Warum

Seit dem Merge von #369 ist das Gerätetor die Sicherheitsgrenze für Geräte. Diese Wege prüfen Kopplung und Recht in `src/main/device-sessions/ways.ts`, aber nicht am Tor. Das ist eine vereinbarte Übergangslösung.

## Abnahmekriterien

- [ ] Jeder genannte Weg führt über eine Operation am Gerätetor, mit demselben Recht wie heute.
  - Prüfung: critical · Test je Operation: ohne ihr Recht, ohne Kopplung und nach einem Entzug bei offener Verbindung
- [ ] Die Einträge stehen nicht mehr in `besideWays` und `besideDecisions`, und der Regeltest kennt ihre Operation.
  - Prüfung: critical · `tests/unit/main/remote-control/ways.test.ts`
- [ ] Am Handy ändert sich nichts, und am Server bleiben die Wege gesperrt, solange `served-ways.ts` sie nicht nennt.
  - Prüfung: standard · vorhandene Tests der Handyseite und des Servers
