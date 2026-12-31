---
stage: verify
---

# 25: Leere Gruppen im Projekt, die jeder Pull Request füllt

**What to build:** In den Einstellungen lässt sich eine leere Gruppe anlegen, etwa „Akzeptanzkriterien“. Sie steht an jedem Pull Request. Dort ergänzen und ändern Mensch und Agent ihre Checks, solange er offen ist.

Plan: [Lokale Checks](../spec.md), E17, V16 bis V19

**Type:** task

**Blocked by:** 23

**Status:** ready-for-agent

## Hinweise

- Clickdummy: [Offene Gruppe](../prototype/offene-gruppe/index.html). Vom Nutzer abgenommen am 2026-12-30.
- Heute weist `src/shared/checks/definitions.ts` eine leere Gruppe ab (`checks: []`, Grund `value`), und ein eigener Check kann keiner Gruppe des Projekts beitreten.
- Die Freigabe einer Gruppe umfasst sonst den Inhalt ihrer Checks. Eine offene Gruppe ist deshalb kein eigener Lauf, ihr Ergebnis folgt aus dem ihrer Checks.
- Am Handy lassen sich Checks des Projekts heute nicht anlegen, nur einschalten. Der Weg dafür fehlt also noch. An Pull Requests gilt die Gruppe, sobald ihre Datei im Ziel-Branch liegt.

## Abnahmekriterien

- [x] In den Einstellungen am Handy lässt sich eine leere Gruppe mit Titel und Pflicht anlegen und ändern. Agenten können es über `checks.save`.
  - Prüfung: critical · Unit-Test und E2E · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/open-groups.test.ts`, `tests/unit/renderer/src/phone/Checks.test.ts`; der Durchgang als E2E steht aus
- [x] Die Gruppe steht an jedem Pull Request. Dort lassen sich in ihr Checks hinzufügen, ändern und löschen, ohne die Gruppe des Projekts zu ändern und ohne Wirkung auf andere Pull Requests.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/main/ipc/plugins/checks/pull-changes.real-git.test.ts`, `tests/unit/main/ipc/plugins/checks/standing.real-git.test.ts`, `tests/unit/renderer/src/phone/PullChecks.test.ts`
- [x] Die Gruppe ist bestanden, wenn alle ihre Checks es auf dem aktuellen Commit sind. Leer heißt sie „Noch leer“ und sperrt als Pflicht den Merge.
  - Prüfung: critical · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/pr-checks.test.ts`
- [x] Ein Agent kann aus einer Pflicht-Gruppe keinen Check löschen, herausnehmen oder selbst als bestanden melden.
  - Prüfung: critical · Unit-Test über jeden Weg · manual
  - Beleg: test · `tests/unit/main/app/serve-core.checks.test.ts`
- [x] Nennt ein Check eine Gruppe, die es nicht gibt oder die nicht offen ist, sagt Minimap das.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/shared/checks/definitions.test.ts`, `tests/unit/main/app/serve-core.checks.test.ts`

## Comments

- 2026-12-30 · Vom Nutzer angenommen, mit dem Clickdummy.
- 2026-12-30 · Gebaut. Eine Gruppe, die noch in keinem Commit steht, gilt auf diesem Rechner sofort; danach entscheidet der Ziel-Branch. Minimap committet ihre Datei nicht selbst. Kennt der Branch eines Pull Requests die Gruppe noch nicht, kann das Handy ihr trotzdem Checks geben; ein Agent bekommt dann den Grund `group` und muss den Ziel-Branch erst hereinholen. Grenzen: Löschen lässt sich eine Gruppe am Handy nicht, nur ändern. „Vom Agenten ergänzt“ aus dem Clickdummy fehlt, weil die Datei ihren Autor nicht nennt. Im Fenster am Rechner stehen die Checks einer Gruppe neben ihr statt in ihr. Der Durchgang in der gebauten App steht noch aus.
