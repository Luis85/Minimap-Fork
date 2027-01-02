---
schema_version: 3
id: "pr-fix-claude-lauf-unbekannte-d6cd526"
title: "Chats mit Claude brechen bei Unbekanntem nicht mehr ab"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-30T16:03:02.007Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "fix/claude-lauf-unbekannte-ereignisse"
base: "main"
worktree: ".claude/worktrees/halt-372-proben"
created_at: "2026-12-30T16:03:02.007Z"
updated_at: "2026-12-30T18:42:43.556Z"
github:
  number: 431
  url: "https://github.com/MichaelKayos/Minimap/pull/431"
  node_id: "PR_kwDOWAAyNc8AAAABbn5GAA"
  state: "open"
  draft: false
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "dc243d610c1facc44cea983a75bfbf49094d8b5c"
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
    pending: 1
    skipped: 31
    failing_names: []
  additions: 431
  deletions: 49
  changed_files: 11
  commits: 5
  comments: 0
  closing_issues: []
  created_at: "2026-12-30T18:42:38Z"
  updated_at: "2026-12-30T18:42:41Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-30T18:42:43.556Z"
---

# Chats mit Claude brechen bei Unbekanntem nicht mehr ab

`pr-fix-claude-lauf-unbekannte-d6cd526` · [#431](https://github.com/MichaelKayos/Minimap/pull/431) · Stufe: in-review

## Worum es geht

**Was:** Ein Chat mit Claude bricht nicht mehr mitten in der Arbeit ab, wenn Claude etwas sendet, das Minimap nicht kennt, oder ein Werkzeug nennt, das der Chat nicht hat. Bricht ein Lauf doch noch ab, steht im Protokoll, woran.

**Nutzen:** Drei Aufträge am Server endeten zuletzt so, mit unklarem Ausgang und ohne Hinweis auf den Grund. Solche Läufe kommen jetzt eher zu Ende, und der nächste Abbruch lässt sich erklären.

**Outcome:** Keine Abbrüche mit den Gründen `stream` und `message` mehr im Protokoll des Servers. Ob das die drei Fälle trifft, ist eine Annahme: Ihre Ursache ist nicht bekannt.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/remote-control/issues/461-unbekanntes-ereignis-beendet-den-lauf.md` · gebaut, die Probe mit echtem Modell ist offen
- `.scratch/remote-control/issues/466-wahl-erst-nach-uebernehmen.md` · gebaut in #372, hier ein weiterer Dauertest

## Von Hand prüfen

nichts

## Offen

- Eine Probe mit echtem Modell nach einem Profilwechsel fehlt. Geprüft ist die echte CLI gegen einen Ersatz der API.
- Welche Stelle die drei Abbrüche am Server auslöste, zeigt erst das Protokoll dort.
- Bringt die Absage der CLI einmal einen anderen Wortlaut, bleibt der Ausgang wieder offen wie bisher.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- `fault.ts` (neu): Stelle und Art einer Ablehnung aus festen Listen, nie ein Inhalt oder der Name eines Werkzeugs
- `messages.ts`: Ein unbekannter Block fällt weg samt seinem Text; klingt sein Typ nach einem Werkzeug, endet der Lauf weiter
- `activities.ts`: Ein Werkzeug, das der Lauf nicht hat, darf nur mit der Absage der CLI enden („No such tool available“, `is_error`); jede andere Antwort lässt den Ausgang offen
- Unverändert: `Bash`, `Edit`, `Write`, andere ändernde Werkzeuge und Unteragenten, die der Lauf nicht hat, beenden ihn sofort; Rückfragen zu Werkzeugen beantwortet Minimap wie zuvor
- Beleg: Probe mit der echten CLI 2.1.358 gegen einen Ersatz der API, Ergebnis im Ticket

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- [x] Unit-Tests von Claude-Adapter und Sessions (1.102), Typen, ESLint der geänderten Dateien, fallow und `quality:change`, vor dem letzten Merge von `main`
- [x] Unabhängig gegengelesen, Befunde behoben
- [ ] `npm run check:push` und oxlint: hier nicht gelaufen (Speicher), prüft die CI
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unter „Offen“ begründet

</details>

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-fix-claude-lauf-unbekannte-d6cd526 -->

## Kommentare
