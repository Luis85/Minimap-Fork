---
schema_version: 3
id: "pr-feature-watcher-90fad53"
title: "Watcher am Handy einrichten und bei Ereignissen Sessions starten"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T11:35:08.823Z"
blocked_by: []
arbeitsstand: null
branch: "feature/watcher"
base: "feature/idee-bis-backlog"
worktree: "../../Users/LuisMendez/.codex/worktrees/784c/Minimap"
created_at: "2026-12-26T11:35:08.823Z"
updated_at: "2026-12-26T11:35:08.823Z"
github: null
---

# Watcher am Handy einrichten und bei Ereignissen Sessions starten

`pr-feature-watcher-90fad53` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Am Handy ein Ereignis aus dem Katalog wählen, Agent und Prompt festlegen und den Watcher aktivieren. Bei jedem Treffer beginnt eine eigene Session. Watcher lassen sich bearbeiten, pausieren, fortsetzen und löschen.

**Nutzen:** Wer neue Tickets prüfen lassen möchte, muss das Board nicht ständig beobachten oder denselben Auftrag immer wieder eingeben.

**Outcome:** Annahme – auch wenn das Handy offline ist, findet die Person beim nächsten Öffnen für jedes neue Ticket genau eine gestartete Session oder einen verständlichen Grund, warum sie ausblieb.

~~~mermaid
flowchart TD
  A[Ereigniskatalog am Handy] --> B[Agent und Prompt wählen]
  B --> C[Watcher aktivieren]
  C --> D{Neues Ticket im Projekt}
  D --> E[Startrechte prüfen]
  E --> F[Neue Session öffnen]
  E --> G[Sperrgrund anzeigen]
~~~

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

Noch keine Umsetzungstickets. Der [Entwurf](https://github.com/MichaelKayos/Minimap/blob/feature/watcher/.scratch/remote-control/specs/watcher.md) enthält Anforderungen A1–A6 und Abnahmeszenarien.

## Von Hand prüfen

Im mobilen Entwurf den Weg von „Ticket erstellt“ über „Triage“ bis „Session öffnen“ durchgehen.

## Offen

Aufbau auf #372. Vor der Umsetzung müssen Ereignisherkunft, Schutz vor Schleifen und Dauer der Freigabe geklärt werden.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Entwurf beginnt mit der Bedienung am Handy und leitet daraus die API ab.
- Die Implementierung soll mit dem gemeinsamen Vertrag und seinen Tests beginnen.
- Reiner Entwurf ohne Änderung an der laufenden App. Ein Revert entfernt nur die Dokumentation und den PR-Eintrag.

</details>

## Prüfung

Bisher beschreibt Remote Control den manuellen Start. Der Entwurf ergänzt den automatischen Start und seine Fehlerfälle. Verhaltenstests folgen mit der Implementierung.

## Kommentare
