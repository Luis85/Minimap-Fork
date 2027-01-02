---
schema_version: 3
id: "pr-ticket-testarchitektur-132-c0f04f6"
title: "Die Unit-Tests der CI laufen in sechs statt fünf Teilen"
stage: "in-development"
assignees: []
collaborators: []
features: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "ticket/testarchitektur-132"
base: "main"
worktree: null
created_at: "2027-01-02T10:02:00.000Z"
updated_at: "2027-01-02T10:02:00.000Z"
github: null
---

# Die Unit-Tests der CI laufen in sechs statt fünf Teilen

`pr-ticket-testarchitektur-132-c0f04f6` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Die volle Prüfung eines Pull Requests verteilt die Unit-Tests auf sechs statt fünf Rechner.

**Nutzen:** Ein bereiter Pull Request wird nicht mehr rot, nur weil ein Teil seine 15 Minuten überschreitet, obwohl alle Tests grün sind.

**Outcome:** Jeder Teil hat wieder Abstand zur Grenze. Die Grenze und die Auswahl der Tests sind unverändert.

**Vorhaben:** neben der Roadmap

## Tickets

- [testarchitektur/132](../../.scratch/testarchitektur/issues/132-unit-tests-in-sechs-teilen.md): Die Unit-Tests der CI laufen in sechs statt fünf Teilen

## Von Hand prüfen

nichts

## Offen

- Die Zeiten der sechs Teile kommen aus einem vollen Lauf im Fork auf diesem Kopf.
- Ein voller Lauf belegt einen Rechner mehr.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Anlass: Im Lauf 53277991418 (#488) waren in Teil 4/5 alle Dateien nach 834 Sekunden fertig, dann brach die Grenze das Aufräumen ab. In acht Läufen brauchte dieser Teil 8,9 bis 14 Minuten.
- Geändert ist die Zahl in `matrix` von `unit` in `checks.yml`, dazu Kommentare, `docs/electron-testing.md` und der Test über den Workflow. Dieser prüft jetzt auch, dass ein Teil ohne Bericht rot ist, der Sammeljob also nie mit weniger Berichten startet.

</details>

## Kommentare
