# 08: Sandbox-Projekt jederzeit löschen (Schnitt 2)

**What to build:** „Sandbox löschen …“ im Ordnerumschalter und auf der Karte löscht eine offene Sandbox sofort, nicht erst beim Beenden.

**Type:** task

**Blocked by:** 04

**Status:** needs-triage

## Abnahmekriterien

- [ ] „Sandbox löschen …“ fragt mit Name, Änderungen und laufenden Sessions; danach schließt das Fenster der Sandbox und die Startseite erscheint
  - Prüfung: standard · E2E-Journey · studio
- [ ] Dieselben Regeln wie 04: nur eigene Sessions stoppen, nie bei fremdem Prozess, nie Verknüpfungen folgen
  - Prüfung: critical · dieselben Tests wie 04 über den gemeinsamen Baustein · manual

## Comments
