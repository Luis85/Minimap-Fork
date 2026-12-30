---
schema_version: 3
id: "pr-feature-server-terminal-menue-cc547f2"
title: "Menü und mitlaufendes Protokoll im Terminal des Servers"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-30T18:48:56.665Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/server-terminal-menue"
base: "main"
worktree: ".claude/worktrees/feature-server-terminal-menue"
created_at: "2026-12-30T18:48:56.665Z"
updated_at: "2026-12-30T18:50:56.118Z"
github:
  number: 432
  url: "https://github.com/MichaelKayos/Minimap/pull/432"
  node_id: "PR_kwDOWAAyNc8AAAABboBKnA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "01cbe457755746233aa12823f649491f8c3b99df"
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
  additions: 1539
  deletions: 34
  changed_files: 31
  commits: 1
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:50:52Z"
  updated_at: "2026-12-30T18:50:55Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:50:56.118Z"
features:
  - "remote-control"
---

# Menü und mitlaufendes Protokoll im Terminal des Servers

`pr-feature-server-terminal-menue-cc547f2` · [#432](https://github.com/MichaelKayos/Minimap/pull/432) · Stufe: in-development

## Worum es geht

**Was:** Wer `minimap serve` im Terminal startet, bedient den Server dort über ein Menü statt über getippte Befehle. Ein Punkt darin zeigt das Protokoll, das von selbst weiterläuft.

**Nutzen:** Man sieht auf einen Blick, ob der Server erreichbar ist und ob es Warnungen gab, und muss sich keine Befehle merken. Für das Protokoll braucht es kein zweites Fenster.

**Outcome:** Annahme: Koppeln, Rechte ändern und Nachsehen, warum etwas hakt, gelingen am Server ohne Anleitung.

**Vorhaben:** Von unterwegs weiterarbeiten

```text
Minimap-Server · läuft seit 19:49:55
Remote Control: an · https://192.168.1.2:47832
Geräte: 1
Protokoll: Warnungen 1, Fehler 0

› 1  Protokoll live ansehen
  2  Gerät koppeln
  3  Geräte und Rechte
  4  Remote Control ausschalten
  5  Server beenden

↑ ↓ wählen · Enter öffnen · Ziffer wählt direkt · Esc zurück · Strg+C beendet den Server
```

```text
Protokoll · alle Meldungen · läuft mit
19:49:57  Info     app.start  version=0.1.0  platform=linux
19:50:00  Warnung  main-thread.blocked  ms=5116  during=store.read, git.status

↑ ↓ Bild ↑ Bild ↓ blättern · Ende läuft wieder mit · W nur Warnungen und Fehler · Esc zurück
```

## Tickets

- [482: Menü und mitlaufendes Protokoll im Terminal des Servers](https://github.com/MichaelKayos/Minimap/blob/feature/server-terminal-menue/.scratch/remote-control/issues/482-menue-im-terminal-des-servers.md)

## Von Hand prüfen

1. `npm run build`, dann `npm run serve -- --probe --folder <Projekt> --remote`.
2. „Protokoll live ansehen“ öffnen, blättern, mit Ende weiterlaufen lassen, mit W filtern.
3. Handy koppeln, ihm unter „Geräte und Rechte“ ein Recht geben und es entfernen.
4. „Server beenden“: Das Terminal ist danach wieder wie vorher.

## Offen

- Unter Windows und macOS noch nicht am echten Terminal ausprobiert.

## Änderungen

- Das Protokoll liest die CLI aus `main.log`; der Kern nennt mit „bereit“ nur den Ort. Über die Leitung zum Kern hielte ein angehaltenes Terminal den Server an.
- Eine Zugriffsfrage eines Agenten schließt das Menü und wird wie bisher zeilenweise beantwortet: Ein Tastendruck im Menü kann nie eine Stufe erteilen.
- Ausschalten, Entfernen, Zurücknehmen und Beenden fragen nach, „Nein“ ist vorgewählt.
- Die getippten Befehle bleiben für Terminals, die nur Zeilen können (`TERM=dumb`).
- Keine neue Abhängigkeit.

<details>
<summary>Für Reviewer</summary>

- `src/main/adapters/terminal-screen.ts`: Tasten, Zeichnen, Zurückstellen des Terminals
- `src/main/adapters/log-tail.ts`: folgt der Datei, auch über ihren Neubeginn
- `src/main/app/serve-menu.ts`, `serve-log.ts`: Menü und Protokollansicht
- `src/main/app/minimap-serve.ts`, `serve-questions.ts`: Anschluss; zwischen Rückfragen liest das Menü oder die Befehlszeile

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-server-terminal-menue-cc547f2 -->

## Kommentare
