---
schema_version: 3
id: "pr-fix-einmal-freigaben-30d95bf"
title: "Einmal-Freigaben mit Ablauf an einer Stelle"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T19:58:45.998Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/einmal-freigaben"
base: "fix/bestandslisten-architekturregeln"
worktree: ".claude/worktrees/fix-einmal-freigaben"
created_at: "2026-12-30T19:58:45.998Z"
updated_at: "2026-12-30T19:58:52.980Z"
github:
  number: 440
  url: "https://github.com/MichaelKayos/Minimap/pull/440"
  node_id: "PR_kwDOWAAyNc8AAAABbpCT5A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "60edd23302332f1b9538229ac9a0102451aba62b"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "unstable"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 0
    failing: 0
    pending: 2
    skipped: 0
    failing_names: []
  additions: 296
  deletions: 66
  changed_files: 12
  commits: 2
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T19:58:49Z"
  updated_at: "2026-12-30T19:58:52Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T19:58:52.980Z"
---

# Einmal-Freigaben mit Ablauf an einer Stelle

`pr-fix-einmal-freigaben-30d95bf` · [#440](https://github.com/MichaelKayos/Minimap/pull/440) · Stufe: in-development

## Worum es geht

**Was:** Drei Freigaben mit Ablauf nutzen jetzt einen gemeinsamen Baustein: Werkzeuge einer Erweiterung, das Zeigen eines anderen Fensters und neue Ideen im Studio.

**Nutzen:** Ablauf und „nur einmal“ stehen an einer Stelle und lassen sich ohne falsche Uhr testen. Keine Route entscheidet mehr mit der Uhr.

**Outcome:** Für den Nutzer ändert sich nichts. Die Fristen bleiben 120, 60 und 3 Sekunden, im Studio bleiben höchstens acht Freigaben offen.

**Vorhaben:** Zielarchitektur

## Tickets

- vertrag-und-ipc/04
- vertrag-und-ipc/05: nur die fehlenden Tests, Kriterium 1 bleibt offen

## Von Hand prüfen

- Im Studio eine Idee erzeugen und die Rückfrage erlauben: Der Entwurf entsteht wie vorher.
- Eine Session öffnen, die schon in einem anderen Fenster läuft: Das andere Fenster kommt nach vorn.

## Offen

- Baut auf #437 auf und kommt nach ihm.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neu: `oncePermit` in `src/main/page/once-permit.ts`, die Uhr ist ein Parameter.
- Umgestellt: `extension-flow.ts`, `terminal-focus.ts` und `studio-assistants/ideation.ts`. Neue Tests zu Fristen und Grenze liefen zuerst grün am alten Code.
- Zwei kleine Unterschiede: Die Freigabe im Studio endet genau bei 60 Sekunden statt eine Millisekunde danach. Nach einem Abbruch lebt die Freigabe eines Erweiterungs-Werkzeugs nicht wieder auf.
- Tests für den Dienst hinter „Workflow konfigurieren“ ohne Router (`board-settings.test.ts`); der Umzug aus der Route war schon geschehen.
- Die Liste der Routen mit Uhr in `tests/lint/bestand-erlaubt.ts` ist leer.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests von `ipc` und `page`: 3970 bestanden, 9 übersprungen
- [x] Unit-Tests von `workflow`: 1242 bestanden, 1 übersprungen
- [x] ESLint, oxlint und Format auf den geänderten Dateien
- [x] `npm run typecheck` (Oberfläche und `src/shared` mit Tests prüft die CI)
- [x] `npm run quality:change`, kein sicherer neuer Befund
- [ ] `node tests/e2e/run.mjs --affected` nicht gelaufen, prüft die CI
- [ ] `CI grün` auf dem letzten Commit

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-einmal-freigaben-30d95bf -->

## Kommentare
