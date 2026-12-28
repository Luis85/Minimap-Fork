---
schema_version: 3
id: "pr-feature-opentelemetry-4915f3a"
title: "OpenTelemetry: herausfinden, ob und wofür es Minimap nützt"
stage: "in-review"
claim:
  status: "claimed"
  since: "2026-12-27T19:45:01.570Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/opentelemetry"
base: "main"
worktree: ".claude/worktrees/feature-opentelemetry"
created_at: "2026-12-27T19:45:01.570Z"
updated_at: "2026-12-27T21:05:00.521Z"
github:
  number: 398
  url: "https://github.com/MichaelKayos/Minimap/pull/398"
  node_id: "PR_kwDOWAAyNc8AAAABaqxxiw"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-review"
  milestone: null
  head_sha: "32b981078b6326da1744679342524276763f5ffb"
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
    passing: 2
    failing: 0
    pending: 0
    skipped: 21
    failing_names: []
  additions: 353
  deletions: 0
  changed_files: 4
  commits: 3
  comments: 0
  closing_issues: []
  created_at: "2026-12-27T19:46:39Z"
  updated_at: "2026-12-27T21:04:56Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-27T21:05:00.521Z"
---

# OpenTelemetry: herausfinden, ob und wofür es Minimap nützt

`pr-feature-opentelemetry-4915f3a` · [#398](https://github.com/MichaelKayos/Minimap/pull/398) · Stufe: in-review

## Worum es geht

**Was:** Eine Research, ob der offene Standard OpenTelemetry zu Minimap passt: um Messwerte der Agenten zu empfangen, eigene Abläufe zu messen oder Daten auf Wunsch weiterzugeben. Gebaut wird noch nichts. Die erste Runde liegt vor.

**Entscheidung des Nutzers (27.12.2026):** zurückgestellt. Echten Mehrwert gäbe es vor allem bei Wartezeiten; Tokens, Kosten und Werkzeugfehler von Claude Code kennt Minimap schon.

**Nutzen:** Wir entscheiden mit Belegen statt aus dem Bauch und bauen nichts doppelt, was Kosten und Systemmonitor schon können.

**Outcome:** Der Nutzer kann entscheiden: bauen, kleiner anfangen, zurückstellen oder lassen. Annahme: OpenTelemetry könnte zeigen, woran ein Lauf hängt und was er kostet, wo heutige Quellen Lücken haben.

**Vorhaben:** neben der Roadmap

## Tickets

- `.scratch/opentelemetry/issues/01-nutzen-und-eignung.md` · im Nachprüfen

## Von Hand prüfen

nichts; der Nutzer hat entschieden.

## Offen

- Unbekannt: der Bedarf im Alltag, die Telemetrie von Antigravity (`agy`), der Speicherbedarf und wie vergleichbare Werkzeuge OpenTelemetry nutzen.
- Zu klären, falls Empfangen (K1) gewünscht ist: Gilt das Verbot der Konfiguration auch für Umgebungsvariablen in Sessions, die Minimap selbst startet?
- Bestehende Entscheidungen begrenzen den Spielraum: keine OpenTelemetry-Konfiguration in Claude Code (`kosten`), kein Netzwerkexport der Diagnose (`systemmonitor`).
- Die Zuordnung zum Epic „Integrations“ ist ein Vorschlag.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Neuer Bereich `.scratch/opentelemetry/` mit Spec, einem Research-Ticket und dem Ergebnis der ersten Runde (Vergleich K0 bis K3, Versuch mit Claude Code, Quellen); kein Code.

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

<!-- minimap-pr: pr-feature-opentelemetry-4915f3a -->

## Kommentare
