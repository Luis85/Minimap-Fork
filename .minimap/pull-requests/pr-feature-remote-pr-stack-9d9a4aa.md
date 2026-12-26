---
schema_version: 3
id: "pr-feature-remote-pr-stack-9d9a4aa"
title: "PRs im Chatbaum anlegen und von PRs abzweigen"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T11:44:20.105Z"
blocked_by: []
arbeitsstand: null
branch: "feature/remote-pr-stack"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-remote-pr-stack"
created_at: "2026-12-26T11:44:20.105Z"
updated_at: "2026-12-26T11:44:20.105Z"
github: null
---

# PRs im Chatbaum anlegen und von PRs abzweigen

`pr-feature-remote-pr-stack-9d9a4aa` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Im Chat legt „PR erstellen“ einen Draft-PR direkt im Gesprächsbaum an. Von jedem offenen PR lässt sich erneut abzweigen. Der nächste PR baut auf dem ausgewählten Branch auf.

**Nutzen:** Zusammengehörige Änderungen lassen sich einzeln prüfen. Vom Handy aus bleibt sichtbar, aus welchem Gespräch und welchem PR eine Änderung entstanden ist.

**Outcome:** Annahme – ein Stack mit drei Ebenen und einem Geschwister-PR lässt sich vollständig am Handy aufbauen. Jeder Diff zeigt nur den jeweiligen Schritt.

~~~mermaid
flowchart TD
  A[Chat] --> B[PR 41 · Suchindex]
  A --> C[Chat · Alternativen]
  B --> D[PR 42 · Filter]
  B --> E[PR 43 · Tastaturbedienung]
  D --> F[PR 44 · Zeitraum]
~~~

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

Noch keine Umsetzungstickets. [Entwurf mit mobilem Ablauf, Vertrag und Abnahme A1–A8](https://github.com/MichaelKayos/Minimap/blob/feature/remote-pr-stack/.scratch/remote-control/specs/pr-stack.md)

## Von Hand prüfen

Vom Chat zum Suchindex, weiter zu Filter und Zeitraum. Zurück am Suchindex einen zweiten Zweig für Tastaturbedienung anlegen.

## Offen

Auf #372 aufgebaut. Vor der Umsetzung den Einstieg für bestehende PRs ohne Minimap-Eintrag klären. Automatisches Umschreiben des Stacks bleibt außerhalb des Entwurfs.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Baum merkt sich die Herkunft. GitHub liefert die aktuelle Basis.
- Ein Kind nutzt den Head des gewählten Eltern-PRs für Branch, Diff und Ziel.
- Ein Revert entfernt nur Entwurf und PR-Eintrag.

</details>

## Prüfung

Die bisherige Veröffentlichung verwendet den Standardbranch. Der Entwurf beschreibt die Auswahl der Basis und die Wiederaufnahme bei Verbindungsabbruch. Funktionstests folgen mit der Umsetzung.

## Kommentare
