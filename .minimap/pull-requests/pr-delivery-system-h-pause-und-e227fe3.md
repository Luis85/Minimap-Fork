---
schema_version: 3
id: "pr-delivery-system-h-pause-und-e227fe3"
title: "Delivery System H: Pause und Fortschritt im Kanal"
stage: "refinement"
assignees: []
claim:
  status: "open"
  since: null
collaborators: []
blocked_by:
  - ref: "delivery-system/03"
    kind: "other"
    reason: "baut darauf auf"
    since: "2026-12-28T18:12:26.181Z"
arbeitsstand: null
branch: "delivery-system/h-pause-und-fortschritt"
base: "delivery-system/v1"
worktree: null
created_at: "2026-12-28T18:12:25.784Z"
updated_at: "2026-12-28T18:12:26.181Z"
github: null
---

# Delivery System H: Pause und Fortschritt im Kanal

`pr-delivery-system-h-pause-und-e227fe3` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Ein Team lässt sich als Ganzes anhalten und fortsetzen, egal wo seine Sessions laufen. Ein Befehl zeigt, wer was macht und was auf den Nutzer wartet.

**Nutzen:** Heute müsste man jede Session einzeln anhalten und den Stand aus vielen Nachrichten zusammensuchen.

**Outcome:** Der Nutzer sieht den Stand des Teams auf einen Blick und kann es mit einem Wort anhalten. Grundlage für die Factory am Backlog.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/12-pause-und-fortschritt-im-kanal.md` · offen

**Erster Schritt:** Ticket 12, sobald 03 (Inkrement C) gemergt ist.

## Von Hand prüfen

Noch nichts gebaut. Was zu prüfen ist, steht je Kriterium in den Tickets.

## Offen

- Bei Cloud-Sessions lässt sich eine Pause nicht erzwingen, nur anzeigen.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Bisher nur die Akte dieses Pull Requests. Die Tickets liegen auf dem Basis-Branch `delivery-system/v1`.
- Plan: `.scratch/delivery-system/spec.md`
- Keine Änderung an `src/` vorgesehen.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
