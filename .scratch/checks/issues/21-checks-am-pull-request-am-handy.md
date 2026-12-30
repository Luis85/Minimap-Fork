---
stage: verify
---

# 21: Checks am Pull Request am Handy anlegen

**What to build:** Am Handy legt der Mensch am gewählten Pull Request einen Check an, ändert und löscht ihn. Er sieht, welche Checks vom Projekt kommen.

Plan: [Lokale Checks](../spec.md), E11, E12 und E14

**Type:** task

**Blocked by:** 18, 19, 20

**Status:** ready-for-agent

## Hinweise

- Zuerst Bilder zeigen, wie bei 14 und 16.
- Die YAML-Datei bearbeitet am Handy nur der Agent. Der Mensch füllt ein kurzes Formular aus: Art, Titel, Befehl oder Text, Kategorie, Labels, Pflicht.
- Braucht am Handy das Recht „Freigaben und Terminaleingaben“.

## Abnahmekriterien

- [x] Projekt-Checks und eigene Checks stehen getrennt; Projekt-Checks haben keine Knöpfe zum Ändern.
  - Prüfung: critical · E2E in der gebauten App · manual
  - Beleg: test · `tests/unit/renderer/src/phone/PullChecks.test.ts`
- [x] Anlegen, ändern und löschen geht am offenen Pull Request ohne Rechner.
  - Prüfung: critical · E2E in der gebauten App · manual
  - Beleg: test · `tests/unit/renderer/src/phone/PullChecks.test.ts`, `tests/unit/main/ipc/plugins/checks/pull-changes.real-git.test.ts`
- [x] Nach Kategorie und Label lässt sich filtern.
  - Prüfung: standard · Unit-Test · manual
  - Beleg: test · `tests/unit/renderer/src/phone/PullChecks.test.ts`

## Comments

- 2026-12-30 · Aus dem Wunsch des Nutzers geschnitten (Wortlaut in der Spec, E11 bis E15). V9 bis V12 am selben Tag angenommen.
- 2026-12-30 · Clickdummy (`../prototype/am-pull-request/index.html`) vom Nutzer angenommen, ebenso: „Speichern“ legt einen Commit im Branch an und pusht ihn.
- 2026-12-30 · Die Texte am Handy sagen „Arbeit“, „Übernehmen“ und „Prüfungen auf dem Server“ statt Pull Request, Merge und CI wie im Clickdummy: So spricht das Backlog dort überall (remote-control/323).
- 2026-12-30 · Gebaut. Jede Änderung ist ein eigener Commit nur mit dieser Datei; gepusht wird nur, wenn der Branch sonst nichts voraus hat ([ADR 0070](../../../docs/adr/0070-checks-eines-pull-requests-neben-seiner-akte.md)). Offen: Freigeben, starten und beurteilen am Pull Request geht am Handy noch nicht ([23](23-pr-checks-am-handy-bedienen.md)). Der Durchgang in der gebauten App steht noch aus: In der E2E-Welt sind Git und Plattform aufgezeichnet, ein echter Commit geht dort nicht.
