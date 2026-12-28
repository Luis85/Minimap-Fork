---
schema_version: 3
id: "pr-delivery-system-a-version-9105e9a"
title: "Delivery System A: Version sichtbar"
stage: "refinement"
assignees: []
collaborators: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/a-version-sichtbar"
base: "delivery-system/v1"
worktree: null
created_at: "2026-12-28T13:59:36.541Z"
updated_at: "2026-12-28T13:59:36.541Z"
github: null
---

# Delivery System A: Version sichtbar

`pr-delivery-system-a-version-9105e9a` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Kanal und Team-Aufträge nennen die Version des Delivery Systems. Benutzt eine Session einen älteren Kanal-Befehl, erfährt sie es beim Lesen.

**Nutzen:** Heute merkt niemand, wenn Sessions mit verschiedenen Fassungen arbeiten. Danach sagt es der Kanal selbst.

**Outcome:** Nach dem nächsten Update benutzt keine Session unbemerkt eine alte Fassung. Zu sehen ist das am Hinweis beim Lesen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/01-version-im-laufenden-team.md` · offen

**Erster Schritt:** Ticket 01, es wartet auf nichts.

## Von Hand prüfen

Noch nichts gebaut. Was zu prüfen ist, steht je Kriterium in den Tickets.

## Offen

- Gehört mit B und C zu Version 1.1: dieselben Dateien, ein Schreiber, am Ende nur ein neuer Startprompt für alle.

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
