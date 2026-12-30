---
stage: needs-triage
---

# 25: Leere Gruppen im Projekt, die jeder Pull Request füllt

**What to build:** In den Einstellungen lässt sich eine leere Gruppe anlegen, etwa „Akzeptanzkriterien“. Sie steht an jedem Pull Request. Dort ergänzen und ändern Mensch und Agent ihre Checks, solange er offen ist.

Plan: [Lokale Checks](../spec.md), E17, V16 bis V19

**Type:** task

**Blocked by:** 23

**Status:** needs-triage

## Hinweise

- Clickdummy: [Offene Gruppe](../prototype/offene-gruppe/index.html). Gebaut wird erst, wenn der Nutzer ihn abgenommen hat.
- Heute weist `src/shared/checks/definitions.ts` eine leere Gruppe ab (`checks: []`, Grund `value`), und ein eigener Check kann keiner Gruppe des Projekts beitreten.
- Die Freigabe einer Gruppe umfasst sonst den Inhalt ihrer Checks. Eine offene Gruppe ist deshalb kein eigener Lauf, ihr Ergebnis folgt aus dem ihrer Checks.
- Am Handy lassen sich Checks des Projekts heute nicht anlegen, nur einschalten. Der Weg dafür fehlt also noch. An Pull Requests gilt die Gruppe, sobald ihre Datei im Ziel-Branch liegt.

## Abnahmekriterien

- [ ] In den Einstellungen am Handy lässt sich eine leere Gruppe mit Titel und Pflicht anlegen und ändern. Agenten können es über `checks.save`.
  - Prüfung: critical · Unit-Test und E2E · manual
- [ ] Die Gruppe steht an jedem Pull Request. Dort lassen sich in ihr Checks hinzufügen, ändern und löschen, ohne die Gruppe des Projekts zu ändern und ohne Wirkung auf andere Pull Requests.
  - Prüfung: critical · Unit-Test · manual
- [ ] Die Gruppe ist bestanden, wenn alle ihre Checks es auf dem aktuellen Commit sind. Leer heißt sie „Noch leer“ und sperrt als Pflicht den Merge.
  - Prüfung: critical · Unit-Test · manual
- [ ] Ein Agent kann aus einer Pflicht-Gruppe keinen Check löschen, herausnehmen oder selbst als bestanden melden.
  - Prüfung: critical · Unit-Test über jeden Weg · manual
- [ ] Nennt ein Check eine Gruppe, die es nicht gibt oder die nicht offen ist, sagt Minimap das.
  - Prüfung: standard · Unit-Test · manual

## Comments
