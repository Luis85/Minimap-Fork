---
schema_version: 3
id: "pr-docs-ueberlasteter-anbieter-3455354"
title: "Ticket: Überlasteten Anbieter an der Session zeigen"
stage: "refinement"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-27T22:27:10.023Z"
blocked_by: []
arbeitsstand: null
branch: "docs/ueberlasteter-anbieter-ticket"
base: "main"
worktree: "../Minimap.worktrees/session-a4f1"
created_at: "2026-12-27T22:27:10.023Z"
updated_at: "2026-12-27T22:27:10.023Z"
github: null
---

# Ticket: Überlasteten Anbieter an der Session zeigen

`pr-docs-ueberlasteter-anbieter-3455354` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Ein Ticket fürs Backlog: Minimap soll an der Session zeigen, wenn der Anbieter überlastet ist und Claude Code auf den nächsten Versuch wartet. Gebaut wird hier noch nichts.

**Nutzen:** Wer auf eine Session schaut, sieht heute nicht, ob sie hängt oder nur wartet. Der Hinweis würde das in Worten sagen.

**Outcome:** Annahme: Niemand bricht einen Lauf ab, der nur auf den Anbieter wartet.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/sessions/issues/98-ueberlasteten-anbieter-anzeigen.md` · offen, wartet auf Triage

## Von Hand prüfen

nichts

## Offen

- Vor dem Bau zu klären: Schreibt Claude Code die Fehlerzeile sofort oder erst nach dem Warten? Kommt sie erst danach, trägt die Anzeige in dieser Form nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Ein neues Ticket im Bereich Sessions, hervorgegangen aus der OpenTelemetry-Research (#398); kein Code.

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
