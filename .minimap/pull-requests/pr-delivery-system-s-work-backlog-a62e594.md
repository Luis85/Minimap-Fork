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
  - ".scratch/delivery-system/issues/37-factory-im-work-backlog-konfigurieren.md"
  - ".scratch/delivery-system/issues/38-orchestrator-startet-agents-und-worker.md"
  - ".scratch/delivery-system/issues/39-entfernte-worker-nehmen-vom-stapel.md"
  - ".scratch/delivery-system/issues/40-subfactories.md"
  - ".scratch/delivery-system/issues/41-idee-gebuendelt-an-die-factory.md"
  - ".scratch/delivery-system/issues/42-factory-meldet-ready-for-review.md"
  - ".scratch/delivery-system/issues/43-vom-konto-zur-ersten-factory.md"
  - ".scratch/delivery-system/issues/44-uebergaben-zwischen-factories.md"
  - ".scratch/delivery-system/issues/45-subfactory-ausstatten.md"
  - ".scratch/delivery-system/issues/46-minimap-in-minimap.md"
claim:
  status: "claimed"
  since: "2027-01-01T17:15:48.249Z"
blocked_by: []
arbeitsstand: null
branch: "delivery-system/s-work-backlog-factory"
base: "delivery-system/v1"
worktree: ".claude/worktrees/delivery-system-s-work-backlog-factory"
created_at: "2027-01-01T17:15:48.249Z"
updated_at: "2027-01-01T18:59:12.378Z"
github: null
---

# Delivery System S – Work Backlog Factory vom Wunsch bis zur Abnahme entwerfen

`pr-delivery-system-s-work-backlog-a62e594` · PR-Akte im Fork · Stufe `design`

## Worum es geht

**Was:** Der Entwurf zeigt, wie die Factory einen klaren Wunsch als Ticket mit lokalem Draft-PR aufnimmt und einen Worker nach dem hinterlegten Ablauf beauftragt. Der Mensch ordnet Epics und Features, der Orchestrator die Tickets darin.

**Nutzen:** Wer im Work Backlog Arbeit einstellt, kann jederzeit sehen, warum gerade dieses Ticket läuft, was der Worker belegt hat und welche Entscheidung noch fehlt.

**Outcome:** Annahme – am Beispiel eines CSV-Exports lässt sich der Weg vom Wunsch bis zur Abnahme ohne Suche in Agenten-Chats erklären. Während eine Antwort aussteht, kann der Worker andere Aufgaben übernehmen. Über eine Veröffentlichung auf GitHub entscheidet der Mensch je Ticket.

```mermaid
flowchart TD
  I[Factory-Inbox] --> J[Journal und Klärung]
  J -->|Auftrag und Feature klar| T[Ticket und lokaler Draft-PR]
  J -->|Bezug unklar| F[Rückfrage im selben Faden]
  F -->|geklärt| J
  T --> K{Kriterien mit Quellen vollständig?}
  K -->|nein| Q[Am Ticket nachfragen]
  Q -->|Antwort einarbeiten| K
  K -->|ja| O[Orchestrator wählt den nächsten Schritt]
  O --> W[Worker setzt um]
  W -->|Stand und Belege| P[Frischer Einsatz prüft nach neuer Auswahl]
  P -->|erster Befund| O
  P -->|erneuter Befund| B[Mensch erhält Stand und beide Befunde]
  P -->|bestätigt| A[Mensch erhält Ergebnis und Urteil]
```

**Vorhaben:** Agenten und Mensch arbeiten über Minimap zusammen

## Tickets

- `.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md` · [Entwurf besprechen](../../.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md) · offen
- `.scratch/delivery-system/issues/37-factory-im-work-backlog-konfigurieren.md` · [Factory konfigurieren](../../.scratch/delivery-system/issues/37-factory-im-work-backlog-konfigurieren.md) · offen
- `.scratch/delivery-system/issues/38-orchestrator-startet-agents-und-worker.md` · [Orchestrator startet Agents und Worker](../../.scratch/delivery-system/issues/38-orchestrator-startet-agents-und-worker.md) · offen
- `.scratch/delivery-system/issues/39-entfernte-worker-nehmen-vom-stapel.md` · [Entfernte Worker](../../.scratch/delivery-system/issues/39-entfernte-worker-nehmen-vom-stapel.md) · offen
- `.scratch/delivery-system/issues/40-subfactories.md` · [Subfactory verbinden](../../.scratch/delivery-system/issues/40-subfactories.md) · offen
- `.scratch/delivery-system/issues/41-idee-gebuendelt-an-die-factory.md` · [Idee gebündelt übergeben](../../.scratch/delivery-system/issues/41-idee-gebuendelt-an-die-factory.md) · offen
- `.scratch/delivery-system/issues/42-factory-meldet-ready-for-review.md` · [Bereit zur Review melden](../../.scratch/delivery-system/issues/42-factory-meldet-ready-for-review.md) · offen
- `.scratch/delivery-system/issues/43-vom-konto-zur-ersten-factory.md` · [Vom Konto zur Factory](../../.scratch/delivery-system/issues/43-vom-konto-zur-ersten-factory.md) · offen
- `.scratch/delivery-system/issues/44-uebergaben-zwischen-factories.md` · [Übergaben festlegen](../../.scratch/delivery-system/issues/44-uebergaben-zwischen-factories.md) · offen
- `.scratch/delivery-system/issues/45-subfactory-ausstatten.md` · [Subfactory ausstatten](../../.scratch/delivery-system/issues/45-subfactory-ausstatten.md) · offen
- `.scratch/delivery-system/issues/46-minimap-in-minimap.md` · [Abnahme: Minimap in Minimap](../../.scratch/delivery-system/issues/46-minimap-in-minimap.md) · offen

## Von Hand prüfen

- Einen konkreten Wunsch, eine unklare Nachricht und Feedback zu laufender Arbeit vergleichen.
- Für denselben Wunsch einmal eine Regel aus dem Feature entfernen. Das Paar entsteht sofort und wartet auf Q17. Erst nach der Antwort darf der Worker umsetzen.
- Die vorgeschlagene Besetzung vor Aktivierung ändern. Suche und Export müssen weiter denselben Ablauf verwenden.
- Das erste Epic blockieren und während des Ersatzauftrags die Frage beantworten.
- Eine nur lesende Worker-Vorlage auswählen und den betroffenen Schritt in der Vorschau prüfen.
- Eine Prüfung mit Befund durchspielen. Nach einer Korrektur und einem weiteren Befund müssen Stand und beide Befunde vorliegen.
- Den Weg vom Journal zum lokalen Draft-PR und zurück zum Ergebnis verfolgen.

## Offen

- Der Auftrag vom 01.01.2027 geht über das erste Inkrement hinaus. Im Zentrum stehen eine Main-Factory ohne Worker und zwei Subfactories in der Cloud. [Weg, Aufgaben und offene Entscheidungen](../../.scratch/delivery-system/specs/work-backlog-factory-reise.md) stehen in einem eigenen Plan, die Tickets 37 bis 46 sind noch nicht umsetzbar.
- Die Übernahme vorhandener Tickets mit gemeinsamem PR und die Rechte beim Wechsel einer Besetzung prüfen.
- Die Änderungen bleiben im Fork `Luis85/Minimap-Fork`. Umsetzung und Merge sind nicht beauftragt.

## Änderungen

<details>
<summary>Für Reviewer</summary>

- [Work Backlog Factory](../../.scratch/delivery-system/specs/work-backlog-factory.md) beschreibt das erste Inkrement und seine Grenzen.
- [Einrichtung und Vorschau](../../.scratch/delivery-system/specs/work-backlog-factory-konfiguration.md) zeigt die änderbaren Vorschläge für die Rollen eines gemeinsamen Ticket-Workflows. Der Orchestrator übernimmt [Kriterien mit Quellen](../../.scratch/delivery-system/specs/work-backlog-factory-ablauf.md#was-im-ticket-steht).
- [Beispieldurchlauf](../../.scratch/delivery-system/specs/work-backlog-factory-ablauf.md) und [Software-Design](../../.scratch/delivery-system/specs/work-backlog-factory-architektur.md) zeigen die Auswahl, die getrennte Prüfung und den Wiederanlauf.
- Der Entwurf ergänzt die vorhandenen Pläne für Einrichtung und Kommunikation. App, aktive Workflows und Teamkonfiguration bleiben unverändert.

</details>

## Prüfung

<details>
<summary>Prüfungen im lokalen Entwurf</summary>

- Der [Prüfplan](../../.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md) enthält die offenen Kriterien für das Designreview.
- Alle zehn Anforderungen sind mit dem Designticket verknüpft. Die fünf Designprüfungen und sechs Abnahmekriterien sind offen.
- `npm run check:fast -- origin/delivery-system/v1` zur Einrichtung und Rollenzuordnung. 2.441 von 2.444 Tests bestanden, drei Zeitüberschreitungen. Beim [Nachlauf beider betroffenen Dateien](../../.scratch/delivery-system/issues/36-work-backlog-factory-entwerfen.md#comments) mit einem Worker bestanden alle 27 Tests mit unveränderten Zeitgrenzen. Die Prüfung mit `oxlint` war erfolgreich. Die Typprüfung entfiel für die reine Dokumentationsänderung.
- `npm run quality:change -- --base origin/delivery-system/v1` hat die Änderung als Dokumentation erkannt und die Codeanalyse ausgelassen.
- Keine GitHub-CI und kein Test eines laufenden Factory-Workflows. Gegenstand ist der Entwurf.

</details>

## Kommentare
