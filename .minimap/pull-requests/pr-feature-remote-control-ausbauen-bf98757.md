---
schema_version: 3
id: "pr-feature-remote-control-ausbauen-bf98757"
title: "Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-24T10:10:18.528Z"
blocked_by: []
arbeitsstand: null
branch: "feature/remote-control-ausbauen"
base: "main"
worktree: ".claude/worktrees/feature-remote-control-ausbauen"
created_at: "2026-12-24T10:10:18.528Z"
updated_at: "2026-12-24T10:10:18.528Z"
github: null
---

# Remote Control ausbauen: Sessions, Pull Requests und native Sessions vom Handy starten

`pr-feature-remote-control-ausbauen-bf98757` · noch nicht auf GitHub · Stufe: design

## Worum es geht

Remote Control zeigt auf dem Handy künftig alle laufenden Sessions und Pull Requests mit Details und startet native Sessions. Sessions, die nur lesbar sind, bekommen eine eigene Ansicht. Dieser Stand enthält den Clickdummy und den Plan, noch keinen App-Code.

## Tickets

- `.scratch/remote-control/issues/01-clickdummy.md` (wartet auf Annahme)

## Änderungen

- `.scratch/remote-control/specs/ausbau.md`: Anforderungen A1 bis A4 und sechs offene Vorschläge
- `.scratch/remote-control/prototype/ausbau/`: Clickdummy aus echten Komponenten der App

## Prüfung

- [x] Statischer Build, 2,5 MB von 4 MB
- [x] Typprüfung nur der Entwürfe. Die volle Prüfung mit `tsconfig.web.json` brach lokal am Speicher ab.
- [x] Sechs Abläufe automatisch durchgeklickt, Bilder bei 320, 390 und 1280 px
- [ ] `npm run check:fast`
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

`npm run clickdummy -- remote-control/ausbau`

## Offen

Die Vorschläge 1 bis 6 im Plan warten auf eine Entscheidung.

## Kommentare
