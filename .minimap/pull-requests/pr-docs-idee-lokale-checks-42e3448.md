---
schema_version: 3
id: "pr-docs-idee-lokale-checks-42e3448"
title: "Lokale Checks über die Workflow Runtime"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-29T11:58:52.888Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "docs/idee-lokale-checks"
base: "main"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-29T11:58:52.888Z"
updated_at: "2026-12-29T19:32:25.745Z"
github:
  number: 414
  url: "https://github.com/MichaelKayos/Minimap/pull/414"
  node_id: "PR_kwDOWAAyNc8AAAABbL-TjA"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "c0e5bfb18ceaa229f1b166cc1eedb15e4ee5cbc8"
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
    passing: 31
    failing: 3
    pending: 0
    skipped: 14
    failing_names:
      - "Coverage und fallow (Linux)"
      - "Probe Entfernen (checks)"
      - "CI grün"
  additions: 11456
  deletions: 354
  changed_files: 307
  commits: 36
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-29T19:32:25Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T19:32:25.745Z"
---

# Lokale Checks über die Workflow Runtime

`pr-docs-idee-lokale-checks-42e3448` · [#414](https://github.com/MichaelKayos/Minimap/pull/414) · Stufe: in-review

## Worum es geht

**Was:** Lokale Checks: YAML-Dateien in `.minimap/checks/`, die auf ein Skript oder auf weitere Checks zeigen. Die Workflow Runtime führt sie aus, Nutzer und Agenten starten sie von Hand. Dieser PR trägt Plan und Umsetzung.

**Schon gebaut:**
- Checkdefinitionen lesen und prüfen (01).
- Befehle und Skripte können ihren Exit-Code als Ergebnis liefern, für alle Workflows (02).
- Checks und Gruppen, auch verschachtelt, laufen als gewöhnliche Workflows, auch ohne Fenster: `checks.list`, `checks.inspect`, `checks.run`, `checks.cancel`, `checks.results` (04). Eine Freigabe gilt für genau diesen Inhalt von YAML-Datei und Skript; nur ein Mensch erteilt sie.
- Agenten lesen Läufe und Auslöser mit einem Aufruf: `workflows.list-runs`, `workflows.show-run`, `workflows.list-triggers` (10).
- ADR 0067: Checks als Kern-Erweiterung, angenommen (12).

- Checks starten von selbst bei neuen Pull Requests, sobald ein Mensch sie einschaltet (05).
- Der Pull Request zeigt die Checks dieses Rechners mit Zustand, Commit, Dauer und Ausgabe, auch am Handy. Pflicht-Checks aus dem Ziel-Branch sperren Freigabe und Merge in Minimap und nennen, was fehlt (06).
- Beendete Läufe **aller** Workflows bleiben 90 Tage, je Tag eine Datei, mit „Frühere Läufe“ im Fenster. Ein Prüfpunkt dauert damit auch bei 5.000 Läufen etwa 11 ms statt 1,2 s (07).
- Laufzeiten je Check über `checks.metrics` (07) und als Seite „Laufzeiten der Checks“ mit Zeitraum, Verlauf und Anteilen (08).

- Agenten bitten um eine Freigabe (`workflows.request-grant`, für alle Workflows). Der Nutzer sieht Grund, Rechte und Änderungen und entscheidet am Rechner oder, mit einer zweiten Bestätigung, am Handy (11). Am Handy braucht es das Recht „Freigaben und Terminaleingaben“.
- Agenten legen Checks an, ändern und entfernen sie: `checks.source`, `checks.save`, `checks.remove`, nur unter `.minimap/checks/` und nur mit gültigem Inhalt (09).

**Noch nicht:** Start bei jedem neuen Commit; wartet auf #372.

**Nutzen:** Ein Projekt kann seine Pull Requests prüfen, ohne auf eine CI zu warten oder eine zu haben.

**Vorhaben:** neben der Roadmap

## Entwurf der Oberfläche

Clickdummy mit erfundenen Daten, vor dem Bau abgenommen.

**Beim Pull Request**

![Checks beim Pull Request, Mergen gesperrt](https://raw.githubusercontent.com/MichaelKayos/Minimap/739f3531df64a591f47105c733d0c6e3e98119c5/checks-pull.png)

**Freigabe**

![Freigabe mit den Änderungen an YAML und Skript](https://raw.githubusercontent.com/MichaelKayos/Minimap/663886eef8586194ba88c76853a7587feeede80b/checks-freigabe.png)

**Laufzeiten**

![Laufzeiten je Check mit Verlauf](https://raw.githubusercontent.com/MichaelKayos/Minimap/ea411ba2780d19a6a4534c6d23aefa1858252517/checks-laufzeiten.png)

## Tickets

- `.scratch/checks/issues/` 01, 02, 04, 10, 12 · gebaut, in Prüfung
- `.scratch/checks/issues/05` · gebaut bis auf den Start bei neuen Commits (wartet auf #372): Eingeschaltete Checks starten bei `opened` und `ready-for-review` und prüfen genau diesen Commit in einem eigenen Worktree, der danach verschwindet
- `.scratch/checks/issues/` 03, 06 und 07 · gebaut, in Prüfung
- `.scratch/checks/issues/` 08 · gebaut, wartet auf Abnahme
- `.scratch/checks/issues/` 09 und 11 · gebaut, warten auf Abnahme

## Von Hand prüfen

- `.minimap/checks/lint.yaml` mit `run: <skript>.mjs` anlegen, unter **Workflows** den Check öffnen, freigeben und starten. Dieser Weg im Fenster ist noch nicht geprüft.
- Danach `minimap checks run --name=lint` und `minimap checks results --name=lint`.
- Unter **Workflows** in „Läufe“ auf „Frühere Läufe“ klicken und einen alten Lauf öffnen.
- Einen Agenten mit `workflows.request-grant` um die Freigabe eines Checks bitten lassen: einmal in der Inbox entscheiden, einmal am Handy.
- Im Editor eines Workflows an einem Skriptschritt „Exit-Code als Ergebnis“ einschalten.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-idee-lokale-checks-42e3448 -->

## Kommentare
