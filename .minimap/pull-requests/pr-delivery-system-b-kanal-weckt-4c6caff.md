---
schema_version: 3
id: "pr-delivery-system-b-kanal-weckt-4c6caff"
title: "Delivery System B: Kanal weckt nur bei Bedarf"
stage: "refinement"
assignees: []
claim:
  status: "open"
  since: null
collaborators: []
blocked_by:
  - ref: "delivery-system/01"
    kind: "other"
    reason: "ändert dieselbe Datei"
    since: "2026-12-28T13:59:37.529Z"
arbeitsstand: null
branch: "delivery-system/b-kanal-weckt-bei-bedarf"
base: "delivery-system/v1"
worktree: null
created_at: "2026-12-28T13:59:37.115Z"
updated_at: "2026-12-28T13:59:37.529Z"
github: null
---

# Delivery System B: Kanal weckt nur bei Bedarf

`pr-delivery-system-b-kanal-weckt-4c6caff` · noch nicht auf GitHub · Stufe: refinement

## Worum es geht

**Was:** Wartende Sessions wachen nur noch auf, wenn sie etwas tun müssen. Reine Informationen liegen beim nächsten Lesen gesammelt bereit.

**Nutzen:** Jede geweckte Session verbraucht Kontingent. Am 28.12. war fast die Hälfte der 248 Nachrichten reine Information.

**Outcome:** Annahme: deutlich weniger geweckte Sessions, ohne dass eine Frage länger liegt. Der Agile Coach vergleicht nach drei Arbeitstagen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/delivery-system/issues/02-kanal-weckt-nur-bei-bedarf.md` · offen

**Erster Schritt:** Ticket 02, sobald 01 (Inkrement A) gebaut ist.

## Von Hand prüfen

Noch nichts gebaut. Was zu prüfen ist, steht je Kriterium in den Tickets.

## Offen

- Wartet auf Inkrement A, weil beide dieselbe Datei ändern.
- Wie viele Sessions heute tatsächlich gerade warteten, ist nicht gemessen.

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
