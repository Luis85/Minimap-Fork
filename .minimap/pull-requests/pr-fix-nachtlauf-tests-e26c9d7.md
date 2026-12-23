---
schema_version: 3
id: "pr-fix-nachtlauf-tests-e26c9d7"
title: "Nachtlauf: veraltete und wackelnde Tests korrigieren"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T16:02:37.939Z"
blocked_by: []
arbeitsstand: null
branch: "fix/nachtlauf-tests"
base: "main"
worktree: ".claude/worktrees/feature-teststufen"
created_at: "2026-12-23T16:02:37.939Z"
updated_at: "2026-12-23T16:02:37.939Z"
github: null
---

# Nachtlauf: veraltete und wackelnde Tests korrigieren

`pr-fix-nachtlauf-tests-e26c9d7` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

Korrigiert Tests, die den Nachtlauf rot machen oder in der CI wackeln. Nur Tests und Beispieldaten, kein Code der App. Die Korrekturen kommen vorab aus #340, weil sie erst auf `main` im Nachtlauf wirken.

## Tickets

Die Tickets liegen auf dem Zweig von #340.

- `testarchitektur/97`: gebaut
- `testarchitektur/98`: Korrekturen gebaut, drei Nachtläufe zum Nachweis offen
- `testarchitektur/93`: Test angepasst, Ursache vermutet

## Änderungen

- `ReviewHandoff.test.ts`: wartet auf die Übergabe. Die Prüfsumme des Dokuments rechnet außerhalb der Microtasks, `flushPromises` wartet darauf nicht.
- `shell-uebersteht-das-neuladen.e2e.mjs`: wartet am Ende auf die neue Shell. Sonst traf das `^C` des Aufräumens unter Windows eine Shell, die noch startete.
- `native-overview.web.mjs`, `smoke.web.mjs`: suchten Bedienelemente, die mit cli-aufrufe/10, app-rahmen/92 und app-rahmen/93 entfallen sind.
- `native-chat.web.mjs`: wartet, bis der Verlauf am Ende und nach Pos1 am Anfang steht.

## Prüfung

- [x] `ReviewHandoff.test.ts`: 200 von 200 Durchgängen, auf dem aktuellen `main` 14 von 14 Tests
- [x] Shell-Journey unter Windows: vorher 4 von 6 Durchgängen rot, danach 10 von 10 grün (Stand vor dem letzten `main`)
- [x] Geänderte Browserfälle auf dem aktuellen `main` in Chromium: 5 von 5
- [ ] `CI grün` auf dem letzten Commit

## Von Hand prüfen

nichts

## Offen

- Windows, macOS und der Rauchtest im Browser laufen erst im Nachtlauf.
- Browserfälle in Chromium und WebKit je fünfmal wiederholt: 47 von 50 grün. Drei Durchgänge von `native-chat` scheiterten auf dem ausgelasteten Rechner beim Laden der Seite.

## Kommentare
