---
schema_version: 3
id: "pr-feature-azure-devops-b6cf556"
title: "Azure DevOps: Backlog lesen, Pull Requests wie bei GitHub"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T08:29:36.605Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/azure-devops"
base: "main"
worktree: ".claude/worktrees/feature-azure-devops"
created_at: "2026-12-23T08:29:36.605Z"
updated_at: "2026-12-25T05:11:41.031Z"
github:
  number: 336
  url: "https://github.com/MichaelKayos/Minimap/pull/336"
  node_id: "PR_kwDOWAAyNc8AAAABZXoH6A"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "ffdea27f8967796ec10676eb717c4262b3cea0bd"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "mergeable"
  merge_state: "clean"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 10
    failing: 0
    pending: 0
    skipped: 20
    failing_names: []
  additions: 21337
  deletions: 728
  changed_files: 383
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:30:14Z"
  updated_at: "2026-12-25T05:11:39Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-25T05:11:41.031Z"
---

# Azure DevOps: Backlog lesen, Pull Requests wie bei GitHub

`pr-feature-azure-devops-b6cf556` · [#336](https://github.com/MichaelKayos/Minimap/pull/336) · Stufe: in-development

## Worum es geht

Minimap bindet ein Azure-DevOps-Projekt über die az CLI an, als eigene, abschaltbare Kern-Erweiterung. Work Items des Backlogs liest es als Markdown in einen eigenen Ordner. Pull Requests samt CI stehen in der bestehenden PR-Ansicht neben denen von GitHub, mit denselben Reitern und der Plattform als Wort. Koppeln, Kommentieren, Veröffentlichen als Entwurf und Mergen gehen dort mit denselben Rückfragen und Sperren wie bei GitHub. An einem privaten Testprojekt ist das unter Windows mit echtem az geprüft, bis auf den `git push`.

## Tickets

- `.scratch/azure-devops/issues/01-clickdummy.md` fertig, vom Nutzer abgenommen
- `.scratch/azure-devops/issues/02-verbinden.md` gebaut, offen: Nachweis auf macOS und Windows, englische Seite
- `.scratch/azure-devops/issues/03-backlog-abrufen.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/04-backlog-aktualisieren.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/05-backlog-seite.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/09-pr-plattform.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/12-pr-abgleich-ohne-sperre.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/06-pull-requests.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/07-checks.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/10-koppeln-und-kommentieren.md` gebaut, offen: ein Kriterium zu älteren Fassungen, siehe unten
- `.scratch/azure-devops/issues/11-veroeffentlichen-und-mergen.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/08-echtes-projekt.md` offen, Testprojekt vorhanden
- `.scratch/azure-devops/issues/13-datensatz-nach-abgleich.md` neu, noch nicht eingeordnet

## Änderungen

- Kern-Erweiterung „Azure DevOps“ (`src/*/azure-devops/`, Adapter `src/main/adapters/azure-cli/`, Port `src/main/ports/azure-devops.ts`, nur lesend): Verbinden, Backlog, Pull Requests, Checks.
- Geschrieben wird bei Azure DevOps nur an Pull Requests, über einen eigenen Port mit fester Liste (`src/main/ports/azure-pull-request-writes.ts`). Der Merge umgeht keine Policy, löscht keinen Branch und ändert kein Work Item.
- PR-Dienst und Oberfläche kennen eine Plattform statt GitHub: `platform` im Vertrag (`src/shared/pr-platform.ts`), Port `PullRequestPlatform`, Fähigkeit `pull-request-source`. Gespeicherte GitHub-Daten bleiben lesbar.
- Abgleich und Details sperren nichts mehr und lassen sich abbrechen, auch bei GitHub.
- Checks beider Plattformen in einer Form (`src/shared/pr-checks.ts`); eine unvollständige Antwort gilt nie als bestanden.
- Entscheidungen: `docs/adr/0050-azure-devops-lesen-ueber-die-az-cli.md` und `docs/adr/0052-pull-requests-ueber-eine-plattform.md`, beide angenommen; Plan `.scratch/azure-devops/specs/azure-devops-lesen.md`.
- Clickdummys unter `.scratch/azure-devops/prototype/`: `azure-devops-lesen` (Entwurf), `pull-requests-plattformen` (die gebaute PR-Seite mit Beispieldaten).

## Prüfung

Stand ffdea27f8, danach nur Tickets und PR-Datensatz:

- [x] `npm run check:fast -- df9bb050a` (14.001 Tests, Änderungen seit dem letzten Merge von `main`), `npm run check:push`, Build und Budget
- [x] `npm run quality:change`
- [x] `Entwurf grün` in der CI (Lauf 51728140390), E2E unter Linux: 255 Fälle bestanden
- [ ] `CI grün` auf dem letzten Commit; läuft erst, wenn der PR kein Entwurf mehr ist
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- PR-Liste und Details in der laufenden App; bisher nur im Clickdummy der gebauten Seite angesehen.
- Verbindungsseite auf Englisch.

## Offen

- Ticket 08: macOS, Vergleich im Browser und ein Nutzer mit Azure-Projekt fehlen; gemergt wird erst danach.
- `git push` zu Azure DevOps ist nur mit gefälschtem Dienst geprüft.
- Bereits veröffentlichte Fassungen können einen gekoppelten Azure-PR lokal mergen, wenn in einem anderen Worktree noch eine ältere, ungekoppelte Kopie des Datensatzes liegt. Der PR beim Dienst bleibt unverändert. Entscheidung offen (Ticket 10).
- Bewegt sich das Ziel zwischen dem letzten Abruf und dem Merge, lehnt Azure DevOps das nicht ab (ADR 0052).
- „Commits holen“ lässt sich nicht abbrechen und nennt bei jedem Fehler nur „Diff nicht verfügbar“.
- Speichert eine ältere Fassung von Minimap das Profil, fehlen die Azure-PRs bis zum nächsten Abgleich.
- Die Gates G1 bis G5 sind nicht erfüllt; ein Nutzer mit Azure-Projekt fehlt.
- Nicht in diesem Inkrement: Work Items ändern, Pipelines starten, Azure DevOps Server.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-azure-devops-b6cf556 -->

## Kommentare
