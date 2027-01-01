---
schema_version: 3
id: "pr-feature-session-native-clarify-8cf724e"
title: "Unklare native Chats nach Kernabsturz nur im Fenster freigeben"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T20:07:15.548Z"
blocked_by: []
arbeitsstand: null
branch: "feature/session-native-clarify"
base: "feature/session-dienst"
worktree: "."
created_at: "2027-01-01T20:07:15.548Z"
updated_at: "2027-01-01T20:07:15.548Z"
github: null
---

# Unklare native Chats nach Kernabsturz nur im Fenster freigeben

`pr-feature-session-native-clarify-8cf724e` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was** – Eine beendete oder wiedervergebene Kern-PID gibt einen unterbrochenen nativen Lauf nicht mehr frei.

**Nutzen** – Ein überlebender Agent kann noch schreiben. Das zuständige Fenster warnt vor zwei gleichzeitigen Schreibern.

**Outcome** – Ohne Bestätigung bleibt die Session gesperrt. Ein nachweislich ruhender Chat öffnet ohne Nachfrage.

**Vorhaben** – neben der Roadmap

## Tickets

[sessions/108](.scratch/sessions/issues/108-fortsetzen-anhalten-und-klaeren-im-session-dienst.md) als Nachtrag zu #30. Registerformat 1 bleibt erhalten.

## Von Hand prüfen

Einen laufenden nativen Chat nach Kernabsturz öffnen. Erst ablehnen und den gesperrten Zustand prüfen, dann im zuständigen Fenster bestätigen. Einen ruhenden Chat zum Vergleich öffnen.

## Prüfung

Regressionstest, gezielte Tests, unabhängige Gegenprüfung und `check:push`. Die CI prüft den gemeinsamen Stand.

<!-- minimap-pr: pr-feature-session-native-clarify-8cf724e -->
