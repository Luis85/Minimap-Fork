---
schema_version: 3
id: "pr-feature-app-rahmen-als-huelle-6344940"
title: "App-Rahmen als reine Hülle: Regionen, Ansichten und Beiträge über die Plugin-API"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T10:07:28.115Z"
blocked_by: []
arbeitsstand: null
branch: "feature/app-rahmen-als-huelle"
base: "main"
worktree: ".claude/worktrees/feature-app-rahmen-als-huelle"
created_at: "2026-12-24T10:07:28.115Z"
updated_at: "2026-12-24T10:07:28.115Z"
github: null
---

# App-Rahmen als reine Hülle: Regionen, Ansichten und Beiträge über die Plugin-API

`pr-feature-app-rahmen-als-huelle-6344940` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Der Rahmen der Oberfläche kennt heute seine Fachbereiche: `components/frame/` importiert 46 Komponenten anderer Bereiche, und Sessions, Board, Explorer, Einstellungen und Kosten umgehen die Plugin-API. Ziel ist ein Rahmen, der nur Regionen und Register kennt; die Kernbereiche melden sich als feste Kern-Erweiterungen an, und eine Erweiterung kann eine Ansicht je Typ ersetzen. Dieser PR hält in der Stufe `design` den Plan dazu; Code ändert er noch nicht.

## Tickets

- noch keine; der Schnitt folgt nach G5 (Stufen 0 bis 7 im Plan)

## Änderungen

- Plan `.scratch/oberflaechen-architektur/specs/app-rahmen-als-huelle.md`: Befund mit Zahlen, Anforderungen A1 bis A12, Entwurf, Entscheidungen 1 bis 5, Stufen, Gates
- `.scratch/oberflaechen-architektur/spec.md`: Plan gelistet

## Prüfung

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- nichts

## Offen

- Erster Schritt: Profil (`komplex`) und Einstieg (`loesung`) bestätigen, dann `review-plan` für G1 bis G3 und der Architektur-Review für G5
- G1 bis G5 offen; ein ADR zu den Entscheidungen 1 und 2 steht aus
- Stufe 1 wartet auf #277; #305 und #289 berühren dieselben Listen

## Kommentare
