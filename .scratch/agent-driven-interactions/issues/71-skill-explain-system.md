# 71: Kommandos und Skill für die Story

**What to build:** Ein Agent erklärt ein frisch geklontes Projekt in Bildern, Schritt für Schritt, nur mit Node.

**Type:** task

**Status:** claimed

Plan: [Diagramme ohne laufende App](../specs/diagramme-ohne-app.md)

## Abnahmekriterien

- [ ] `types`, `docs`, `check`, `render` und `story` laufen aus einem Ordner ohne `node_modules`.
- [ ] `check` nennt Belege, deren Datei oder Zeile es nicht gibt.
- [ ] `story` schreibt ein PNG je Schritt und eine HTML-Seite, die ohne Netz öffnet; ohne Browser SVG mit Grund.
- [ ] Das eingecheckte Bündel passt zum Quelltext, sonst schlägt ein Test fehl.
- [ ] Die Beispielstory über Minimap besteht `check`.

## Comments

- 2026-12-23: Umgesetzt. Typecheck, oxlint, `quality:change` und die betroffenen Unit-Tests (30687) sind lokal grün. Kriterien bleiben offen, bis die CI auf dem Commit grün ist.
