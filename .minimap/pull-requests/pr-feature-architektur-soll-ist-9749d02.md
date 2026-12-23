---
schema_version: 3
id: "pr-feature-architektur-soll-ist-9749d02"
title: "Architektur: Soll und Ist mit Hotzones"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-23T18:18:11.257Z"
blocked_by: []
arbeitsstand: null
branch: "feature/architektur-soll-ist"
base: "main"
worktree: ".claude/worktrees/feature-architektur-soll-ist"
created_at: "2026-12-23T18:18:11.257Z"
updated_at: "2026-12-23T18:18:11.257Z"
github: null
---

# Architektur: Soll und Ist mit Hotzones

`pr-feature-architektur-soll-ist-9749d02` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

Vergleich der Zielarchitektur mit dem Code auf `914837243` und elf Hotzones mit Verbesserungsbedarf. Die Schichten halten; der Bedarf liegt dort, wo kein Werkzeug prüft, und in wenigen Dateien, durch die viele Änderungen laufen. Der PR hält die Befunde fest, umgesetzt ist noch nichts.

## Tickets

Alle offen, in vorgeschlagener Reihenfolge:

- `.scratch/daten-und-persistenz/issues/02-app-daten-mit-flush-und-bom.md`, danach `03-app-data-meldet-ergebnisse.md`
- `.scratch/prozesse-und-zusammenbau/issues/02-routen-abhaengigkeiten-aus-compose.md` (im Code zum Teil umgesetzt), `03-reihenfolge-im-zusammenbau.md`, `04-fachlogik-aus-dem-zusammenbau.md`
- `.scratch/oberflaechen-architektur/issues/02-view-store-nach-aufgabe-teilen.md`

Die Tickets der übrigen Hotzones stehen im Dokument.

## Änderungen

- `docs/review/architektur-soll-ist-2026-12-23.md`: Schichtenbild, elf Hotzones mit Soll, Ist und Ticket, meistgeänderte Dateien.

## Prüfung

Bisher nur Dokumentation, kein Code geändert. Die beiden Grenzprüfungen `fallow architecture --boundaries` (`.fallowrc.jsonc` und `.fallowrc.main.jsonc`) liefen auf dem Stand von `src` ohne Befund.

- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

- Reihenfolge der Hotzones und die Einordnung als Abweichung oder Druckstelle.

## Offen

- Entscheiden, welche Hotzones in diesem PR umgesetzt werden und welche eigene PRs bekommen.
- `prozesse-und-zusammenbau/02` und `vertrag-und-ipc/05` mit dem Code abgleichen.
- Kein Ticket haben drei der vier Dateien aus Hotzone 5 und die Dateien an der Grenze außerhalb von Git (Hotzone 11).

## Kommentare
