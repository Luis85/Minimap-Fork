# 07: Verweise einfügen und prüfen

**What to build:** Der Editor fügt Verweise auf Dateien, Werkzeuge und Workflows als normalen Text ein und meldet fehlende Ziele.

**Type:** task

**Blocked by:** 06

**Status:** needs-triage

Plan: [Spezifikation](../spec.md) · D3, D20

## Abnahmekriterien

- [ ] „Verweis einfügen“ sucht in Dateien, Werkzeugen und Workflows und setzt den Verweis an die Schreibmarke.
  - Prüfung: standard · je Art ein Verweis · studio
- [ ] Der eingefügte Text ist gewöhnliches Markdown ohne Zeichen, die nur Minimap versteht.
  - Prüfung: review · Skill in Claude Code und Codex lesbar · manual
- [ ] Ein Verweis auf einen Workflow ist ein Link auf seinen Entwurf, mit dem Namen des Workflows als Text und dem Pfad ab dem Projektordner.
  - Prüfung: standard · Workflow mit Entwurf und veröffentlichter Fassung · studio
- [ ] Der Editor listet alle Verweise des Textes; ein Klick öffnet das Ziel.
  - Prüfung: standard · Datei und Workflow öffnen · studio
- [ ] Ein fehlendes Ziel ist im Editor und in der Übersicht mit „fehlt“ gekennzeichnet.
  - Prüfung: standard · Datei löschen, Workflow archivieren · studio
- [ ] Ein Verweis auf ein Werkzeug gibt nichts frei.
  - Prüfung: critical · `allowed-tools` bleibt unverändert · manual

## Comments
