---
schema_version: 3
id: "pr-fix-hauptchat-startet-am-server-6deaf57"
title: "Hauptchat: Eine Nachricht startet den Agenten auch am Server"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-31T18:18:15.493Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/hauptchat-startet-am-server"
base: "main"
worktree: ".claude/worktrees/fix-hauptchat-startet-am-server"
created_at: "2026-12-31T18:18:15.493Z"
updated_at: "2026-12-31T18:18:42.015Z"
github:
  number: 460
  url: "https://github.com/MichaelKayos/Minimap/pull/460"
  node_id: "PR_kwDOWAAyNc8AAAABb6QHog"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "24536bf3fa4d999a746af38e78cbe96fa0994e16"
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
    passing: 0
    failing: 0
    pending: 0
    skipped: 0
    failing_names: []
  additions: 2488
  deletions: 244
  changed_files: 64
  commits: 7
  comments: 0
  closing_issues: []
  created_at: "2026-12-31T18:18:39Z"
  updated_at: "2026-12-31T18:18:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-31T18:18:42.015Z"
---

# Hauptchat: Eine Nachricht startet den Agenten auch am Server

`pr-fix-hauptchat-startet-am-server-6deaf57` · [#460](https://github.com/MichaelKayos/Minimap/pull/460) · Stufe: in-development

## Worum es geht

**Was:** Eine Nachricht im Hauptchat startet den Agenten jetzt auch, wenn Minimap als Server ohne Fenster läuft. Nachrichten zwischen Agenten beginnen dort nicht von selbst: Der Chat zeigt „Wartet auf Start“, ein Tipp startet genau einen Lauf.

**Nutzen:** Bisher blieb am Server jede Nachricht im Hauptchat ohne Antwort und ohne Hinweis liegen.

**Outcome:** Wer vom Handy schreibt, bekommt eine Antwort oder sieht, warum noch keine kommt.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/504-hauptchat-am-server-startet-keinen-agenten.md` · gebaut, in Prüfung

## Von Hand prüfen

- Nach dem Merge und dem Update des Servers: vom Handy im Hauptchat schreiben. Das ist zugleich die erste Probe mit echtem Modell.
- Einen Agenten an einen anderen schreiben lassen: „Wartet auf Start“, ein Tipp startet einen Lauf.
- Notstopp auslösen, danach fortsetzen.

## Offen

- Mit echtem Modell und am echten Handy noch nicht geprobt; so mit dem Nutzer vereinbart.
- Nach einem Neustart des Servers wartet Liegendes wieder auf einen Tipp. Die Erlaubnis steht nur im Speicher.
- Der echte Grund, etwa ein fehlendes Konto, erscheint bei wartenden Aufträgen erst nach dem Tipp.
- Ein Auftrag des Nutzers, der nicht beginnen darf, hält den Ordner mit rund 180 Lesezugriffen je Minute wach, bis er beginnt oder verworfen wird.
- Das Recht zum Fortsetzen prüft nur der Eingang der Handyseite, nicht zusätzlich das innere Tor (`device-sessions/ways.ts`).

## Änderungen

<details>
<summary>Für Reviewer</summary>

- **Was ohne Fenster beginnt** (`agent-inbox/delivery-starts.ts`): nur, was gerade über den Weg des Nutzers gesendet oder angetippt wurde. Der Absender in der Datei genügt nicht. Das Journal bekommt keinen neuen Zustand, ältere Versionen lesen es weiter.
- **Mit Fenster** bleibt das Verhalten; das Senden liest den Chat dort zusätzlich selbst nach.
- **Ruhe am Server:** ohne Arbeit 8 statt 328 Lesezugriffe je Projekt und Minute, gezählt im Test. Das Senden weckt selbst und verlässt sich nicht auf die Meldung des Dateisystems.
- **Notstopp** am Handy gilt für alle Ordner und braucht „Sessions starten“. **Fortsetzen** braucht zusätzlich das Recht für Freigaben, damit ein Gerät nichts löst, was am Rechner angehalten wurde.
- **Gründe** stehen als kurzes Wort am Auftrag, „Nur lesen“ neben dem Empfänger. Unbekannte Gründe lassen eine ältere Seite nicht scheitern.
- E312 ist präzisiert: Der Mensch schaut auch dann zu, wenn er gerade vom Handy schreibt.
- In `src/main/app` ändert sich nur `minimap-agents-parts.ts`.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Betroffene Unit-Tests grün
- [x] `npm run quality:change`: kein sicherer neuer Befund
- [x] Zweimal unabhängig gegengelesen (unbeabsichtigte Starts, genau einmal, Rechte, Last), Funde behoben
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-hauptchat-startet-am-server-6deaf57 -->

## Kommentare
