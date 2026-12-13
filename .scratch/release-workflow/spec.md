---
title: "Release-Workflow"
description: "Ein Tag baut Minimap für macOS, Windows und Linux auf GitHub Actions und legt die Pakete samt Update-Feed als Release-Entwurf ab."
epic: "releasing-and-publishing"
---

# Release-Workflow

Wie aus einem Stand ein veröffentlichtes GitHub-Release wird. Heute baut jeder lokal mit `--publish never`; es gibt keine Tags und keine Releases. Das Feature [Updates](../updates/spec.md) braucht die Pakete und den Update-Feed (`latest*.yml`, Blockmaps) an jedem Release.

## Gesetzt (aus dem Grilling von Updates, 2026-12-12)

- Ein GitHub-Actions-Workflow startet bei einem Tag `v*`, baut macOS, Windows und Linux parallel und lädt Pakete, `latest*.yml` und Blockmaps als **Entwurf** eines Releases hoch. Veröffentlicht wird von Hand; ein öffentliches Release ist eine eigene Entscheidung.
- Der Workflow bricht ab, wenn Tag und Version in `package.json` nicht übereinstimmen.
- Nur Pakete aus diesem Workflow haben den Updater an (Kennung beim Bauen, `updates/02`).
- Volle Releases sind der Kanal für alle; Vorabversionen nur mit Einstellung. Das erste öffentliche Release erscheint als volles Release mit „Early Access“ im Titel.
- Ziele: Windows NSIS pro Benutzer, macOS `.zip` (ad hoc signiert), Linux AppImage ([ADR 0020](../../docs/adr/0020-selbst-aktualisieren-mit-electron-updater.md)).

## Offen

Im Grilling [01](issues/01-grilling-release-workflow.md).

## Tickets

[issues/](issues/)
