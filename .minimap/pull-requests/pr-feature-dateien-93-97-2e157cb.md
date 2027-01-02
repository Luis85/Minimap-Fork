---
schema_version: 3
id: "pr-feature-dateien-93-97-2e157cb"
title: "Dateien lesen, beobachten und durchsuchen (dateien/93 und 97)"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T00:28:47.216Z"
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-93-97"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-93-97"
created_at: "2027-01-02T00:28:47.216Z"
updated_at: "2027-01-02T00:28:47.216Z"
github: null
---

# Dateien lesen, beobachten und durchsuchen (dateien/93 und 97)

`pr-feature-dateien-93-97-2e157cb` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Leseoperationen und Ströme für Dateien über das gemeinsame Tor anbinden.

**Nutzen:** Fenster, CLI und Agenten nutzen dieselben Dienste und Zugriffsregeln.

**Outcome:** Annahme – Dateien lassen sich auch ohne Fenster lesen, beobachten und durchsuchen. Nur das Anzeigen im Feld braucht ein Fenster.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/93](https://github.com/Luis85/Minimap-Fork/blob/cb987fb42733c31c5202c0fd9fc6bb8b1f5b7c43/.scratch/dateien/issues/93-dateien-lesen-dokumente-bilder-pruefnotizen-und-links.md)
- [dateien/97](https://github.com/Luis85/Minimap-Fork/blob/cb987fb42733c31c5202c0fd9fc6bb8b1f5b7c43/.scratch/dateien/issues/97-dateien-beobachten-und-suchen-ordner-dateiinhalt-suche-und-v.md)

## Von Hand prüfen

Zwei Projekte öffnen. Dateien und Text suchen, einen Ordner aufklappen und eine Datei in der Vorschau ändern. Änderungen im Stream kontrollieren.

## Offen

Umsetzung und Prüfung auf Basis von #30.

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
