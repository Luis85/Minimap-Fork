---
schema_version: 3
id: "pr-docs-handbuch-plan-und-artikel-88ecfd2"
title: "Handbuch: Plan und erste Artikel ohne Code"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-27T22:04:17.278Z"
blocked_by: []
arbeitsstand: null
branch: "docs/handbuch-plan-und-artikel"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-27T22:04:17.278Z"
updated_at: "2026-12-27T22:04:17.278Z"
github: null
---

# Handbuch: Plan und erste Artikel ohne Code

`pr-docs-handbuch-plan-und-artikel-88ecfd2` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was:** Vom Handbuch bleiben Plan, Clickdummy, zehn Tickets, die ersten sechs Artikel und die Pflegeanleitung. Der App-Code aus #109 entfällt auf Entscheidung des Nutzers.

**Nutzen:** Die Texte und der abgenommene Entwurf gehen nicht verloren, und das Handbuch lässt sich auf dem neuen App-Rahmen sauber neu bauen.

**Outcome:** Annahme: Der spätere Bau beginnt ohne neue Grundsatzfragen.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/user-manuals/issues/01` bis `10` · offen, von „Build“ auf `needs-triage` zurückgesetzt

## Von Hand prüfen

nichts

## Offen

- Die App zeigt noch kein Handbuch.
- Die Artikel beschreiben die App vom 18. Dezember 2026 und sind seither nicht nachgeprüft.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Nicht übernommen: alles unter `src/`, `tests/` und `scripts/`, die Build-Konfiguration und `user-manuals-manifest.json` im Stamm. Das Beispielmanifest bleibt im Clickdummy.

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
