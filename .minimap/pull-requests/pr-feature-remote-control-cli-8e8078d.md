---
schema_version: 3
id: "pr-feature-remote-control-cli-8e8078d"
title: "Remote Control als sparsamen lokalen Server per CLI starten"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T11:40:42.214Z"
blocked_by: []
arbeitsstand: null
branch: "feature/remote-control-cli"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-remote-control-cli"
created_at: "2026-12-26T11:40:42.214Z"
updated_at: "2026-12-26T11:40:42.214Z"
github: null
---

# Remote Control als sparsamen lokalen Server per CLI starten

`pr-feature-remote-control-cli-8e8078d` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Ein Terminalbefehl startet Remote Control auf dem lokalen Rechner. Gekoppelte Geräte können in den ausgewählten Projekten arbeiten, während der Rechner ohne Minimap-Fenster läuft.

**Nutzen:** Ein Rechner kann Projekte für Handy und weitere Clients bereitstellen, ohne dass jemand dort die Desktop-Oberfläche öffnen und bedienen muss.

**Outcome:** Annahme – die erste Session gelingt vollständig vom Handy aus. Der Server benötigt im Leerlauf weniger Speicher als die offene Desktop-App bei höchstens gleicher CPU-Zeit.

~~~mermaid
flowchart LR
  T[Terminal] --> S[Lokaler Remote-Control-Server]
  H[Handy] <--> S
  C[Weiterer Client] <--> S
  S <--> P[Ausgewählte Projekte und Sessions]
~~~

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

Noch keine Umsetzungstickets. [CLI-Entwurf mit A1–A6 und Messplan](https://github.com/MichaelKayos/Minimap/blob/feature/remote-control-cli/.scratch/remote-control/specs/cli-server.md)

## Von Hand prüfen

Den Weg vom Terminal über Kopplung und Projektwahl zur ersten Session und zurück zum geordneten Stopp nachvollziehen.

## Offen

Unabhängig von #383 auf #372 aufgebaut. Geräteverwaltung im Terminal, Stopp laufender Sessions und Ressourcenbudget vor der Umsetzung klären.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Entwurf ergänzt den bisherigen Start über die Desktop-App um einen vorgeschlagenen CLI-Aufruf.
- Die Projektauswahl begrenzt im CLI-Modus auch lesende Zugriffe.
- Ein Revert entfernt nur Entwurf und PR-Eintrag.

</details>

## Prüfung

Bisher hängt der Einstieg an der App. Der Entwurf beschreibt den fensterlosen Start und den Vergleich mit der Desktop-App. Laufzeitmessungen stehen noch aus.

## Kommentare
