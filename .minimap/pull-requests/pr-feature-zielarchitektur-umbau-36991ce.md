---
schema_version: 3
id: "pr-feature-zielarchitektur-umbau-36991ce"
title: "Zielarchitektur: der Umbau in Tickets"
stage: "refinement"
claim:
  status: "claimed"
  since: "2026-12-24T16:58:14.498Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "feature/zielarchitektur-umbau-tickets"
base: "feature/architektur-soll-ist"
worktree: ".claude/worktrees/feature-zielarchitektur-umbau-tickets"
created_at: "2026-12-24T16:58:14.498Z"
updated_at: "2026-12-24T17:34:37.147Z"
github:
  number: 369
  url: "https://github.com/MichaelKayos/Minimap/pull/369"
  node_id: "PR_kwDOWAAyNc8AAAABZ45iDA"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:refinement"
  milestone: null
  head_sha: "08bc362ec6cc20f4f87d9ece7572a59674f99a93"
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
  additions: 3840
  deletions: 113
  changed_files: 122
  commits: 21
  comments: 0
  closing_issues: []
  created_at: "2026-12-24T17:34:33Z"
  updated_at: "2026-12-24T17:34:36Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-24T17:34:37.147Z"
---

# Zielarchitektur: der Umbau in Tickets

`pr-feature-zielarchitektur-umbau-36991ce` · [#369](https://github.com/MichaelKayos/Minimap/pull/369) · Stufe: refinement

## Worum es geht

Der ganze Umbau zur Zielarchitektur (ein Kern, ein Operationskatalog, viele Gesichter) ist hier in Tickets geschnitten und steht zum Bau bereit. Der PR ändert keinen Code: Er bringt den Plan auf den geltenden Stand, die Berichte der zwei unabhängigen Prüfungen und 109 neue Tickets in den Bereichen, die sie ändern. Er baut auf PR #344 auf (Architektur: Soll und Ist), das Dokumentation bleibt.

Plan: `.scratch/architecture/specs/zielarchitektur.md`. Die vollständige Liste mit Status und Blockern steht dort im Abschnitt „Tickets des Umbaus“.

## Tickets

116 Tickets, alle offen: 55 `ready-for-agent`, 22 `ready-for-human`, 39 `needs-info`. Die Status sind die Einschätzung beim Schnitt, kein Urteil von `ready-for-orchestrator`. `needs-info` trägt jedes Ticket, dessen Umfang an einem Entwurf, einer Einordnung oder einer Entscheidung hängt, die ein Ticket davor erst liefert. Je Schritt des Plans, unter `.scratch/<bereich>/issues/`:

| Schritt | Tickets | Stand |
| --- | --- | --- |
| 1 Katalog als Rückgrat | `agenten-zugriff` 38 bis 42 (dazu 22 bis 30 aus PR #351) | 5 `ready-for-agent` |
| 2 Kern ohne Fenster mit Türen | `agenten-zugriff` 31 bis 37 | 7 `ready-for-agent` |
| 3 Aufrufermodell und Rückfrage | `agenten-zugriff` 43 bis 50 | 6 `ready-for-agent`, 2 `needs-info` |
| 4 Board im Katalog | `workflow-board` 67, 68, 70 bis 73 | 2 `ready-for-agent`, 1 `ready-for-human`, 3 `needs-info` |
| 5 Session-Kern | `sessions` 68 bis 75, `always-on-agents` 30 | 8 `ready-for-agent`, 1 `ready-for-human` |
| 6 Harness, Teile 1 und 2 | `agent-harness` 10 bis 19, `agents-actors-and-personas` 74 bis 78 | 10 `ready-for-agent`, 3 `ready-for-human`, 2 `needs-info` |
| 7 Einstellungen als Schicht | `app-rahmen` 116 bis 124, `erweiterungen` 52 | 7 `ready-for-agent`, 1 `ready-for-human`, 2 `needs-info` |
| 8 Harness, Teile 3 bis 7 | `workflow-board` 69, `agent-inbox` 60, `agents-actors-and-personas` 79 bis 84, `agent-providers` 43 bis 45, `agentenwerkzeuge` 05 bis 07 | 7 `ready-for-agent`, 3 `ready-for-human`, 4 `needs-info` |
| 9 Übrige Bereiche in den Katalog | `git` 07 bis 09, `dateien` 92 bis 94, `agent-inbox` 61 bis 63, `native-agent-sessions` 103 bis 105, `kosten` 20 bis 22, `design-studio` 29 bis 31, `always-on-agents` 31 bis 33, `erweiterungen` 53 bis 55, `mcp-server` 14 bis 16, `app-rahmen` 125 bis 127, `systemmonitor` 11 und 12 | 11 `ready-for-human`, 21 `needs-info` |
| 10 `core`-Sonderrechte abbauen | `erweiterungen` 56 bis 59 | 1 `ready-for-human`, 3 `needs-info` |
| 11 HTTP als Gesicht | `agenten-zugriff` 51 bis 53 | 1 `ready-for-human`, 2 `needs-info` |
| 12 Projekt-Kit | `geteilte-domaene` 09 bis 11 | 3 `ready-for-agent` |

**Erster Schritt:** PR #351 abschließen (`agenten-zugriff` 22 bis 30), dann Schritt 2 mit `agenten-zugriff/31` (ADR „Kern ohne Fenster mit lokaler Tür“) und `agenten-zugriff/32` (`minimap serve`). Die Schritte 2 bis 4 prüfen die Hypothese des Plans mit `workflow-board/68`; die ersten Bautickets der Schritte 5 bis 11 hängen daran (Stopp-Regel, E97). Ohne Blocker sofort baubar: `agenten-zugriff/31` und `37` und `geteilte-domaene/09`.

## Änderungen

- 109 neue Tickets im Format von `docs/agents/issue-tracker.md`, je mit `Plan:`, `**Anforderungen:**` und einer Zeile `Prüfung:` je Kriterium.
- `agenten-zugriff/31` bis `37` an den Plan angeglichen (A25, A26, E98) und auf `ready-for-agent` gesetzt; Hinweis im Kommentar von `agents-actors-and-personas/71`.
- Plan `.scratch/architecture/specs/zielarchitektur.md`: Anforderungen A1 bis A28 in geltender Fassung, Entscheidungen E1 bis E107, zwölf Schritte, Abschnitt „Tickets des Umbaus“.
- Prüfberichte `.scratch/architecture/research/plan-pruefung-2026-12-24.md` und `plan-pruefung-2-2026-12-24.md`.
- `docs/architecture.md`: Abschnitt „Zielarchitektur“ und sein Verlauf.

## Prüfung

- [ ] `npm run check:fast`: Exitcode 1. Typen bestanden; 575 Tests bestanden, 1 Zeitüberschreitung in `tests/unit/main/ipc/plugins/design-studio/studio-design-systems.test.ts` unter Last, allein wiederholt 11 von 11 bestanden. Der PR ändert nur Markdown.
- [ ] `node tests/e2e/run.mjs --affected`: nicht gelaufen, der PR ändert keinen Code.
- [ ] `npm run quality:change`: nicht gelaufen, der PR ändert keinen Code.
- [ ] `CI grün` auf dem letzten Commit
- [x] `npm run wertstrom:spur -- .scratch/architecture/specs/zielarchitektur.md`: 28 von 28 Anforderungen mit Ticket.
- [x] `node .claude/skills/target-architecture/drift.mjs`: Links im Abschnitt ok.

## Von Hand prüfen

nichts

## Offen

- **Gates:** G1 und G2 hat der Nutzer mit Grund übersprungen (E96). Für G3, G4 und G5 empfehlen zwei unabhängige Prüfungen „nicht erfüllt“; der Nutzer hat darüber noch nicht entschieden.
- **Nicht jeder Schritt ist baubar:** Die Schritte 10 (`core`-Sonderrechte) und 11 (HTTP) brauchen erst einen Entwurf (`erweiterungen/56`, `agenten-zugriff/51`). In Schritt 9 und im Rest von Schritt 4 wartet jedes Bauticket auf die Einordnung seines Bereichs durch den Nutzer. 39 Tickets stehen deshalb auf `needs-info`; die Statuszeile nennt je Ticket, worauf es wartet.
- **22 Tickets für den Nutzer** (`ready-for-human`): die Einordnung der Einträge des Fenstervertrags je Bereich und die offenen Entscheidungen des Plans (Schema des Agenten-Ordners, Regeln vor dem Prompt, erster Anbieter über API-Schlüssel, Autopilot je Ordner, Bedingungen der Hersteller, ADR für Werkzeuge mit Code).
- **Blocker außerhalb dieses PRs:** `agenten-zugriff` 22 bis 30 (PR #351), `agents-actors-and-personas` 69 bis 71, `studio-ecs/33` und `35`, `erweiterungen/38`.
- **Überschneidung mit bestehenden Tickets:** nur nach Titeln abgeglichen (`app-rahmen/50`, `84` bis `90`, `sessions/57` bis `62`, `agent-harness/03`, `04`: gebaut, Stufe `verify`), nicht Kriterium für Kriterium.
- **Vorschlag ohne Bestätigung:** „Wird das Terminal von `minimap serve` geschlossen, endet der Kern“ (A25) bestätigt oder ändert die Abnahme von `agenten-zugriff/33`.
- Die Beschreibung von PR #344 und die Erklärseite sind älter als dieser Stand.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

<!-- minimap-pr: pr-feature-zielarchitektur-umbau-36991ce -->

## Kommentare
