---
schema_version: 3
id: "pr-feature-ueberblick-behalten-503abc0"
title: "Überblick behalten: Stand, Roadmap und Erklärdokumente mit keep-overview"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T10:16:58.796Z"
blocked_by: []
arbeitsstand: null
branch: "feature/ueberblick-behalten"
base: "feature/diagramme-ein-layout-und-veraltete-belege"
worktree: ".claude/worktrees/feature-ueberblick-behalten"
created_at: "2026-12-24T10:16:58.796Z"
updated_at: "2026-12-24T10:16:58.796Z"
github: null
---

# Überblick behalten: Stand, Roadmap und Erklärdokumente mit keep-overview

`pr-feature-ueberblick-behalten-503abc0` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

Wer den Überblick verloren hat, bekommt ihn mit einer Frage zurück. `npm run ueberblick` berechnet, wo das Projekt steht, was neu ist und was auf den Nutzer wartet. Der Skill `keep-overview` erklärt es in einfachen Worten, stellt höchstens drei Fragen und hält die Antworten in einer Roadmap fest.

## Tickets

- `.scratch/projektkarte/issues/10-kommando-ueberblick.md`: offen
- `.scratch/projektkarte/issues/11-roadmap-und-themen.md`: offen
- `.scratch/projektkarte/issues/12-skill-keep-overview.md`: offen
- `.scratch/projektkarte/issues/13-roadmap-in-der-app.md`: neues Ticket, was in der App fehlt

## Änderungen

- `scripts/ueberblick/`, `scripts/dev/ueberblick.mjs`: das Kommando, nur lesend
- `docs/ueberblick/`: Einstieg, Roadmap (Entwurf, jedes Vorhaben ein Vorschlag), erstes Thema, Rückblick auf Woche 51
- `.claude/skills/keep-overview/`: der Skill
- Plan und Entscheidungen: `.scratch/projektkarte/specs/ueberblick-behalten.md`

Baut auf [PR 353](https://github.com/MichaelKayos/Minimap/pull/353) auf (`eli5` und dessen Bilder).

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Die Roadmap: Stimmen die Vorhaben, ihre Reihenfolge und ihr „Fertig, wenn“?

## Offen

- Kein Vorhaben der Roadmap ist entschieden. Das kann nur der Nutzer.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

## Kommentare
