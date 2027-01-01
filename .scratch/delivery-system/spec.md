---
title: "Work Backlog Factory"
description: "Wünsche im Projektchat aufnehmen, als Tickets mit lokalen Drafts verfolgen und geprüfte Ergebnisse zur Abnahme vorlegen."
epic: "feature-backlog"
---

# Work Backlog Factory

**Designentwurf.** Du priorisierst Epics und Features. Die Factory legt für einen klaren Wunsch ein Ticket mit lokalem Draft-PR an, verteilt die Arbeit und legt dir Ergebnis und Prüfurteil gemeinsam vor.

> „Bitte ergänze den CSV-Export um eine Spalte für den Status.“

Du siehst sofort, wo der Auftrag steht. Fehlt im Feature eine Regel für Projekte ohne Status, fragt Mia am Ticket nach. Antwortest du im Projektchat, läuft derselbe Auftrag weiter.

## Von der Idee bis zur Abnahme

| Was dich interessiert | Wo du einsteigst |
| --- | --- |
| Wofür steht Minimap? | [Produktvision](../../VISION.md) |
| Wo gebe ich meinen Wunsch ein? | [Projektstart und fortlaufender Projektchat](../remote-control/specs/projektstart.md) |
| Wem gehört der Chat, wer arbeitet mit? | [Owner und Teilnehmer](../remote-control/specs/projektstart/datenmodell.md#owner-teilnehmer-und-zuordnung) |
| Wie kommen Aufträge und Rückfragen an? | [Orchestrator und Worker](../remote-control/specs/projektstart/orchestrator.md) · [Ereignisse und Inbox](../remote-control/specs/projektstart/ereignisse.md) |
| Welche Entscheidungen gelten für das erste Inkrement? | [Produktentwurf](specs/work-backlog-factory.md#entscheidungen) · [Einrichtung](specs/work-backlog-factory-konfiguration.md) |
| Was passiert mit einer offenen Regel im CSV-Export? | [Der Auftrag wartet am Ticket](specs/work-backlog-factory-ablauf.md#wenn-bei-j02-eine-regel-fehlt) |
| Wie hängen Workflow, Ticket, Session und Nachweise zusammen? | [Software-Design](specs/work-backlog-factory-architektur.md) · [Abgleich mit dem Session-Dienst](../remote-control/specs/projektstart/architektur.md#abgleich-mit-pr-30) |

## Herkunft und Prüfauftrag

[Designticket 36](issues/36-work-backlog-factory-entwerfen.md) · [Lokaler Draft](../../.minimap/pull-requests/pr-delivery-system-s-work-backlog-a62e594.md)

Die [Produktvision in #36](https://github.com/Luis85/Minimap-Fork/pull/36) und der [Projektstart in #28](https://github.com/Luis85/Minimap-Fork/pull/28) beschreiben den Rahmen. Die Nummer 36 am Designticket ist die lokale Ticketnummer im Bereich Delivery System.

Der [Factory-Entwurf](https://github.com/Luis85/Minimap-Fork/blob/466969be5f27e2d28c2dacf652aaf8b4a1f30a3d/.scratch/delivery-system/specs/work-backlog-factory.md) führt die [Planung aus dem Delivery System](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/spec.md) für diesen Arbeitsablauf fort. Der bestehende Session-Dienst und die ausführbaren Workflows bleiben unverändert.
