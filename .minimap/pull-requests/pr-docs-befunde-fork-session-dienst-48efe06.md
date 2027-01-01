---
schema_version: 3
id: "pr-docs-befunde-fork-session-dienst-48efe06"
title: "Tickets zu den Befunden aus dem Session-Dienst im Fork und #428"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T19:55:54.358Z"
blocked_by: []
arbeitsstand: null
branch: "docs/befunde-fork-session-dienst"
base: "main"
worktree: ".claude/worktrees/docs-befunde-fork-session-dienst"
created_at: "2027-01-01T19:55:54.358Z"
updated_at: "2027-01-01T19:55:54.358Z"
github: null
---

# Tickets zu den Befunden aus dem Session-Dienst im Fork und #428

`pr-docs-befunde-fork-session-dienst-48efe06` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Vier neue Tickets halten fest, was bei der Architekturprüfung des Session-Dienstes im Fork und von #428 aufgefallen ist.

**Nutzen:** Die Befunde gehen nicht verloren und lassen sich einzeln einplanen. Der wichtigste betrifft zwei Prozesse, die nach einem Absturz in denselben Chat schreiben könnten.

**Outcome:** Jeder Befund hat ein Ticket mit Beleg und prüfbaren Kriterien.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/sessions/issues/138-unklarer-nativer-chat-bleibt-nach-absturz-gesperrt.md` · neu, in Triage
- `.scratch/sessions/issues/139-prozessnachweis-fuer-macos-und-windows.md` · neu, in Triage
- `.scratch/testarchitektur/issues/124-probe-entfernen-inbox-kennt-den-testhelfer.md` · neu, in Triage
- `.scratch/testarchitektur/issues/125-projektkarte-liest-akte-unter-windows-nicht-neu.md` · neu, in Triage

## Von Hand prüfen

- Passen Zuschnitt und Kriterien von sessions/138 und 139 zum Session-Dienst in Luis85/Minimap-Fork#30?

## Offen

- sessions/138 und 139 sind am Code gelesen, nicht mit einem scheiternden Test nachgestellt.
- Bei testarchitektur/125 ist offen, ob der Test oder die App die Ursache ist.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nur vier Ticketdateien und die PR-Akte; kein Code.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:push`
- [ ] `Entwurf grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
