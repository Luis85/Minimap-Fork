---
schema_version: 3
id: "pr-feature-check-nummern-kollision-052f308"
title: "Doppelte Ticket- und ADR-Nummern vor dem Merge melden"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-30T19:29:45.682Z"
blocked_by: []
arbeitsstand: null
branch: "feature/check-nummern-kollision"
base: "main"
worktree: ".claude/worktrees/check-nummern-kollision"
created_at: "2026-12-30T19:29:45.682Z"
updated_at: "2026-12-30T19:29:45.682Z"
github: null
---

# Doppelte Ticket- und ADR-Nummern vor dem Merge melden

`pr-feature-check-nummern-kollision-052f308` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Ein Check an jedem Pull Request meldet, wenn ein neues Ticket oder eine neue Architekturentscheidung eine Nummer trägt, die schon etwas anderes bezeichnet: auf `main` oder in einem anderen offenen Pull Request.

**Nutzen:** Bisher fielen solche Dopplungen nur beim Vergleich von Hand auf. Jetzt nennt der Check beide Dateien, bevor jemand zusammenführt, und Verweise zeigen auf das gemeinte Ticket.

**Outcome:** Annahme: Auf `main` kommen keine neuen doppelten Nummern hinzu.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/native-pull-requests/issues/39-doppelte-nummern-zwischen-offenen-pull-requests-melden.md` · teilweise gebaut, bleibt offen

## Von Hand prüfen

- Nach dem Merge den Check am Handy unter „Einstellungen“, „Checks“ einschalten: Beim nächsten Commit eines Pull Requests steht sein Ergebnis dort.

## Offen

- Verweise wie `Blocked by` auf ein anderes Ticket gleicher Nummer werden nicht gemeldet.
- Gestapelte Pull Requests sind nicht eigens getestet.
- Der Check ist keine Pflicht (`required` fehlt) und sperrt den Merge nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `scripts/quality/nummern-kollision.mjs`: ein Skript ohne eigene Importe, weil die Freigabe eines Checks nur das Skript selbst umfasst.
- `.minimap/checks/nummern-kollision.yaml`: startet bei `opened`, `commit-pushed` und `ready-for-review`.
- Von zwei offenen Pull Requests scheitert nur der mit der höheren Nummer; der andere bekommt einen Hinweis.
- Dopplungen, die es auf `main` schon gibt, zählen nicht. Ohne GitHub sind Kollisionen mit lokal bekannten Branches nur Hinweise.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] `npm run check:push` (ohne oxlint, das prüft die CI)
- [x] `npx vitest run tests/unit/scripts/nummern-kollision.test.ts`: 9 grün
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

## Kommentare
