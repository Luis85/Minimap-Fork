---
schema_version: 3
id: "pr-feature-tool-analyse-d28300b"
title: "Werkzeugaufrufe und Laufzeiten in Kosten und Analyse auswerten"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T09:47:23.318Z"
blocked_by: []
arbeitsstand: null
branch: "feature/tool-analyse"
base: "feature/dateien-94"
worktree: ".claude/worktrees/feature-tool-analyse"
created_at: "2027-01-02T09:47:23.318Z"
updated_at: "2027-01-02T09:47:23.318Z"
github: null
---

# Werkzeugaufrufe und Laufzeiten in Kosten und Analyse auswerten

`pr-feature-tool-analyse-d28300b` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Ein Dashboard in Kosten und Analyse zeigt die Aufrufe von Minimap und anderen Werkzeugen je Session und im Zeitverlauf.

**Nutzen:** Langsame oder häufig fehlschlagende Werkzeuge lassen sich gezielt finden.

**Outcome:** Vor und nach Änderungen ist erkennbar, ob sich Laufzeiten und technische Zuverlässigkeit verbessern.

**Vorhaben:** Minimap rund machen

## Tickets

## Von Hand prüfen

## Offen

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
