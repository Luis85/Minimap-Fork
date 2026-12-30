---
schema_version: 3
id: "pr-docs-eventkatalog-837852c"
title: "Eventkatalog: Ereignisse nachschlagen wie Operationen"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T17:28:34.575Z"
blocked_by: []
arbeitsstand: null
branch: "docs/eventkatalog"
base: "main"
worktree: ".claude/worktrees/docs-eventkatalog"
created_at: "2026-12-30T17:28:34.575Z"
updated_at: "2026-12-30T17:28:34.575Z"
github: null
---

# Eventkatalog: Ereignisse nachschlagen wie Operationen

`pr-docs-eventkatalog-837852c` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Ein Plan und drei Tickets für einen Eventkatalog, in dem Agenten nachschlagen, was in Minimap passieren kann. Gebaut wird hier noch nichts.

**Nutzen:** Heute stehen die Ereignisse für Agenten an drei Stellen, und keine erklärt sie ganz. Später gibt es einen geordneten Katalog mit Beschreibung, Beispiel und der Angabe, wofür ein Ereignis taugt.

**Outcome:** Annahme: Agenten finden das passende Ereignis selbst und warten darauf, statt immer wieder nachzusehen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/agenten-zugriff/issues/79-eventkatalog-events-list-und-events-describe.md` · offen, wartet auf Triage
- `.scratch/agenten-zugriff/issues/80-autopilots-events-geht-im-eventkatalog-auf.md` · offen, wartet auf Triage
- `.scratch/agenten-zugriff/issues/81-operationen-und-ereignisse-verknuepfen.md` · offen, wartet auf Triage

## Von Hand prüfen

nichts

## Offen

- Die Gliederung in sieben Gruppen ist ein Vorschlag.
- `autopilots.events` entfällt erst mit der nächsten Hauptnummer der API.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Plan `.scratch/agenten-zugriff/specs/ereigniskatalog.md` mit A1 bis A6, verlinkt in der Spec des Bereichs.
- Kein Ereignis wird umbenannt; die Freigabe je Art (E257) bleibt.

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

🤖 Generated with [Claude Code](https://claude.com/claude-code)
