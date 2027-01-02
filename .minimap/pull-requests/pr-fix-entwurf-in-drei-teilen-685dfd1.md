---
schema_version: 3
id: "pr-fix-entwurf-in-drei-teilen-685dfd1"
title: "Große Entwürfe prüfen ihre Unit-Tests in drei Teilen"
stage: "in-development"
assignees: []
collaborators: []
features: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "fix/entwurf-in-drei-teilen"
base: "main"
worktree: null
created_at: "2027-01-02T07:45:00.000Z"
updated_at: "2027-01-02T07:45:00.000Z"
github: null
---

# Große Entwürfe prüfen ihre Unit-Tests in drei Teilen

`pr-fix-entwurf-in-drei-teilen-685dfd1` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ändert ein Entwurf viel, laufen seine Unit-Tests jetzt auf drei statt zwei Rechnern.

**Nutzen:** Große Entwürfe werden nicht mehr rot, nur weil ein Teil seine 20 Minuten überschreitet.

**Outcome:** Jeder Teil bleibt deutlich unter der Grenze. Die Grenze und die Auswahl der Tests sind unverändert.

**Vorhaben:** neben der Roadmap

## Tickets

keine

## Von Hand prüfen

nichts

## Offen

- Wie lange die drei Teile wirklich brauchen, zeigt erst der nächste große Entwurf. Dieser Pull Request ist selbst klein und läuft in einem Teil.
- Ein großer Entwurf belegt einen Rechner mehr. Die Rechenzeit zusammen bleibt etwa gleich.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Anlass: Fork-Lauf 53259777889 endete in beiden Anläufen im Teil 1/2 nach 20 Minuten, ohne einen roten Test. Der Teil brauchte rund 15 Minuten für seine Hälfte und fährt danach noch die Tests, die geänderte Dateien als Daten lesen, und die Regeltests. Im Lauf 53265090086 brauchten beide Teile 16 und 17 Minuten.
- `draftTestParts` in `scripts/lib/draft-tests.mjs` gibt für `src/shared`, sehr viele Module und die volle Auswahl drei statt zwei zurück. Kleine Entwürfe bleiben bei einem Teil.

</details>

## Kommentare
