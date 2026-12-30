---
schema_version: 3
id: "pr-feature-check-definition-of-done-1798659"
title: "Check „Definition of Done“"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T19:51:25.453Z"
blocked_by: []
arbeitsstand: null
branch: "feature/check-definition-of-done"
base: "main"
worktree: ".claude/worktrees/check-definition-of-done"
created_at: "2026-12-30T19:51:25.453Z"
updated_at: "2026-12-30T19:51:25.453Z"
github: null
---

# Check „Definition of Done“

`pr-feature-check-definition-of-done-1798659` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Jeder Pull Request dieses Projekts zeigt die Definition of Done als Check. Der Mensch liest sie dort und akzeptiert sie oder lehnt sie ab.

**Für wen:** Wer Pull Requests am Handy abnimmt.

**Nutzen:** Die Regeln stehen dort, wo entschieden wird, und der neue Check mit Dokument lässt sich an echten Pull Requests ausprobieren.

**Outcome:** Annahme: Nach einigen Pull Requests ist klar, ob der Check Pflicht werden soll.

**Vorhaben:** neben der Roadmap

## Tickets

Keins. Der Check nutzt `.scratch/checks/issues/24-check-mit-dokument.md`.

## Von Hand prüfen

- Nach dem Merge am Handy einen offenen Pull Request öffnen: Unter „Prüfungen“ steht „Definition of Done“ mit „Wartet auf dich“.

## Offen

- Der Check ist bewusst keine Pflicht und sperrt keinen Merge.
- Er braucht ein Minimap mit dem Stand von #434; eine ältere Version meldet die Datei als ungültig.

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
