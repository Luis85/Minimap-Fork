# 07: CI, Policies und Status eines Azure-PRs

**What to build:** Checks eines Azure-PRs stehen an derselben Stelle und in derselben Form wie die von GitHub und zählen für die Freigabe.

**Type:** task

**Blocked by:** 06

**Status:** ready-for-agent

Plan: [Azure DevOps lesen](../specs/azure-devops-lesen.md) · Entscheidungen 9, 26 · [ADR 0052](../../../docs/adr/0052-pull-requests-ueber-eine-plattform.md)

**Anforderungen:** A6, A10, A12

## Abnahmekriterien

- [ ] Policies, Läufe und externe Status stehen mit Name und Zustand als Wort da; Pflicht ist benannt. GitHub-Checks nutzen dieselbe Darstellung.
  - Prüfung: standard · Fixture je Zustand, beide Plattformen · manual
- [ ] Bestanden gilt nur mit mindestens einem Check und wenn alle bestanden sind; eine fehlende oder unlesbare Antwort ist „unbekannt“.
  - Prüfung: critical · Unvollständige Antwort ist nie „bestanden“ · manual
- [ ] Ohne Checks steht das da, und Freigabe und Merge bleiben gesperrt wie bei GitHub.
  - Prüfung: critical · Test beider Plattformen · manual
- [ ] Das Git-Kontrollzentrum zählt einen Azure-PR ohne geladenen CI-Stand als unbekannt, nicht als grün oder rot.
  - Prüfung: standard · Test der Zähler · manual
- [ ] Je Pipeline zählt nur der neueste Lauf zum aktuellen Merge-Commit; gibt es nur ältere, steht „veraltet“ da und gilt nicht als bestanden.
  - Prüfung: critical · Fixture mit zweitem Push, Wiederholung und nur altem Lauf · manual
- [ ] Jeder Zustand von Policy, Lauf und Status folgt der Tabelle im Plan; Policy und Lauf desselben Builds erscheinen einmal.
  - Prüfung: critical · Fixture je Zeile · manual

## Comments

2026-12-24 · Neu gefasst nach den Entscheidungen 26 bis 30.

2026-12-24 · Vom Nutzer zum Bau freigegeben, in der Reihenfolge 09, 12, 06, 07.
