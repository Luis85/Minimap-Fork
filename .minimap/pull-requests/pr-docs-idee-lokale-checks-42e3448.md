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
updated_at: "2026-12-30T14:02:42.201Z"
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
  head_sha: "c6311a432e163dd4ef1f5ec05dd8f00588f31f3d"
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
    passing: 34
    failing: 1
    pending: 0
    skipped: 4
    failing_names:
      - "Probe Entfernen (checks)"
  additions: 16712
  deletions: 394
  changed_files: 409
  commits: 55
  comments: 0
  closing_issues: []
  created_at: "2026-12-29T11:58:57Z"
  updated_at: "2026-12-30T14:02:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T14:02:42.201Z"
---

# Lokale Checks über die Workflow Runtime

`pr-docs-idee-lokale-checks-42e3448` · [#414](https://github.com/MichaelKayos/Minimap/pull/414) · Stufe: in-review

## Worum es geht

**Was:** Lokale Checks: YAML-Dateien in `.minimap/checks/`, die auf ein Skript oder auf weitere Checks zeigen oder einen Befehl nennen. Die Workflow Runtime führt sie aus, Nutzer und Agenten starten sie von Hand. Dieser PR trägt Plan und Umsetzung.

**Schon gebaut:**
- Checkdefinitionen lesen und prüfen (01).
- Befehle und Skripte können ihren Exit-Code als Ergebnis liefern, für alle Workflows (02).
- Checks und Gruppen, auch verschachtelt, laufen als gewöhnliche Workflows, auch ohne Fenster: `checks.list`, `checks.inspect`, `checks.run`, `checks.cancel`, `checks.results` (04). Eine Freigabe gilt für genau diesen Inhalt von YAML-Datei und Skript; nur ein Mensch erteilt sie.
- Agenten lesen Läufe und Auslöser mit einem Aufruf: `workflows.list-runs`, `workflows.show-run`, `workflows.list-triggers` (10).
- ADR 0068: Checks als Kern-Erweiterung, angenommen (12).

- Checks starten von selbst bei neuen Pull Requests, neuen Commits oder „Bereit zum Review“, sobald ein Mensch sie einschaltet. Ein neuer Commit beendet den Lauf zum alten (05).
- Der Pull Request zeigt die Checks dieses Rechners mit Zustand, Commit, Dauer und Ausgabe, auch am Handy. Pflicht-Checks aus dem Ziel-Branch sperren Freigabe und Merge in Minimap und nennen, was fehlt (06).
- Beendete Läufe **aller** Workflows bleiben 90 Tage, je Tag eine Datei, mit „Frühere Läufe“ im Fenster. Ein Prüfpunkt dauert damit auch bei 5.000 Läufen etwa 11 ms statt 1,2 s (07).
- Laufzeiten je Check über `checks.metrics` (07) und als Seite „Laufzeiten der Checks“ mit Zeitraum, Verlauf und Anteilen (08).

- Agenten bitten um eine Freigabe (`workflows.request-grant`, für alle Workflows). Der Nutzer sieht Grund, Rechte und Änderungen und entscheidet am Rechner oder, mit einer zweiten Bestätigung, am Handy (11). Am Handy braucht es das Recht „Freigaben und Terminaleingaben“.
- Agenten legen Checks an, ändern und entfernen sie: `checks.source`, `checks.save`, `checks.remove`, nur unter `.minimap/checks/` und nur mit gültigem Inhalt (09).

- Startet ein Agent einen Check aus seinem eigenen Worktree, prüft Minimap dort und nicht im Hauptordner (13).
- Am Handy zeigt „Einstellungen › Checks“ alle Checks des Projekts. Der Nutzer erteilt dort einem Agenten für eine Stunde Zugriff, prüft den Inhalt eines Checks und gibt ihn frei, schaltet den Start bei Pull Requests ein, wählt je Projekt die Ereignisse dafür und startet von Hand (14). Die Wahl ändert die YAML-Datei nicht. Was etwas erteilt, fragt ein zweites Mal und braucht das Recht „Freigaben und Terminaleingaben“; ohne es ist die Ansicht nur zu lesen.
- Jeder abgeschlossene Lauf hat genau ein Ergebnis, bestanden oder durchgefallen, und es ändert sich nicht mehr. Check-Workflows geben dafür einen Wert `passed` zurück; Exit-Code und Ausgabe sind Belege. Für einen Commit gilt das jüngste Ergebnis (15).
- Befehl statt Skript: `command: npm run lint` genügt, ohne eigene Datei (17). Fehlt das Programm im geprüften Ordner, ist der Check durchgefallen, und die Ausgabe nennt den Grund.
- Sichtprüfungen: Ein Check mit `confirm: <Text>` wartet auf einen Menschen, der am Handy oder am Rechner „Bestanden“ oder „Durchgefallen“ wählt. Agenten dürfen ihn anlegen, starten und lesen, aber nicht entscheiden (16).

**Baut auf #372 auf** und kann erst danach gemergt werden. Die Handyseite, in der Freigaben und Checks stehen, kommt von dort.

**Noch nicht gesehen:** ein echter Pull Request, der einen eingeschalteten Check startet. Das prüfen bisher nur Tests mit nachgestelltem GitHub (14).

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

**Checks am Handy einrichten** (14): Ein Agent bittet um Zugriff und legt den Check an, alles andere geschieht am Handy.

![Am Handy: Zugriff für einen Agenten erteilen](https://raw.githubusercontent.com/MichaelKayos/Minimap/aeb226f58b7a5aab44f535a2d1ad4637b4b6a500/1-zugriff.png)

![Am Handy: ein Check, dessen Inhalt noch nicht freigegeben ist](https://raw.githubusercontent.com/MichaelKayos/Minimap/79074f1f8066253449bb9dff77017e26b05bf43d/2-check.png)

![Am Handy: Inhalt des Checks prüfen und freigeben](https://raw.githubusercontent.com/MichaelKayos/Minimap/f13b5dd2e6dcfae4b60151216166464bfdb139b9/3-inhalt.png)

![Am Handy: Rückfrage vor dem Einschalten der Automatik](https://raw.githubusercontent.com/MichaelKayos/Minimap/6d896809dfaf4ed784fcb0c1b31a98d952bcb30d/4-automatik.png)

![Am Handy: die Checks des Projekts](https://raw.githubusercontent.com/MichaelKayos/Minimap/6bfcc8520513265d370d1053077d3595d295a3bb/5-liste.png)

![Am Handy: Rückfrage, wenn der Check auch bei neuen Commits starten soll](https://raw.githubusercontent.com/MichaelKayos/Minimap/77b62e06f84e94891b5f5cede708075b38f5c836/6-mehr.png)

![Am Handy: Der Check startet nur bei neuen Commits](https://raw.githubusercontent.com/MichaelKayos/Minimap/7ddf5a579aceeabee08b02a5978217ad5d480195/7-gewaehlt.png)

![Am Handy: eine Sichtprüfung wartet auf das Urteil eines Menschen](https://raw.githubusercontent.com/MichaelKayos/Minimap/7c0a5fa66f0a470dd20aed531e8af12c05bc14d0/8-zu-pruefen.png)

![Am Handy: Rückfrage, bevor das Urteil feststeht](https://raw.githubusercontent.com/MichaelKayos/Minimap/7cd9e2652c6b4d0b25549628f3f61da4fce88894/9-rueckfrage.png)

![Am Handy: das Ergebnis nach dem Urteil](https://raw.githubusercontent.com/MichaelKayos/Minimap/dfd17205f27d3350e64418915447d306bb36c598/10-ergebnis.png)

**Dabei gefunden und behoben:** Ein von einem Menschen oder Agenten gestarteter Check wartete auf jede offene Session in seinem Ordner, auch auf die des Agenten selbst. Skripte und Befehle bewusst gestarteter Workflows laufen jetzt daneben; Läufe aus Auslösern warten weiter (Nachtrag zu ADR 0024). Die drei Bilder „Am Handy: Bitte …“, „Änderung …“ und „zweite Bestätigung“ zeigen noch die Seite vor #372. Der Durchlauf ist jetzt ein fester E2E-Test mit offenen Sessions im Ordner.

## Tickets

- `.scratch/checks/issues/` 01, 02, 04, 10, 12 · gebaut, in Prüfung
- `.scratch/checks/issues/05` · gebaut, in Prüfung: Eingeschaltete Checks starten bei `opened`, `commit-pushed` und `ready-for-review` und prüfen genau diesen Commit in einem eigenen Worktree, der danach verschwindet
- `.scratch/checks/issues/` 03, 06 und 07 · gebaut, in Prüfung
- `.scratch/checks/issues/` 08 · gebaut, wartet auf Abnahme
- `.scratch/checks/issues/` 09, 11 und 13 · gebaut, warten auf Abnahme
- `.scratch/checks/issues/` 15, 16 und 17 · gebaut, in Prüfung: genau ein Ergebnis je Check, Sichtprüfungen, die nur ein Mensch entscheidet, und Befehle statt Skripten
- `.scratch/checks/issues/` 14 · gebaut; offen ist der Blick auf einen echten Pull Request, den ein eingeschalteter Check von selbst prüft

## Von Hand prüfen

- `.minimap/checks/lint.yaml` mit `run: <skript>.mjs` anlegen, unter **Workflows** den Check öffnen, freigeben und starten. Dieser Weg im Fenster ist noch nicht geprüft.
- Danach `minimap checks run --name=lint` und `minimap checks results --name=lint`.
- Unter **Workflows** in „Läufe“ auf „Frühere Läufe“ klicken und einen alten Lauf öffnen.
- Einen Agenten mit `workflows.request-grant` um die Freigabe eines Checks bitten lassen: einmal in der Inbox entscheiden, einmal am Handy.
- Am Handy unter **Einstellungen › Checks** einen Check einschalten, einen Pull Request öffnen und dort das Ergebnis ansehen.
- `.minimap/checks/lint.yaml` mit `command: npm run lint` anlegen, freigeben und starten.
- `.minimap/checks/sicht.yaml` mit `confirm: …` anlegen, am Handy freigeben, starten und entscheiden.
- Im Editor eines Workflows an einem Skriptschritt „Exit-Code als Ergebnis“ einschalten.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-docs-idee-lokale-checks-42e3448 -->

## Kommentare
