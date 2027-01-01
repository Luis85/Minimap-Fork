---
schema_version: 3
id: "pr-feature-dateien-96-a155402"
title: "Dateisuche und Markdown-Index je Umgebung nutzen (dateien/96)"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T20:11:57.169Z"
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-96"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-96"
created_at: "2027-01-01T20:11:57.169Z"
updated_at: "2027-01-01T20:11:57.169Z"
github: null
---

# Dateisuche und Markdown-Index je Umgebung nutzen (dateien/96)

`pr-feature-dateien-96-a155402` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Dateiliste, Textsuche und Markdown-Index stehen über den Auflöser der Umgebung auch ohne Fenster bereit.

**Nutzen:** Zwei Fenster teilen den Index und können unabhängig voneinander suchen. Schließt die Umgebung, enden die Suchen.

**Outcome:** Annahme – Aufrufer ohne Fenster können dieselben Dienste nutzen. Nur der Besitzer sieht geschützte Dateien.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/95](../../.scratch/dateien/issues/95-dateien-ohne-fenster-ordnerwaechter-und-vorschau-haengen-an.md) aus #44
- [dateien/96](../../.scratch/dateien/issues/96-dateien-ohne-fenster-dateiliste-textsuche-und-markdown-index.md)

## Von Hand prüfen

In zwei Fenstern desselben Projekts nach verschiedenen Texten suchen. In einem Fenster die Suche wechseln und im anderen die Treffer öffnen. In einem Markdown-Dokument Linkvorschläge und Rückverweise prüfen.

## Offen

Prüfungen im Verbund mit #30.

## Änderungen

<details>
<summary>Für Reviewer</summary>

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
