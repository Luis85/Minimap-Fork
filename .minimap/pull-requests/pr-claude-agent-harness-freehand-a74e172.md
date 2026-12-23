---
schema_version: 3
id: "pr-claude-agent-harness-freehand-a74e172"
title: "Epic Agent Harness mit Bereichen und Tickets"
stage: "in-development"
claim:
  status: "claimed"
  since: "2026-12-23T09:54:59.291Z"
collaborators: []
blocked_by: []
arbeitsstand: null
branch: "claude/agent-harness-freehand-b64312"
base: "main"
worktree: ".claude/worktrees/claude-agent-harness-freehand-b64312"
created_at: "2026-12-18T08:45:21Z"
updated_at: "2026-12-23T10:10:23.045Z"
github:
  number: 115
  url: "https://github.com/MichaelKayos/Minimap/pull/115"
  node_id: "PR_kwDOWAAyNc8AAAABX-TRSQ"
  state: "open"
  draft: true
  author: "Luis85"
  assignees:
    - "Luis85"
  labels:
    - "claimed"
    - "stage:in-development"
  milestone: null
  head_sha: "d2d97678609a9ac70d1f970c8370462489a2693e"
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
    passing: 1
    failing: 0
    pending: 1
    skipped: 6
    failing_names: []
  additions: 3502
  deletions: 31
  changed_files: 65
  commits: 24
  comments: 1
  closing_issues: []
  created_at: "2026-12-18T08:45:21Z"
  updated_at: "2026-12-23T10:10:22Z"
  closed_at: null
  merged_at: null
  merged_by: null
  synced_at: "2026-12-23T10:10:23.045Z"
---

# Epic Agent Harness mit Bereichen und Tickets

`pr-claude-agent-harness-freehand-a74e172` · [#115](https://github.com/MichaelKayos/Minimap/pull/115) · Stufe: in-development

## Worum es geht

Neues Epic **Agent Harness**: Minimap trägt den Harness der Agenten rund um die Schleifen der Anbieter, statt eine eigene zu bauen (Ausnahme Ollama, ADR 0029). Je Anliegen gibt es einen zuständigen Bereich statt eines eigenen Harness-Layers. Der PR enthält Grundsätze, Specs, Recherchen und Tickets, dazu als ersten Code die wählbare Session-Vorlage „Knapp“.

Grundlage ist eine Feature-Discovery-Recherche (ITER-01, Empfehlung: umformen, Zuversicht niedrig). Das Dossier liegt lokal unter `docs/research/` und ist nicht versioniert.

## Tickets

Baubar:

- `.scratch/workflows/issues/28-ein-ticket-anspruch-fuer-autopilot-und-workflow-ausloeser.md`: offen, Vorrang jetzt
- `.scratch/always-on-agents/issues/29-geheimnisse-in-der-fehlerausgabe-des-autopiloten.md`: offen
- `.scratch/security/issues/11-umgebung-gestarteter-sessions-zwei-lecks.md`: offen
- `.scratch/agent-inbox/issues/59-gemeinsame-funktion-fuer-zustellung-genau-einmal.md`: offen
- `.scratch/laufgrenzen/issues/05-zeitgrenze-fuer-autopilot-laeufe.md`: offen
- `.scratch/laufgrenzen/issues/04-zaehlprotokoll.md`: offen, nach laufgrenzen/05
- `.scratch/workflows/issues/27-gemeinsames-schema-fuer-bestaetigung.md`: offen, später, nach agent-inbox/59
- `.scratch/session-templates/issues/13-knappe-vorlage-fuer-eigene-setups.md`: gebaut; Kriterium 3 wartet auf harness-evaluation/02

Recherche und Prototyp, bereit: agents-actors-and-personas/49, agent-harness/08 (später), harness-evaluation/01 (später).

Erledigt: agent-harness/01, 02, 03, 04, 06 und 09, agentenwerkzeuge/01, laufgrenzen/01 und 03 (dort ein Kriterium offen). Nicht im Umfang: agent-harness/07 (`wontfix`).

Noch nicht baubar: agentenwerkzeuge/02 (Grilling), 03 und 04, laufgrenzen/02, harness-evaluation/02, native-agent-sessions/101, agent-inbox/58, agents-actors-and-personas/68, workflows/24.

## Änderungen

- `.scratch/agent-harness/`: Grundsätze H1 bis H8, Ebenen T/N/M/H, Zuständigkeit je Anliegen, Recherchen
- `.scratch/agentenwerkzeuge/`, `.scratch/laufgrenzen/`, `.scratch/harness-evaluation/`: neue Bereiche mit Specs, Tickets und dem Spike zu deklarativen Werkzeugen
- `.minimap/workflow.json`: Epic `agent-harness`
- `GLOSSARY.md`: Begriff „Harness“ (intern, nie in der Oberfläche)
- `src/shared/workflow/builtin-templates.ts` und `src/shared/i18n/{de,en}/workflow/settings.ts`: Vorlage „Knapp“ / „Concise“ für `ticket` und `bug-ticket`, nie Vorgabe; Tests in `tests/unit/shared/workflow/builtin-templates-knapp.test.ts`
- `main` eingemergt; Tickets mit doppelter Nummer umnummeriert: agent-inbox/51 und 52 zu 58 und 59, always-on-agents/18 zu 29, native-agent-sessions/57 zu 101

**Bezug zu #280 (Agenten-Zugriff, gemergt).** Damit nichts doppelt gebaut wird, hat jedes Anliegen einen Besitzer:

| Anliegen | Besitzer | Anderer Teil |
| --- | --- | --- |
| Werkzeuge in nativen Claude-Sessions, `--safe-mode` | agentenwerkzeuge/04 hier | #280 (agenten-zugriff/11) gibt `minimap` über `--mcp-config` und wartet auf 04: Spike 01 zeigt, dass `--safe-mode` den Server weglässt |
| Register der Werkzeuge | #280 (ADR 0034, Katalog der Agenten-API) für Minimaps eigene | agentenwerkzeuge/03 nur für gebaute und fremde |
| Recht eines Werkzeugs | agentenwerkzeuge/02 | rechnet mit der Stufe des Aufrufers aus #280 |
| Verhaltensmodell, H2 | agent-harness H2 hier | #280 schlägt in M4 eine Erweiterung vor, Entscheidung in aap/69 |
| Umgebung gestarteter Sessions | security/11 | #280 trägt `MINIMAP_AGENT_TOKEN`, `MINIMAP_CLIENT_TOKEN`, `MINIMAP_AGENT_DOOR` in `ENV_HANDOFFS` ein |
| Identität | aap/68 | `Caller` aus #280 ist ein gebauter Verbraucher |
| „Harness“ | dieser PR (das Ganze) | #280 nennt sein Modul `agents/thought` |

## Prüfung

- [ ] `npm run check:fast` (lokal nicht durchgelaufen: Arbeitsspeicher reichte nicht; Vorlagentests und oxlint auf den geänderten Dateien grün)
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Vorlage „Knapp“ im Vorlagendialog eines Tickets: wählbar und nicht vorgewählt

## Offen

- agents-actors-and-personas/49 steht auf `ready-for-agent`, obwohl der Vergleich in den Spike 70 übergegangen ist
- Umkehrbar: Specs, Tickets, ein Epic-Eintrag und eine zusätzliche Vorlage; auf dem Board erscheinen neue Bereiche unter dem neuen Epic

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Übergaben

## Kommentare auf GitHub

- 2026-12-19 · Luis85 · Hinweis aus dem Bereich `ollama-integration` (Draft-PR #126) für das Grilling agent-harness/01: ([Link](https://github.com/MichaelKayos/Minimap/pull/115#issuecomment-7862609261))
