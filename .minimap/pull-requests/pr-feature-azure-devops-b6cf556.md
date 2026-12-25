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
updated_at: "2026-12-25T12:22:37.753Z"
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
  head_sha: "868cecd4ddbd81458293027278ceafc8c04579f0"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "conflicting"
  merge_state: "dirty"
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
  additions: 22621
  deletions: 870
  changed_files: 410
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-23T08:30:14Z"
  updated_at: "2026-12-25T12:22:36Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-25T12:22:37.753Z"
---

# Azure DevOps: Backlog lesen, Pull Requests wie bei GitHub

`pr-feature-azure-devops-b6cf556` · [#336](https://github.com/MichaelKayos/Minimap/pull/336) · Stufe: in-development

## Worum es geht

Minimap bindet ein Azure-DevOps-Projekt über die az CLI an, als eigene, abschaltbare Kern-Erweiterung. Work Items des Backlogs liest es als Markdown in einen eigenen Ordner; hat das Projekt mehrere Teams, wechselt ein Umschalter zwischen ihren Backlogs. Pull Requests samt CI stehen in der bestehenden PR-Ansicht neben denen von GitHub, mit denselben Reitern und der Plattform als Wort. Koppeln, Kommentieren, Veröffentlichen als Entwurf und Mergen gehen dort mit denselben Rückfragen und Sperren wie bei GitHub. An einem privaten Testprojekt ist das unter Windows mit echtem az geprüft, bis auf den `git push`.

## Tickets

- `.scratch/azure-devops/issues/01-clickdummy.md` fertig, vom Nutzer abgenommen
- `.scratch/azure-devops/issues/02-verbinden.md` gebaut, offen: Start von az auf macOS und Windows in der CI
- `.scratch/azure-devops/issues/03-backlog-abrufen.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/04-backlog-aktualisieren.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/05-backlog-seite.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/09-pr-plattform.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/12-pr-abgleich-ohne-sperre.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/06-pull-requests.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/07-checks.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/10-koppeln-und-kommentieren.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/11-veroeffentlichen-und-mergen.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/08-echtes-projekt.md` offen, Testprojekt vorhanden
- `.scratch/azure-devops/issues/14-team-backlogs.md` gebaut, zur Abnahme
- `.scratch/azure-devops/issues/13-datensatz-nach-abgleich.md` neu, noch nicht eingeordnet

## Änderungen

- Kern-Erweiterung „Azure DevOps“ (`src/*/azure-devops/`, Adapter `src/main/adapters/azure-cli/`, Port `src/main/ports/azure-devops.ts`, nur lesend): Verbinden, Backlog, Pull Requests, Checks.
- Team-Backlogs: Der Abruf liest Teams, Bereiche und Backlog-Iteration mit (`src/main/azure-devops/teams.ts`), gemerkt nur auf dem Rechner; die Zuordnung steht in `src/renderer/src/azure-devops/team-scope.ts`. Am Testprojekt mit drei Teams zeigt jedes dieselben Work Items wie eine Abfrage beim Dienst.
- Geschrieben wird bei Azure DevOps nur an Pull Requests, über einen eigenen Port mit fester Liste (`src/main/ports/azure-pull-request-writes.ts`). Der Merge umgeht keine Policy, löscht keinen Branch und ändert kein Work Item.
- PR-Dienst und Oberfläche kennen eine Plattform statt GitHub: `platform` im Vertrag (`src/shared/pr-platform.ts`), Port `PullRequestPlatform`, Fähigkeit `pull-request-source`. Gespeicherte GitHub-Daten bleiben lesbar.
- Abgleich und Details sperren nichts mehr und lassen sich abbrechen, auch bei GitHub.
- Checks beider Plattformen in einer Form (`src/shared/pr-checks.ts`); eine unvollständige Antwort gilt nie als bestanden.
- Entscheidungen: `docs/adr/0057-azure-devops-lesen-ueber-die-az-cli.md` und `docs/adr/0058-pull-requests-ueber-eine-plattform.md`, beide angenommen; Plan `.scratch/azure-devops/specs/azure-devops-lesen.md`.
- Clickdummys unter `.scratch/azure-devops/prototype/`: `azure-devops-lesen` (Entwurf), `pull-requests-plattformen` (die gebaute PR-Seite mit Beispieldaten).

## Prüfung

Stand 868cecd4d mit eingearbeitetem `main` (443633fac), danach nur Ticket und PR-Datensatz:

- [x] Typprüfung, `npm run check:push`, `npm run quality:change` (vor den letzten Korrekturen an Tests und ADR-Nummern)
- [x] Rund 28.000 Unit-Tests; vier rote lagen am Testaufbau, sind behoben und einzeln wiederholt
- [x] `Entwurf grün` in der CI (Lauf 51781269228, zweiter Versuch): Im ersten scheiterte ein Fall in `ticket-pruefen.e2e.mjs` am Warten auf ein neues Ticket, einzeln wiederholt bestand er
- [x] Umschalter in der Dev-App unter Windows am Testprojekt: drei Teams, 700 bis 280 px Breite, Englisch, Wahl nach Neustart
- [x] Veröffentlichen und Merge auf dem Stand c92a2e390 am Testprojekt mit echtem az, ohne `git push`; seit dem Einarbeiten von `main` nicht wiederholt
- [ ] `CI grün` auf dem letzten Commit; läuft erst, wenn der PR kein Entwurf mehr ist
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Koppeln, Kommentieren, Veröffentlichen und Merge über die Oberfläche; am Testprojekt liefen sie nur über den Dienst im Hauptprozess. Verbinden, Backlog, PR-Liste und Details sind in der Dev-App unter Windows angesehen.

## Offen

- Ticket 08: Verhalten ohne Leserecht, Markdown-Felder und eine Build-Policy sind am Dienst nicht gesehen; macOS, Vergleich im Browser und ein Nutzer mit Azure-Projekt fehlen; gemergt wird erst danach.
- `git push` zu Azure DevOps ist nur mit gefälschtem Dienst geprüft; ein weiterer Login zum Prüfen steht nicht bereit.
- Bereits veröffentlichte Fassungen können einen gekoppelten Azure-PR lokal mergen, wenn in einem anderen Worktree noch eine ältere, ungekoppelte Kopie des Datensatzes liegt. Der PR beim Dienst bleibt unverändert. Der Nutzer nimmt diese Grenze hin (ADR 0058).
- Bewegt sich das Ziel zwischen dem letzten Abruf und dem Merge, lehnt Azure DevOps das nicht ab (ADR 0058).
- „Commits holen“ lässt sich nicht abbrechen und nennt bei jedem Fehler nur „Diff nicht verfügbar“.
- Speichert eine ältere Fassung von Minimap das Profil, fehlen die Azure-PRs bis zum nächsten Abgleich.
- Der Abruf holt weiter das ganze Projekt, höchstens 2.000 offene Work Items, und liest höchstens 50 Teams. Trennt ein Projekt seine Teams über ein eigenes Feld, steht das Team als „nicht lesbar“ da.
- Regelmäßiges Lesen, Anspruch eines Rechners und Fastlane aus `main` gibt es nur bei GitHub; an einem Azure-PR fehlen Schalter und Anzeige, und Autopiloten starten dort nicht.
- Die Gates G1 bis G5 sind nicht erfüllt; ein Nutzer mit Azure-Projekt fehlt.
- Nicht in diesem Inkrement: Work Items ändern, Pipelines starten, Azure DevOps Server.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-azure-devops-b6cf556 -->

## Kommentare
