---
schema_version: 3
id: "pr-delivery-system-e-pr-skills-im-e3ebcd0"
title: "Delivery System E: Pull-Request-Skills im frischen Klon"
stage: "refinement"
assignees: []
collaborators: []
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/e-pr-skills-im-frischen-klon"
base: "delivery-system/v1"
worktree: null
created_at: "2026-12-28T13:59:39.040Z"
updated_at: "2026-12-28T13:59:39.040Z"
github: null
---

# Delivery System E: Pull-Request-Skills im frischen Klon

`pr-delivery-system-e-pr-skills-im-e3ebcd0` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Die Akten der Pull Requests lassen sich gleich nach dem Klonen anlegen und ändern, ohne vorher etwas zu installieren.

**Nutzen:** Heute bricht das gemeinsame Skript, das 14 Skills nennen, im frischen Klon ab. Danach reicht Node.

**Outcome:** Ein Klon ohne installierte Pakete legt eine Akte an und liest sie.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/07-pr-skills-ohne-npm-install.md` · offen

**Erster Schritt:** Ticket 07, es wartet auf nichts.

## Von Hand prüfen

Noch nichts gebaut. Was zu prüfen ist, steht je Kriterium in den Tickets.

## Offen

- Die Skills `idea` und `pr-report` laden weitere Pakete und brauchen `npm install` danach weiterhin.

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
