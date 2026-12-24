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
updated_at: "2026-12-24T18:28:52.613Z"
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
  head_sha: "da3b1a08d5ea508e170d2366f628b227a45d52ee"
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
    skipped: 9
    failing_names: []
  additions: 17306
  deletions: 607
  changed_files: 334
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:30:14Z"
  updated_at: "2026-12-24T18:28:49Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T18:28:52.613Z"
---

# Azure DevOps: Backlog lesen, Pull Requests wie bei GitHub

`pr-feature-azure-devops-b6cf556` · [#336](https://github.com/MichaelKayos/Minimap/pull/336) · Stufe: in-development

## Worum es geht

Minimap bindet ein Azure-DevOps-Projekt über die az CLI an, als eigene, abschaltbare Kern-Erweiterung. Work Items des Backlogs liest es als Markdown in einen eigenen Ordner. Pull Requests samt CI stehen in der bestehenden PR-Ansicht neben denen von GitHub, mit denselben Reitern und der Plattform als Wort. Gebaut ist das Lesen (Tickets 02 bis 07, 09, 12). Koppeln, Kommentieren, Veröffentlichen und Mergen bei Azure DevOps fehlen noch, und am echten Dienst ist nichts geprüft.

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
- `.scratch/azure-devops/issues/10-koppeln-und-kommentieren.md` offen, noch nicht freigegeben
- `.scratch/azure-devops/issues/11-veroeffentlichen-und-mergen.md` offen, noch nicht freigegeben
- `.scratch/azure-devops/issues/08-echtes-projekt.md` offen, braucht ein Testprojekt

## Änderungen

- Kern-Erweiterung „Azure DevOps“ (`src/*/azure-devops/`, Adapter `src/main/adapters/azure-cli/`, Port `src/main/ports/azure-devops.ts`, nur lesend): Verbinden, Backlog, Pull Requests, Checks.
- PR-Dienst und Oberfläche kennen eine Plattform statt GitHub: `platform` im Vertrag (`src/shared/pr-platform.ts`), Port `PullRequestPlatform`, Fähigkeit `pull-request-source`. Gespeicherte GitHub-Daten bleiben lesbar.
- Abgleich und Details sperren nichts mehr und lassen sich abbrechen, auch bei GitHub.
- Checks beider Plattformen in einer Form (`src/shared/pr-checks.ts`); eine unvollständige Antwort gilt nie als bestanden.
- Entscheidungen: `docs/adr/0050-azure-devops-lesen-ueber-die-az-cli.md` und `docs/adr/0052-pull-requests-ueber-eine-plattform.md`, beide angenommen; Plan `.scratch/azure-devops/specs/azure-devops-lesen.md`.
- Clickdummys unter `.scratch/azure-devops/prototype/`: `azure-devops-lesen` (Entwurf), `pull-requests-plattformen` (die gebaute PR-Seite mit Beispieldaten).

## Prüfung

Stand 04f8ba59d, danach nur eine Testkorrektur und die Tickets:

- [ ] `npm run check:fast`: auf ausgelastetem Rechner 15 Dateien gescheitert, alle in Wiederholungen bestanden, drei davon erst mit längerer Frist
- [ ] `node tests/e2e/run.mjs --affected`: lokal unter Windows 241 bestanden, 10 gescheitert; in Wiederholungen bleiben fünf, die die Zwischenablage brauchen (Rechner gesperrt). Ein weiterer war ein Wettlauf im Test und ist behoben. In der CI bestand die Fake-Stufe ganz unter Linux, Windows und macOS (Lauf 51632558750); der Rauchtest im Browser ist dort rot, wie auf `main`
- [x] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit (als Entwurf läuft nur `Entwurf grün`: bestanden)
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- PR-Liste und Details in der laufenden App; bisher nur im Clickdummy der gebauten Seite angesehen.
- Verbindungsseite auf Englisch.

## Offen

- Es gibt kein Testprojekt. Bis Ticket 08 gilt die Anbindung als nicht am echten Dienst geprüft; gemergt wird erst danach.
- Koppeln und Mergen bietet die Oberfläche auch bei Azure DevOps an, der Hauptprozess lehnt beides bis Ticket 10 und 11 ab.
- „Commits holen“ lässt sich nicht abbrechen und nennt bei jedem Fehler nur „Diff nicht verfügbar“.
- Speichert eine ältere Fassung von Minimap das Profil, fehlen die Azure-PRs bis zum nächsten Abgleich.
- Die Gates G1 bis G5 sind nicht erfüllt; ein Nutzer mit Azure-Projekt fehlt.
- Nicht in diesem Inkrement: Work Items ändern, Pipelines starten, Azure DevOps Server.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-azure-devops-b6cf556 -->

## Kommentare
