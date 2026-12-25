---
schema_version: 3
id: "pr-codex-whiteboards-0b0217f"
title: "Whiteboards: Bibliothek, Editor und Vorlagen"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-25T00:15:51.263Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "codex/whiteboards"
base: "main"
worktree: ".claude/worktrees/whiteboards"
created_at: "2026-12-15T11:14:48Z"
updated_at: "2026-12-25T07:37:57.862Z"
github:
  number: 79
  url: "https://github.com/MichaelKayos/Minimap/pull/79"
  node_id: "PR_kwDOWAAyNc8AAAABXDXv5Q"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "af49bad5cb536db6371f1fbde2dc00d87c3739d0"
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
    passing: 8
    failing: 2
    pending: 0
    skipped: 20
    failing_names:
      - "E2E (Linux) / Electron (2/2)"
      - "Entwurf grün"
  additions: 38716
  deletions: 743
  changed_files: 400
  commits: 100
  comments: 0
  closing_issues: []
  created_at: "2026-12-15T11:14:48Z"
  updated_at: "2026-12-25T07:04:23Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-25T07:37:57.862Z"
---

# Whiteboards: Bibliothek, Editor und Vorlagen

`pr-codex-whiteboards-0b0217f` · [#79](https://github.com/MichaelKayos/Minimap/pull/79) · Stufe: in-development

## Worum es geht

**Was:** Eine Bibliothek für Whiteboards mit Vorschau, Gruppen, Anheften und Vorlagen, dazu ein Editor mit Karten, Verbindungen und Zeichenwerkzeugen. Sie arbeitet mit denselben Dateien wie das schnelle Zeichnen über der App.

**Nutzen:** Was in einer Präsentation schnell hingezeichnet wurde, ist danach wiederzufinden und lässt sich ausarbeiten. Bisher öffnete man Whiteboards einzeln über eine Liste, ohne Vorschau und ohne Ordnung.

**Outcome:** Annahme: Skizzen werden weiterverwendet, statt nach dem Termin liegen zu bleiben. Zu erkennen daran, dass Boards über „Im Editor öffnen“ weitergehen und in Gruppen oder als Vorlage auftauchen.

![Whiteboard-Editor mit Karten, Strichen und der Leiste zur ausgewählten Karte](https://raw.githubusercontent.com/MichaelKayos/Minimap/6e4f1881c2ef592203f6e8b40b50924f80228a6c/pr-bild.png)

**Vorhaben:** neben der Roadmap

## Tickets

Alle 14 sind gebaut; Kriterien und Prüfspalte folgen nach grüner CI.

- `.scratch/whiteboards/issues/02-ribbon.md` bis `08-seitenleiste.md` · gebaut
- `.scratch/whiteboard-canvas/issues/01-bestand.md` bis `04-verknuepfungen.md` und `07-zeichenflaeche.md` · gebaut
- `.scratch/whiteboard-vorlagen/issues/01-verwalten.md` und `02-verwenden.md` · gebaut

## Von Hand prüfen

- Schnell zeichnen, währenddessen dieselbe Datei im Editor ändern, dann speichern: Beides bleibt erhalten.
- Whiteboard zwischen Projekt und Persönlich kopieren und verschieben, mit Bezügen auf Tickets, Dateien und Bilder.
- Striche im Editor mit der Tastatur wählen, bewegen und löschen (Werkzeug „Verschieben“).
- Bibliothek und Editor auf Englisch und im persönlichen Bereich.
- Dateivorschau einer `.canvas` und der Workflow-Editor.

## Offen

- Das Archiv kommt mit `whiteboards/10`, alle weiteren Tickets des Epics in eigenen Pull Requests.
- „Aufträge“ am Board kommen mit `whiteboard-canvas/06`.
- Zeichnet man schnell ein Board mit dem Pfad eines gelöschten, übernimmt es dessen Gruppe und Anheftung.
- Jede Änderung an Gruppen oder Anheftungen liest die Bibliothek ganz neu ein.
- Die Tastenliste der App nennt die Tasten des Editors noch nicht.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Plan mit Entscheidungen, Regeln und Grenzen: `.scratch/whiteboards/specs/gemeinsames-system.md`.
- Bibliothek, Vorlagen und Editor gehören zur abschaltbaren Kern-Erweiterung `canvas`, das schnelle Zeichnen bleibt im Kern.
- Ein Format und ein Dateimodul für beide: `src/shared/whiteboard/`, `src/main/whiteboards/`.
- Neuer Vertrag `whiteboardLibrary` in der Erweiterung; `whiteboards.save` nimmt die Grundlage mit und führt fremde Änderungen zusammen.
- Neue Boards liegen am Speicherort aus `ENVIRONMENT.md`; unter `.minimap/whiteboards/` stehen nur Index und Vorlagen. Verschoben wird nichts.
- Kopien, Übertragungen und Vorlagen nehmen die Bindung an eine Seite nie mit.
- Der Beitrag `boardEditor` einer Erweiterung öffnet Boards aus dem schnellen Zeichnen, ohne dass der Kern die Erweiterung importiert.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [ ] `npm run check:fast`
- [ ] E2E: lokal nur die drei Whiteboard- und Canvas-Specs (5 von 5); `--affected` nennt die ganze Stufe, die läuft in der CI
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-codex-whiteboards-0b0217f -->

## Übergaben
