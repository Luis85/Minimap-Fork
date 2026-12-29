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
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/docs-backlog-pflege"
created_at: "2026-12-29T11:58:52.888Z"
updated_at: "2026-12-29T23:25:19.831Z"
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
  head_sha: "02d68ef34c2bc114fa6455e478d922b8a4a7ec76"
  head_repository: "MichaelKayos/Minimap"
  cross_repository: false
  maintainer_can_modify: false
  mergeable: "unknown"
  merge_state: "unknown"
  auto_merge: false
  review_decision: null
  review_requests: []
  reviews: []
  checks:
    passing: 35
    failing: 0
    pending: 0
    skipped: 13
    failing_names: []
  additions: 12182
  deletions: 373
  changed_files: 318
  commits: 41
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-29T23:25:18Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-29T23:25:19.831Z"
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
- ADR 0068: Checks als Kern-Erweiterung, angenommen (12).

- Checks starten von selbst bei neuen Pull Requests, sobald ein Mensch sie einschaltet (05).
- Der Pull Request zeigt die Checks dieses Rechners mit Zustand, Commit, Dauer und Ausgabe, auch am Handy. Pflicht-Checks aus dem Ziel-Branch sperren Freigabe und Merge in Minimap und nennen, was fehlt (06).
- Beendete Läufe **aller** Workflows bleiben 90 Tage, je Tag eine Datei, mit „Frühere Läufe“ im Fenster. Ein Prüfpunkt dauert damit auch bei 5.000 Läufen etwa 11 ms statt 1,2 s (07).
- Laufzeiten je Check über `checks.metrics` (07) und als Seite „Laufzeiten der Checks“ mit Zeitraum, Verlauf und Anteilen (08).

- Agenten bitten um eine Freigabe (`workflows.request-grant`, für alle Workflows). Der Nutzer sieht Grund, Rechte und Änderungen und entscheidet am Rechner oder, mit einer zweiten Bestätigung, am Handy (11). Am Handy braucht es das Recht „Freigaben und Terminaleingaben“.
- Agenten legen Checks an, ändern und entfernen sie: `checks.source`, `checks.save`, `checks.remove`, nur unter `.minimap/checks/` und nur mit gültigem Inhalt (09).

**Baut auf #372 auf** und kann erst danach gemergt werden. Die Handyseite, in der Freigaben und Checks stehen, kommt von dort.

**Noch nicht:** Start bei jedem neuen Commit (05), Checks im Worktree des Agenten (13), Ansicht „Einstellungen › Checks“ am Handy (14).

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

## Aus der gebauten App

Ein automatischer Durchlauf in einer getrennten Testinstanz mit erfundenen Daten: Ein Agent legt einen Check an und bittet um Freigabe, der Rechner gibt frei, der Check besteht. Dann ändert sich das Skript, der Agent bittet erneut, das Handy gibt frei, der Check besteht wieder.

![Am Rechner: Bitte um Freigabe mit Rechten und Inhalt](https://raw.githubusercontent.com/MichaelKayos/Minimap/53272af0e045929902d32e71355b0464f6ffbd20/1-rechner-bitte.png)

![Am Handy: Bitte um Freigabe über den Sessions](https://raw.githubusercontent.com/MichaelKayos/Minimap/632d7d86b94bd6f1bae5937bb49aced2524cfc7c/3-handy-liste.png)

![Am Handy: Änderung am Skript prüfen](https://raw.githubusercontent.com/MichaelKayos/Minimap/430dabdd0ad50f89fe843e3bf85189ef9384382c/4-handy-pruefen.png)

![Am Handy: zweite Bestätigung](https://raw.githubusercontent.com/MichaelKayos/Minimap/0494589b538d2e1eca2e5cf6a8b1d7f0752391ee/5-handy-nachfrage.png)

**Dabei gefunden und behoben:** Ein von einem Menschen oder Agenten gestarteter Check wartete auf jede offene Session in seinem Ordner, auch auf die des Agenten selbst. Skripte und Befehle bewusst gestarteter Workflows laufen jetzt daneben; Läufe aus Auslösern warten weiter (Nachtrag zu ADR 0024). Die Bilder vom Handy zeigen noch die Seite vor #372. Der Durchlauf ist jetzt ein fester E2E-Test mit offenen Sessions im Ordner.

## Tickets

- `.scratch/checks/issues/` 01, 02, 04, 10, 12 · gebaut, in Prüfung
- `.scratch/checks/issues/05` · gebaut bis auf den Start bei neuen Commits (jetzt möglich): Eingeschaltete Checks starten bei `opened` und `ready-for-review` und prüfen genau diesen Commit in einem eigenen Worktree, der danach verschwindet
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
