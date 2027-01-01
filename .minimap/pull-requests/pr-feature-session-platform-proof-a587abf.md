---
schema_version: 3
id: "pr-feature-session-platform-proof-a587abf"
title: "Alte Terminalprozesse auf macOS und Windows anhand ihrer Startzeit prüfen"
stage: "in-review"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-01T20:10:43.253Z"
blocked_by: []
arbeitsstand: null
branch: "feature/session-platform-proof"
base: "feature/session-dienst"
worktree: "."
created_at: "2027-01-01T20:10:43.253Z"
updated_at: "2027-01-01T20:10:43.253Z"
github: null
---

# Alte Terminalprozesse auf macOS und Windows anhand ihrer Startzeit prüfen

`pr-feature-session-platform-proof-a587abf` · noch nicht auf GitHub · Stufe: in-review

## Worum es geht

**Was** – Der Prozessadapter vergleicht PID und Startzeit auch auf macOS und Windows. Der Windows-Helfer meldet spät verfügbare Prozessnummern nach.

**Nutzen** – Ein laufendes Terminal lässt sich gezielt beenden. Ein neuer Prozess unter derselben Nummer bleibt unangetastet.

**Outcome** – Eine zweite Nutzerentscheidung ist für das harte Ende erforderlich. Ohne Startbeleg bleibt die Rückfrage im zuständigen Fenster.

**Vorhaben** – neben der Roadmap

## Tickets

[sessions/108](.scratch/sessions/issues/108-fortsetzen-anhalten-und-klaeren-im-session-dienst.md) als Nachtrag zu #30. Registerformat 1 bleibt erhalten.

## Von Hand prüfen

Auf macOS und Windows den Plattformtest mit echtem Kindprozess ausführen. Beim alten Terminal die sanfte Anfrage zuerst ablehnen und danach den harten Stopp getrennt prüfen.

## Prüfung

Regressionstest, gezielte Tests, unabhängige Gegenprüfung und `check:push`. Die CI prüft den gemeinsamen Stand.

<!-- minimap-pr: pr-feature-session-platform-proof-a587abf -->
