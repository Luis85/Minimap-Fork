---
schema_version: 3
id: "pr-claude-mehrere-konten-b9ebbe-d0c161f"
title: "Mehrere Konten: Recherche, Entwurf und Tickets"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T09:50:38.068Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/mehrere-konten-b9ebbe"
base: "main"
worktree: ".claude/worktrees/claude-mehrere-konten-b9ebbe"
created_at: "2026-12-20T06:22:10Z"
updated_at: "2026-12-23T10:18:08.987Z"
github:
  number: 267
  url: "https://github.com/MichaelKayos/Minimap/pull/267"
  node_id: "PR_kwDOWAAyNc8AAAABYZ8Meg"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "e828d7da688783b754f15202a837b20fbdb05a39"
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
    passing: 21
    failing: 0
    pending: 0
    skipped: 18
    failing_names: []
  additions: 2010
  deletions: 9
  changed_files: 30
  commits: 6
  comments: 0
  closing_issues: []
  created_at: "2026-12-20T06:22:10Z"
  updated_at: "2026-12-23T10:18:08Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T10:18:08.987Z"
---

# Mehrere Konten: Recherche, Entwurf und Tickets

`pr-claude-mehrere-konten-b9ebbe-d0c161f` · [#267](https://github.com/MichaelKayos/Minimap/pull/267) · Stufe: in-development

## Worum es geht

Minimap soll mehrere Konten eines Anbieters verwalten und nutzen, etwa drei Claude-Abos, ein Codex-Konto und Ollama. Jedes Claude-Konto ist ein eigener Konfigurationsordner. Minimap wechselt nie selbst das Konto, rechnet Kontingente nicht zusammen und lässt die Anmeldedaten beim Anbieter ([ADR 0037](docs/adr/0037-konten-als-eigene-konfigurationsordner.md)). Der PR enthält Entwurf und Umsetzung.

## Tickets

Alle unter `.scratch/mehrere-konten/issues/`.

- 01 Sessions je Konfigurationsordner lesen (Recherche): erledigt
- 05 Clickdummy Kontenliste und Kontowahl: abgenommen
- 02 Kontenregister: offen, Welle 1
- 04 Start im gewählten Konto mit Zugangsprüfung: offen, Welle 2
- 03 Sessions aller Konten lesen und unterscheiden: offen, Welle 3
- 06 Einstellungen › Konten: offen, Welle 3
- 09 Kontingent je Konto: offen, Welle 3
- 07 Anmelden und Abmelden im Terminal: offen, Welle 4
- 08 Kontowahl im Startdialog und Standardkonto: offen, Welle 4
- 10 Limit erreicht: offen, Welle 4
- 11 Codex-Zugänge in der Kontenliste: offen, Welle 4
- 14 Kontoname an der Session: offen, Welle 4 (aus 03 herausgelöst)
- 12 Mehrere Codex-Konten: Grilling mit dem Nutzer
- 13 Abnahme mit echten Konten: durch den Nutzer

## Änderungen

- Recherche mit Primärquellen, Entwurf mit den Entscheidungen Q1 bis Q20, R1 bis R4 und C1 bis C4: `.scratch/mehrere-konten/`
- Entwurf und Tickets am 23. Dezember 2026 mit dem Code nach dem Merge von main abgeglichen: D1 bis D11 in `.scratch/mehrere-konten/specs/konten.md`
- ADR 0037 und die Begriffe Konfigurationsordner, Standardkonto und Kontozustand in `GLOSSARY.md`
- Noch kein Produktcode

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Ticket 13: Abnahme mit echten Konten unter Windows und macOS

## Offen

- Beim Anbieter: Sind mehrere private Claude-Abos derselben Person nur für mehr Kontingent zulässig? Fällt die Anzeige des Abo-Kontingents unter die Klausel zum Agent SDK? Minimap bleibt neutral.
- Ob die Chat-Anmeldung von Codex bleibt, klärt Ticket 12.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare

- 2026-12-23 · Luis85 · Fortgesetzt: in-development, Ticket 03 fertig bauen (Sessions aller Konten), Blocker: keine, Rückmeldung: noch nicht
- 2026-12-23 · Luis85 · `check:fast` nach dem Merge von main (`cbf089ad8`) rot: 31.599 Tests bestanden, einer lief unter Last in die Zeitgrenze und besteht allein; `code-doku.test.ts` und die Typprüfung von `scripts/` scheiterten, weil `typedoc` lokal fehlte; oxlint abgebrochen, allein ohne Befund. Die Typprüfungen von Hauptprozess und Oberfläche brachen lokal wegen des Speichers ab, ihr Ergebnis kommt aus der CI.
- 2026-12-23 · Luis85 · Auftrag: alle offenen Tickets bauen, CI grün, danach mergen. CI auf `3abd3101d` (mit main) grün, auch die beiden Typprüfungen.
