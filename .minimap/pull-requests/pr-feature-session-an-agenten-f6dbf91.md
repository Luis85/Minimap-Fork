---
schema_version: 3
id: "pr-feature-session-an-agenten-f6dbf91"
title: "Bestehende Sessions an einen Agenten hängen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T16:14:23.922Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/session-an-agenten"
base: "main"
worktree: ".claude/worktrees/feature-session-an-agenten"
created_at: "2026-12-31T16:14:23.922Z"
updated_at: "2026-12-31T16:16:15.284Z"
github:
  number: 458
  url: "https://github.com/MichaelKayos/Minimap/pull/458"
  node_id: "PR_kwDOWAAyNc8AAAABb4lYOA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "cdd05b99e22d59966efc474dd67e24cf75c87e84"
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
  additions: 1547
  deletions: 96
  changed_files: 80
  commits: 9
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T16:16:12Z"
  updated_at: "2026-12-31T16:16:14Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T16:16:15.284Z"
---

# Bestehende Sessions an einen Agenten hängen

`pr-feature-session-an-agenten-f6dbf91` · [#458](https://github.com/MichaelKayos/Minimap/pull/458) · Stufe: in-development

## Worum es geht

**Was:** Am Handy lassen sich bestehende Sessions an einen Agenten des Projekts hängen und wieder lösen: im Menü der Session mit einem Tipp, auf der Seite des Agenten mehrere auf einmal.

**Nutzen:** Laufende Arbeit findet sich beim zuständigen Agenten, ohne neu anzufangen. Bisher standen alle normalen Sessions unter „Ohne Zuordnung“.

**Outcome:** Der Nutzer sieht je Agent, woran gearbeitet wird.

![Am Handy: Menü einer Session, Auswahl des Agenten, danach steht der Agent an der Session](https://raw.githubusercontent.com/MichaelKayos/Minimap/145ca97bb80cc53fa2dda6a64a98359b4d60f694/a.png)

<details>
<summary>Weitere Bilder</summary>

![Am Handy: nach Agent gruppiert, Seite des Agenten, mehrere Sessions anhängen](https://raw.githubusercontent.com/MichaelKayos/Minimap/2aa074b3be86bc7e9f7251b7101c5ecf8299b4bc/b.png)

</details>

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/535-bestehende-session-an-einen-agenten-haengen.md` · gebaut, in Prüfung
- `.scratch/testarchitektur/issues/122-vorschlaege-im-markdown-editor-wackeln.md` · neu, nur festgehalten

## Von Hand prüfen

- Am Handy im Menü einer Session „An einen Agenten hängen“ wählen und einen Agenten antippen.
- Auf der Seite des Agenten „Bestehende Sessions anhängen“, mehrere wählen, eine wieder lösen.
- In der Übersicht nach Agent gruppieren.

## Offen

- Die Zuordnung ordnet nur: Der Agent bekommt keine Nachricht, und seine Anweisungen wirken in der Session nicht von selbst.
- Bekommt eine Session eine neue Kennung, etwa fortgesetzt in einem neuen Chat, beginnt sie ohne Agenten, wie bei Favorit und Gruppe.
- Gespeichert ist die Adresse des Agenten ohne Projekt. Wechselt eine Session das Projekt und gibt es dort dieselbe Adresse, gilt sie dort.
- Am Fenster gibt es die Zuordnung noch nicht, Agenten können sie über CLI und MCP noch nicht setzen (533).

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Gespeichert auf dem Rechner in `chat-list.json`, neben Favorit und Gruppe.
- Neue Operation `remote.assign-agent`, nur für gekoppelte Geräte, braucht das Recht „Zusatzrechte“. Alle Sessions eines Auftrags oder keine; hat eine schon einen anderen Agenten, ändert sich nichts und das Gerät erfährt den Grund.
- Der Rechner prüft Recht, Sichtbarkeit und Projekt jeder Session nach dem Lesen der Agenten noch einmal (`device-sessions/agent-sessions.ts`).
- Ein deaktivierter Agent behält seine Sessions, ein entfernter nicht (`resting` in `inbox-chats`).
- Die Handyseite ordnet nach der Kennung des Projekts, nie nach seinem Namen.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Betroffene Unit-Tests grün
- [x] `npm run quality:change`: kein neuer Befund
- [x] Einmal unabhängig gegengelesen (Rechte, Projektgrenze), Funde behoben
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-session-an-agenten-f6dbf91 -->

## Kommentare
