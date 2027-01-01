---
schema_version: 3
id: "pr-feature-mobiler-projektstart-d3745e5"
title: "Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
features:
  - "remote-control"
claim:
  status: "claimed"
  since: "2027-01-01T11:47:40.070Z"
blocked_by: []
arbeitsstand: null
branch: "feature/mobiler-projektstart"
base: "main"
worktree: ".claude/worktrees/feature-mobiler-projektstart"
created_at: "2027-01-01T11:47:40.070Z"
updated_at: "2027-01-01T11:47:40.070Z"
github: null
---

# Remote Control – Projektstart am Handy mit Tagesüberblick und Agenten-Chats entwerfen

`pr-feature-mobiler-projektstart-d3745e5` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Der Entwurf zeigt, wie man nach der Projektwahl auf dem Handy sofort losschreibt, einen Chat fortsetzt oder einen offenen Pull Request bespricht. Beim ersten Öffnen am Tag gibt Minimap einen kurzen Überblick.

**Nutzen:** Wer schon eine Aufgabe hat, kann sie direkt eingeben. Wer Orientierung braucht, sieht den letzten Stand und einen begründeten nächsten Schritt.

**Outcome:** Wir nehmen an, dass der erste Auftrag ohne Umweg über eine Agentenliste gelingt. Im Durchlauf sollen auch zwei Chats desselben Agenten eindeutig unterscheidbar bleiben.

```mermaid
flowchart TD
    P[Projekt öffnen] --> S[Projektchat mit freiem Eingabefeld]
    S --> T[Beim ersten Aufruf den Tagesüberblick lesen]
    S --> N[Idee oder Aufgabe schreiben]
    S --> F[Letzten Chat fortsetzen]
    S --> R[Offenen PR ansehen]
    R --> N
    N --> A[Mit dem ersten Senden den Agenten festlegen]
```

**Vorhaben:** Von unterwegs weiterarbeiten

## Tickets

Konzept in der Stufe `design`. Noch keine Umsetzungstickets.

## Von Hand prüfen

- Im [Plan zum Projektstart](https://github.com/Luis85/Minimap-Fork/blob/feature/mobiler-projektstart/.scratch/remote-control/specs/projektstart.md) den ersten Arbeitstag und den Wiedereinstieg vergleichen.
- Den direkten Start mit Minimap und die bewusste Wahl eines anderen Agenten durchgehen.

## Offen

Architektur, Datenflüsse und Abnahmefälle werden hier im Entwurf ausgearbeitet. Die Ausgestaltung des Composers ist ein eigenes Vorhaben. Die Umsetzung wartet auf die Freigabe von Konzept und Design.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Ziel und Anforderungen für den mobilen Projektstart festgehalten.
- Der Entwurf ändert weder die Anwendung noch ihre Verträge oder Rechte.

</details>

## Prüfung

<details>
<summary>Checks auf dem letzten Commit</summary>

- Entwurfsprüfung läuft. Die fachliche Freigabe steht aus.

</details>

## Kommentare
