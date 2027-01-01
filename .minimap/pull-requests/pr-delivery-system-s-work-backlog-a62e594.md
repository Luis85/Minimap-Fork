---
schema_version: 3
id: "pr-delivery-system-s-work-backlog-a62e594"
title: "Delivery System S – Work Backlog Factory vom Wunsch bis zur Abnahme entwerfen"
stage: "design"
assignees:
  - "Luis85"
collaborators: []
features:
  - "delivery-system"
tickets:
  - ".scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md"
claim:
  status: "claimed"
  since: "2027-01-01T17:15:48.249Z"
blocked_by: []
arbeitsstand: null
branch: "delivery-system/s-work-backlog-factory"
base: "delivery-system/v1"
worktree: ".claude/worktrees/delivery-system-s-work-backlog-factory"
created_at: "2027-01-01T17:15:48.249Z"
updated_at: "2027-01-01T17:15:48.249Z"
github: null
---

# Delivery System S – Work Backlog Factory vom Wunsch bis zur Abnahme entwerfen

`pr-delivery-system-s-work-backlog-a62e594` · noch nicht auf GitHub · Stufe: design

## Worum es geht

**Was:** Der Entwurf zeigt, wie die Factory einen klaren Wunsch als Ticket mit lokalem Draft-PR aufnimmt und einen Worker nach dem hinterlegten Ablauf beauftragt. Der Mensch ordnet Epics und Features, der Orchestrator die Tickets darin.

**Nutzen:** Wer im Work Backlog Arbeit einstellt, kann jederzeit sehen, warum gerade dieses Ticket läuft, was der Worker belegt hat und welche Entscheidung noch fehlt.

**Outcome:** Annahme – am Beispiel eines CSV-Exports lässt sich der Weg vom Wunsch bis zur Abnahme ohne Suche in Agenten-Chats erklären. Eine Rückfrage hält andere ausführbare Arbeit frei. Über eine Veröffentlichung auf GitHub entscheidet der Mensch je Ticket.

```mermaid
flowchart LR
  I[Factory-Inbox] --> J[Journal]
  J -->|eindeutig| T[Ticket und lokaler Draft-PR]
  J -->|unklar| F[Rückfrage im selben Faden]
  F -->|geklärt| T
  T --> O[Orchestrator]
  O -->|nächster Schritt| W[Worker]
  W -->|Belege am Ticket| A[Prüfung und Abnahme]
```

**Vorhaben:** Agenten und Mensch arbeiten über Minimap zusammen

## Tickets

- `.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md` · [Entwurf besprechen](../../.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md) · offen

## Von Hand prüfen

- Einen konkreten Wunsch, eine unklare Nachricht und Feedback zu laufender Arbeit vergleichen.
- Das erste Epic blockieren und während des Ersatzauftrags die Frage beantworten.
- Den Weg vom Journal zum lokalen Draft-PR und zurück zum Ergebnis verfolgen.

## Offen

- Ablauf und technische Grenzen mit dem Nutzer durchgehen. Die Umsetzung ist nicht beauftragt.
- Die Veröffentlichung dieses Entwurfs auf GitHub ist nicht freigegeben.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- [Work Backlog Factory](../../.scratch/delivery-system/specs/work-backlog-factory.md) beschreibt das erste Inkrement und seine Grenzen.
- Der Entwurf ergänzt die vorhandenen Pläne für Einrichtung und Kommunikation. App, aktive Workflows und Teamkonfiguration bleiben unverändert.

</details>

## Prüfung

<details>
<summary>Prüfungen im lokalen Entwurf</summary>

- Der [Prüfplan](../../.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md) enthält die offenen Kriterien für das Designreview.

</details>

## Kommentare
