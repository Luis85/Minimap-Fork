---
schema_version: 3
id: "pr-feature-idea-skill-2c05f70"
title: "/idea startet Ideation und Grilling mit laufend aktualisiertem PR"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-22T16:49:48.779Z"
blocked_by: []
arbeitsstand: null
branch: "feature/idea-skill"
base: "main"
worktree: ".claude/worktrees/feature-idea-skill"
created_at: "2026-12-22T16:49:48.779Z"
updated_at: "2026-12-22T16:49:48.779Z"
github: null
---

# /idea startet Ideation und Grilling mit laufend aktualisiertem PR

`pr-feature-idea-skill-2c05f70` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

Mit `/idea` beginnt eine Ideensession direkt in Claude oder über das Minimap-Menü. Der Skill legt früh einen lokalen PR an und fragt vor der Veröffentlichung als GitHub-Draft. Während Ideation und Grilling hält er Ergebnisse, Entscheidungen und offene Fragen nach jeder Antwort fest.

## Tickets

Kein separates Ticket.

## Änderungen

- `.claude/skills/idea/SKILL.md` führt durch beide Interviews, PR-Pflege und Übergabe.
- `.minimap/templates/idea.md` startet den Skill mit optionalen Dateiverweisen.

## Prüfung

- Skill-Validierung und Formatierung erfolgreich.
- Vorlagenparser mit und ohne Dateiverweise geprüft.
- Lokaler PR-Datensatz behält Gesprächsergebnisse beim Wechsel zu `design`.

## Von Hand prüfen

`/idea` mit einer Idee starten, lokal bleiben und eine Frage beantworten. Im PR sollte die Antwort die offene Frage ablösen.

## Offen

Das vollständige Interview mit laufender GitHub-Synchronisierung wurde nicht live getestet.

## Kommentare
