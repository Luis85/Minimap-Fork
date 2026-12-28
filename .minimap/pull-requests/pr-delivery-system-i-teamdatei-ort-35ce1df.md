---
schema_version: 3
id: "pr-delivery-system-i-teamdatei-ort-35ce1df"
title: "Delivery System I: Teamdatei mit Ort und Rechten"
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
    since: "2026-12-28T18:12:27.016Z"
arbeitsstand: null
branch: "delivery-system/i-teamdatei-ort-und-rechte"
base: "delivery-system/v1"
worktree: null
created_at: "2026-12-28T18:12:26.605Z"
updated_at: "2026-12-28T18:12:27.016Z"
github: null
---

# Delivery System I: Teamdatei mit Ort und Rechten

`pr-delivery-system-i-teamdatei-ort-35ce1df` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Die Teamdatei sagt je Rolle, wo und mit welchem Anbieter sie läuft und ob das Team selbst mergen und schließen darf.

**Nutzen:** Gemischte Teams entstehen aus einer Datei, und die Erlaubnis zum Mergen ist eine sichtbare Einstellung statt einer Absprache.

**Outcome:** Zwei Teams mit gleicher Datei sind gleich aufgebaut. Ohne die neuen Angaben ändert sich nichts.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/13-teamdatei-mit-ort-und-rechten.md` · offen

**Erster Schritt:** Ticket 13, sobald 03 (Inkrement C) gemergt ist.

## Von Hand prüfen

Noch nichts gebaut. Was zu prüfen ist, steht je Kriterium in den Tickets.

## Offen

- Ändert dieselben Dateien wie H: ein Schreiber, nacheinander.
- In Betrieb geht ein Team mit diesen Rechten erst nach dem Probelauf (05).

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
