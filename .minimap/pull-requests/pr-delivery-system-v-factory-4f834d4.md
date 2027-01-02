---
schema_version: 3
id: "pr-delivery-system-v-factory-4f834d4"
title: "Delivery System V: Factory ausstatten"
stage: "in-review"
assignees: []
collaborators: []
features:
  - "delivery-system"
claim:
  status: "open"
  since: null
blocked_by: []
arbeitsstand: null
branch: "delivery-system/v-factory-ausstatten"
base: "delivery-system/f-pruefbefehle-aus-dem-projekt"
worktree: null
created_at: "2027-01-02T10:55:59.562Z"
updated_at: "2027-01-02T10:55:59.562Z"
github: null
---

# Delivery System V: Factory ausstatten

`pr-delivery-system-v-factory-4f834d4` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Eine neue Factory erfährt vor dem ersten Ticket, was ihr zum Liefern fehlt und wie sie es nachholt.

**Nutzen:** Falsche Pakete, ein fehlendes Schreibrecht oder ein fehlendes Programm fallen sofort auf und nicht erst beim Bauen oder beim Abgeben. Worktrees holen sich die richtigen Pakete selbst.

**Outcome:** In einer echten Cloud-Session nennt ein Befehl alle Lücken. Ob eine frische Session damit ohne Nachhelfen liefert, zeigt erst der Durchlauf mit zwei Factories.

```mermaid
flowchart LR
  S[Startprompt] --> W[npm run werkbank]
  W -->|etwas fehlt| N[nachholen oder dem Nutzer sagen]
  N --> W
  W -->|bereit| A[erstes Ticket belegen]
```

**Vorhaben:** Mehrere Factories vom Handy steuern

## Tickets

- `.scratch/delivery-system/issues/45-subfactory-ausstatten.md` · ein Kriterium belegt, drei brauchen die zwei Läufe des Nutzers

## Von Hand prüfen

- In einer Cloud-Session: `npm run werkbank`

## Offen

- Baut auf #10 auf und geht danach nach `main`.
- Die zwei Läufe in den beiden Cloud-Konten.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/werkbank/`: neue Befunde. Das Schreibrecht fragt ein `git push --dry-run` ab, der nichts überträgt.
- `npm run worktree:add` verknüpft die Pakete des Hauptordners nur noch, wenn sie zur Lockdatei passen; sonst läuft `npm install` im Worktree. Das dauert länger als bisher, baut dafür auf den richtigen Paketen.
- `worktree:*` fragt Pull Requests über `gh api` ab. `gh pr` lehnen Cloud-Sessions ab.
- `references/factories.md`, Abschnitt „Ausstatten“.
- Keine Änderung an `src/`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Tests der Werkbank, Worktrees, Doku, Skills und Akten
- [x] `npm run quality:change`
- [x] `npm run check:push`
- [ ] Voller CI-Lauf auf dem letzten Commit

</details>

## Kommentare
