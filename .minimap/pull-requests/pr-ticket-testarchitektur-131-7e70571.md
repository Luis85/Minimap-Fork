---
schema_version: 3
id: "pr-ticket-testarchitektur-131-7e70571"
title: "Entwürfe verteilen ihre Unit-Tests nach ihrem wirklichen Umfang"
stage: "in-development"
assignees: []
collaborators: []
features: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "ticket/testarchitektur-131"
base: "main"
worktree: null
created_at: "2027-01-02T12:30:00.000Z"
updated_at: "2027-01-02T12:30:00.000Z"
github: null
---

# Entwürfe verteilen ihre Unit-Tests nach ihrem wirklichen Umfang

`pr-ticket-testarchitektur-131-7e70571` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Die CI zählt vorher, wie viele Unit-Tests ein Entwurf trifft, und verteilt sie danach auf einen bis vier Rechner.

**Nutzen:** Ein Entwurf wird nicht mehr rot, nur weil ein Rechner 20 Minuten überschreitet, obwohl kein Test scheitert. Kleine Entwürfe belegen weiter nur einen.

**Outcome:** Kein Teil eines Entwurfs braucht länger als 14 Minuten. Die Grenze und die Auswahl der Tests sind unverändert.

**Vorhaben:** neben der Roadmap

## Tickets

- [testarchitektur/131](../../.scratch/testarchitektur/issues/131-mittlere-entwuerfe-nahe-an-der-zeitgrenze.md): Auch mittlere Entwürfe kommen bei den Unit-Tests an die 20 Minuten

## Von Hand prüfen

nichts

## Offen

- Die Dauer der Teile zeigt sich erst an Entwürfen nach dem Merge, etwa Fork #60 und #66. Dieses Kriterium bleibt darum offen.
- Ein Entwurf, der fast alles trifft, belegt vier statt drei Rechner.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Anlass: Fork #60 (Lauf 53277120971) und Fork #66 (Lauf 53290423713) endeten nach 20 Minuten ohne einen roten Test. Bei #66 fuhr der erste Teil nach seinem Anteil allein noch alle Tests, die Dateien als Daten lesen.
- `scripts/lib/test-reach.mjs` (neu) folgt den Importen im Quelltext ohne `node_modules`, in etwa einer Sekunde. Für Fork #60 findet es 1.085 Testdateien, Vitest wählte 1.087. Es bestimmt nur die Verteilung; was läuft, entscheidet weiter `vitest --changed`.
- `draftTestParts` gibt je 900 erreichte Tests einen Teil, höchstens vier. Die Leser verteilen sich auf alle Teile, die Regeltests laufen im letzten.

</details>

## Kommentare
