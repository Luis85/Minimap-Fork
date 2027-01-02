---
schema_version: 3
id: "pr-feature-dateien-94-4945221"
title: "Dateien schreiben, löschen und Fassungen verwalten (dateien/94)"
stage: "in-development"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2027-01-02T06:09:49.770Z"
blocked_by: []
arbeitsstand: null
branch: "feature/dateien-94"
base: "feature/session-dienst"
worktree: ".claude/worktrees/feature-dateien-94"
created_at: "2027-01-02T06:09:49.770Z"
updated_at: "2027-01-02T06:09:49.770Z"
github: null
---

# Dateien schreiben, löschen und Fassungen verwalten (dateien/94)

`pr-feature-dateien-94-4945221` · noch nicht auf GitHub · Stufe: in-development

## Worum es geht

**Was:** Die sechs Schreibwege aus der Dateivorschau und dem Explorer werden an die Agenten-API angebunden.

**Nutzen:** Fenster, CLI und Agenten nutzen dieselben Dienste für Dateien, Bilder, Diagramme, Fassungen und Prüfnotizen.

**Outcome:** Berechtigte Aufrufer können ohne Fenster im eigenen Ordner arbeiten. Fremde Änderungen und geschützte Dateien bleiben geschützt.

**Vorhaben:** Minimap rund machen

## Tickets

- [dateien/94](https://github.com/Luis85/Minimap-Fork/blob/22b4b5ae38e1e36a213f50f678efc10a136f4895/.scratch/dateien/issues/94-dateien-schreiben-speichern-loeschen-fassungen-und-pruefnoti.md) baut auf #55 in #30 auf.

## Von Hand prüfen

Eine Datei in zwei Projekten unter demselben Namen anlegen. Den Stand in einem Projekt ändern und mit veraltetem Hash speichern. Die Änderung muss erhalten bleiben.

## Änderungen

Entwurf auf Basis von #30. Zielarchitektur Schritt 9, Gruppe D3.

## Prüfung

- [ ] Fenster und CLI mit zwei Umgebungen
- [ ] Berechtigungen, Pfadgrenzen, Konflikte und Abbruch
- [ ] Automatisierte Prüfungen

## Offen

Implementierung und Prüfung laufen.

## Kommentare
