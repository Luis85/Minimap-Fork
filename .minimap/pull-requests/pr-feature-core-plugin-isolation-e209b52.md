---
schema_version: 2
id: "pr-feature-core-plugin-isolation-e209b52"
title: "Core Plugin Isolation – Kern-Erweiterungen unabhängig entfernbar machen"
stage: "ideation"
owner: "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-22T04:00:17.793Z"
blocked_by: []
arbeitsstand: null
branch: "feature/core-plugin-isolation"
base: "main"
worktree: ".claude/worktrees/feature-core-plugin-isolation"
created_at: "2026-12-22T04:00:17.793Z"
updated_at: "2026-12-22T04:00:17.793Z"
github: null
---

# Core Plugin Isolation – Kern-Erweiterungen unabhängig entfernbar machen

`pr-feature-core-plugin-isolation-e209b52` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

Optionale Kern-Erweiterungen sollen sich aus dem Quellbaum entfernen lassen, ohne dass die Typprüfung im verbleibenden Kern scheitert. Dieser Entwurf dokumentiert die Diagnose und den vorgeschlagenen Arbeitsumfang. Er ändert weder Produktcode noch CI-Regeln.

## Tickets

Bestehende Arbeiten, deren Restumfang wir zuerst abgleichen sollten.

- `.scratch/erweiterungen/issues/36-design-studio-in-die-erweiterung-umziehen.md` · offen
- `.scratch/erweiterungen/issues/39-kern-tests-ohne-inbox-fakes.md` · Backlog
- `.scratch/erweiterungen/issues/41-texte-der-inbox-im-hauptprozess.md` · in Bearbeitung

## Änderungen

Geplante Reihenfolge nach dem [CI-Lauf auf main](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551).

| Probe | Befund | Vorschlag |
| --- | --- | --- |
| [Systemmonitor](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890268) | Der Test zur Ribbon-Reihenfolge setzt `monitor` voraus. | Die Migration früherer Einstellungen auch ohne registrierten Monitor prüfen. |
| [Worktrees](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890049) | `WorktreeGroup.vue` importiert die entfernte `WorktreeList.vue`. | Die Liste für den Sessionstart im Kern von den optionalen Verwaltungsaktionen trennen. Dateizuordnung entsprechend korrigieren. |
| [Inbox](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890137) | Einstellungen, Tests und ein Prototyp erwarten Inbox-Texte und Komponenten. | Inbox-spezifische Beiträge und Tests der Erweiterung zuordnen. Gemeinsame Einstellungen ohne Inbox prüfen. |
| [Pull Requests](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890059) | Die Dateiliste erfasst nur drei Plugin-Ordner. Auch gemeinsame Abläufe greifen auf die PR-API zu. | Eigene Komponenten und Stores erfassen, Aufrufer im Kern von der optionalen API lösen. |
| [Design-Studio](https://github.com/MichaelKayos/Minimap/actions/runs/50964785551/job/157336890065) | Menü, Befehle und Tests erwarten ein vorhandenes Studio. | Studio-Beiträge über die Registrierung beziehen und die Grenzen aus Ticket 36 nachprüfen. |

## Prüfung

Die fünf Proben scheiterten bereits [vor dem Import-PR](https://github.com/MichaelKayos/Minimap/actions/runs/50885652444). Die ausgegebenen Dateipfade und TypeScript-Fehlercodes stimmen überein. Canvas, Studio-Assistenten und Erweiterungsentwicklung bestehen die Probe.

```text
npm run probe:remove -- <id>
  → temporäre Kopie des Commits
  → Erweiterung und über uses abhängige Erweiterungen entfernen
  → Hauptprozess, E2E und Oberfläche typprüfen
```

- [ ] Alle acht Entfernungsproben bestehen ohne neue pauschale Ausnahmen.
- [ ] `npm run check:fast`
- [ ] `node tests/e2e/run.mjs --affected`
- [ ] `npm run quality:change`
- [ ] `CI grün` auf dem letzten Commit
- [ ] Regeln aus `DEFINITION_OF_DONE.md` erfüllt oder unten begründet

## Von Hand prüfen

Bei deaktivierten Erweiterungen Navigation, Einstellungen und Sessionstart prüfen. Anschließend wieder aktivieren und gespeicherte Anordnungen kontrollieren.

## Offen

Im Architekturgespräch die Zuständigkeit für Worktree-Liste und PR-Aktionen festlegen. Erst wenn alle acht Proben zuverlässig bestehen, über die Aufnahme in die Pflichtprüfung entscheiden.

## Kommentare
