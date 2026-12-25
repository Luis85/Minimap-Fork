---
schema_version: 3
id: "pr-feature-idee-bis-backlog-6bbd493"
title: "Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-24T20:37:01.593Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/idee-bis-backlog"
base: "feature/zielarchitektur-umbau-tickets"
worktree: ".claude/worktrees/feature-idee-bis-backlog"
created_at: "2026-12-24T20:37:01.593Z"
updated_at: "2026-12-25T17:31:24.494Z"
github:
  number: 372
  url: "https://github.com/MichaelKayos/Minimap/pull/372"
  node_id: "PR_kwDOWAAyNc8AAAABZ7kN5w"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "c179830d496b4c6c1174e8670599b088fb2481bf"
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
    passing: 3
    failing: 0
    pending: 8
    skipped: 14
    failing_names: []
  additions: 16497
  deletions: 2386
  changed_files: 404
  commits: 57
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T20:39:29Z"
  updated_at: "2026-12-25T17:31:23Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-25T17:31:24.494Z"
---

# Vom Handy von der Idee zum Backlog, mit Bash in nativen Chats

`pr-feature-idee-bis-backlog-6bbd493` · [#372](https://github.com/MichaelKayos/Minimap/pull/372) · Stufe: in-development

## Worum es geht

**Was:** Die Handyseite öffnet mit einem dauerhaften Chat je Projekt. Daraus zweigt man Sessions und Ideen ab, klärt eine Idee mit dem Agenten zu einem Entwurf und verfolgt ihren Fortschritt im Backlog. Das Backlog beruht auf Git: Es liest die Pull Requests aus allen Branches, GitHub ergänzt CI, Reviews und Nummer. Jeder Pull Request hat einen Knopf in seine Session, und jede Session nennt ihren Pull Request. Was auf eine Antwort wartet, steht an den Reitern, von jeder Ansicht aus. Dazu dürfen native Chats, auch vom Handy begonnene, Befehle im Terminal ausführen, mit Rückfrage vor jedem neuen Befehl oder, wenn man es wählt, ganz ohne („Alles erlauben“). Der Chat am Handy zeigt, was der Agent gerade tut, und lässt beim Tippen den Verlauf im Blick.

**Nutzen:** Heute braucht der Weg von der Idee zum Pull Request den Rechner, und ein neuer Chat kann ohne Umstellen nur lesen. Danach beginnt beides unterwegs mit einem Satz.

**Outcome:** Annahme: Ideen landen am selben Tag als Draft-PR im Backlog, statt auf den nächsten Platz am Rechner zu warten.

```mermaid
flowchart LR
  H[Chat am Handy] --> A[Idee] --> B[Klären mit dem Agenten] --> C[Draft-PR] --> D[Autopilot baut] --> E[Backlog zeigt Fortschritt]
  E -- Frage --> B
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

- `.scratch/remote-control/issues/14-clickdummy-idee-bis-backlog.md` · Entwurf angenommen, Design-Review eingearbeitet
- `.scratch/remote-control/issues/16-bash-in-nativen-chats.md` · in der Prüfspalte
- `.scratch/remote-control/issues/17-composer-am-unteren-rand.md` · in der Prüfspalte
- `.scratch/remote-control/issues/18-zurueck-und-neuladen.md` · in der Prüfspalte
- `.scratch/remote-control/issues/19-backlog-nach-geschehen.md` · in der Prüfspalte
- `.scratch/remote-control/issues/20-idee-beginnt-gespraech.md` · in der Prüfspalte
- `.scratch/remote-control/issues/21-fragen-und-entwurf.md` · in der Prüfspalte
- `.scratch/remote-control/issues/22-draft-pr-anlegen.md` · in der Prüfspalte
- `.scratch/remote-control/issues/23-an-autopilot-geben.md` · in der Prüfspalte
- `.scratch/remote-control/issues/24-autopilot-findet-draft-pr.md` · in der Prüfspalte
- `.scratch/remote-control/issues/25-frage-des-autopiloten.md` · in der Prüfspalte
- `.scratch/remote-control/issues/26-backlog-leer-nach-neustart.md` · in der Prüfspalte
- `.scratch/remote-control/issues/27-alles-erlauben.md` · in der Prüfspalte
- `.scratch/remote-control/issues/28-chat-am-handy-politur.md` · in der Prüfspalte
- `.scratch/remote-control/issues/29-hauptchat.md` · in der Prüfspalte
- `.scratch/remote-control/issues/30-arbeitsordner-und-pr-session.md` · in der Prüfspalte
- `.scratch/remote-control/issues/31-backlog-abgleichen.md` · in der Prüfspalte
- `.scratch/remote-control/issues/32-backlog-aus-allen-branches.md` · in der Prüfspalte
- `.scratch/remote-control/issues/33-abgleichen-erst-git-dann-github.md` · in der Prüfspalte
- `.scratch/remote-control/issues/34-branches-ohne-pull-request.md` · in der Prüfspalte
- `.scratch/remote-control/issues/35-was-dich-braucht-ueberall-sehen.md` · in der Prüfspalte
- `.scratch/remote-control/issues/36-vom-stand-zur-arbeit-am-pull-request.md` · in der Prüfspalte
- `.scratch/remote-control/issues/37-ein-projekt-und-ein-weg-zurueck.md` · in der Prüfspalte

## Von Hand prüfen

- Seite öffnen, im Chat schreiben, Seite schließen, wieder öffnen: Das Gespräch geht weiter; mit „Abzweigen“ eine Session im geteilten Arbeitsordner beginnen
- An einem Pull Request ohne Worktree „Session starten“ wählen; danach steht dort „Zur Session“
- Im Backlog „Abgleichen“ wählen; auch in einem Projekt ohne GitHub stehen danach gepushte Pull Requests anderer Rechner da
- Vom Handy einen Chat beginnen, einen Befehl erlauben und „Für diese Session erlauben“ wählen
- „Alles erlauben“ wählen, den Agenten arbeiten lassen und am Eingabefeld auf „Erst fragen“ zurückstellen
- Eine Idee beschreiben, klären, als Draft-PR anlegen und übergeben; auf dem zweiten Rechner dieselbe Fassung mit eingeschaltetem Autopiloten
- Eine Frage des Autopiloten am Handy beantworten und „Weiter mit Autopilot“ wählen
- Eine wartende Anfrage beantworten und mit „Nächste“ weitergehen, auch zwischen den Chats zweier Projekte
- An einem Pull Request mit roten Prüfungen über „Prüfungen“ eine Session beginnen: Der Vorschlag steht im Eingabefeld
- Am iPhone in Safari: Text tippen, senden und die Tastatur schließen; Kopf und Verlauf bleiben im Bild

## Offen

- Anlegen, Übergabe und Anspruch sind gegen ein nachgestelltes GitHub geprüft, noch nicht gegen das echte
- Gibt es den Branch eines Pull Requests schon lokal, aber in keinem Worktree, lässt sich vom Handy keine Session dazu beginnen
- Nach einem Squash-Merge erkennt Git einen Pull Request nicht als erledigt; dann muss es der Datensatz auf main oder GitHub sagen
- Das Backlog holt nur vom Git-Server `origin`
- Hauptchat und daraus abgezweigte Sessions verweisen nicht aufeinander (Ticket 38, noch nicht eingeplant)
- Am Rechner steht der Hauptchat als Session „Minimap“, ohne eigenen Einstieg
- Draft-PRs aus Projekten mit Git-Hooks oder Signaturpflicht gehen nur am Rechner
- Der Dialog „Autopilot“ am Rechner zeigt übergebene Pull Requests noch nicht
- Fällt ein Autopilot-Rechner dauerhaft aus, löst man seinen Anspruch von Hand auf GitHub (Anleitung in `docs/remote-control.md`)
- Tastatur in Safari und VoiceOver sind nur nach Doku gebaut, nicht am Gerät geprüft
- `quality:change` lief nicht; Komplexität und CRAP misst erst der volle Lauf
- Der Skill `ready-for-orchestrator` setzt weiter das Label `autopilot`, das jetzt die Übergabe bedeutet

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Entscheidungen 1 bis 36 in `.scratch/remote-control/specs/idee-bis-pr.md`; ADR 0053, 0054 und 0055

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [x] `Entwurf grün` für `c12bd2d00` ([Lauf 51796341475](https://github.com/MichaelKayos/Minimap/actions/runs/51796341475)), mit den betroffenen E2E-Tests
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-idee-bis-backlog-6bbd493 -->

## Kommentare
