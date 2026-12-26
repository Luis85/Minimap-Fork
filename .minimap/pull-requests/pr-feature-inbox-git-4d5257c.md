---
schema_version: 3
id: "pr-feature-inbox-git-4d5257c"
title: "Inbox - Öffentliche Nachrichten über Git im Projekt verteilen"
stage: "ideation"
assignees:
  - "Luis85"
collaborators: []
claim:
  status: "claimed"
  since: "2026-12-26T12:10:31.297Z"
blocked_by: []
arbeitsstand: null
branch: "feature/inbox-git"
base: "feature/idee-bis-backlog"
worktree: ".claude/worktrees/feature-inbox-git"
created_at: "2026-12-26T12:10:31.297Z"
updated_at: "2026-12-26T12:10:31.297Z"
github: null
---

# Inbox - Öffentliche Nachrichten über Git im Projekt verteilen

`pr-feature-inbox-git-4d5257c` · noch nicht auf GitHub · Stufe: ideation

## Worum es geht

**Was:** Die Inbox kann den Branch `messages` im Git-Repository des Projekts veröffentlichen und überwachen. Nur Nachrichten mit dem Dateinamen `<message-id>.public.md` werden geteilt. Alle anderen bleiben lokal.

**Nutzen:** Wer eine Entscheidung im Projekt teilen möchte, kann genau diese Nachricht veröffentlichen. Der übrige Chat bleibt auf dem eigenen Rechner.

**Outcome:** Annahme – zwei Arbeitskopien sehen jede öffentliche Nachricht genau einmal. Kein privater Beitrag gelangt durch den Abgleich in die Git-Historie.

~~~mermaid
flowchart TD
  A[Nachricht] --> B{Öffentlich markiert?}
  B -->|Nein| C[Lokal und ignoriert]
  B -->|Ja| D[Freigabe und Inhalt prüfen]
  D --> E[Git-Branch messages]
  E --> F[Inbox der anderen Arbeitskopie]
~~~

**Vorhaben:** Mit anderen zusammen arbeiten

## Tickets

Noch keine Umsetzungstickets. [Entwurf und Abnahme A1–A5](https://github.com/MichaelKayos/Minimap/blob/feature/inbox-git/.scratch/agent-inbox/specs/git-messages.md)

## Von Hand prüfen

Zwei Arbeitskopien verbinden. Eine Entscheidung veröffentlichen und lokal darauf antworten. Auf der Gegenseite und in der Git-Historie darf nur die Entscheidung erscheinen.

## Offen

Welche Frontmatter-Felder sind öffentlich erforderlich? Wie werden bereits getrackte Altdaten behandelt?

## Änderungen

<details>
<summary>Für Reviewer</summary>

- Der Chatordner bleibt auf dem Arbeitsbranch ignoriert. Ein eigener Nachrichtenbranch trennt die veröffentlichten Inhalte vom Arbeitsstand.
- Jeder mit Lesezugriff auf das Repository kann öffentliche Nachrichten lesen.
- Ein Revert entfernt nur die Entwurfsdokumentation. Es werden keine Nachrichten übertragen.

</details>

## Prüfung

Git akzeptiert `messages` als Branchnamen und lehnt `/messages` ab. Mit `git check-ignore -v` geprüft, dass der Arbeitsbranch beide Namensformen ignoriert. Die Prüfung mit zwei Arbeitskopien folgt bei der Umsetzung.

## Kommentare
