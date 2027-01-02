---
title: "Work Backlog Factory"
description: "Wünsche im Projektchat aufnehmen, als Tickets mit lokalen Drafts verfolgen und geprüfte Ergebnisse zur Abnahme vorlegen."
epic: "feature-backlog"
---

# Work Backlog Factory

**Designentwurf.** Du priorisierst Epics und Features. Die Factory macht aus einem klaren Wunsch ein Ticket mit lokalem Draft-PR. Du kannst es mit eigenen Workern bearbeiten lassen oder mit einer Main-Factory und verbundenen Subfactories. Die Übergaben bleiben gleich.

> „Bitte ergänze den CSV-Export um eine Spalte für den Status.“

Du siehst sofort, wo der Auftrag steht. Fehlt im Feature eine Regel für Projekte ohne Status, fragt Mia am Ticket nach. Antwortest du im Projektchat, läuft derselbe Auftrag weiter.

## Von der Idee bis zur Abnahme

| Was dich interessiert | Wo du einsteigst |
| --- | --- |
| Was ist lokal und im Verbund gleich? | [Derselbe CSV-Auftrag in beiden Betriebsarten](specs/work-backlog-factory-uebergaben.md#derselbe-csv-auftrag-in-beiden-betriebsarten) · [Vier Übergaben](specs/work-backlog-factory-uebergaben.md#vier-gemeinsame-übergaben) |
| Was läuft bei geschlossenem Tablet weiter? | [CSV-Export und Druckansicht](specs/work-backlog-factory-anspruch.md#nordlicht-am-abend) · [Vergabe](specs/work-backlog-factory-anspruch.md#welcher-versuch-zählt) · [Gegenproben](specs/work-backlog-factory-anspruch-pruefung.md) |
| Wo richte ich beide Wege ein? | [Vorschau](specs/work-backlog-factory-konfiguration.md#wer-führt-die-arbeit-aus) · [Vom Konto bis zur laufenden Factory](specs/work-backlog-factory-reise.md) |
| Wofür steht Minimap? | [Produktvision](../../VISION.md) |
| Wo gebe ich meinen Wunsch ein? | [Projektstart und fortlaufender Projektchat](../remote-control/specs/projektstart.md) |
| Wem gehört der Chat, wer arbeitet mit? | [Owner und Teilnehmer](../remote-control/specs/projektstart/datenmodell.md#owner-teilnehmer-und-zuordnung) |
| Wie kommen Aufträge und Rückfragen an? | [Orchestrator und Worker](../remote-control/specs/projektstart/orchestrator.md) · [Ereignisse und Inbox](../remote-control/specs/projektstart/ereignisse.md) |
| Welche Entscheidungen gelten für das erste Inkrement? | [Produktentwurf](specs/work-backlog-factory.md#entscheidungen) · [Einrichtung](specs/work-backlog-factory-konfiguration.md) |
| Was passiert mit einer offenen Regel im CSV-Export? | [Der Auftrag wartet am Ticket](specs/work-backlog-factory-ablauf.md#wenn-bei-j02-eine-regel-fehlt) |
| Wie hängen Workflow, Ticket, Session und Nachweise zusammen? | [Software-Design](specs/work-backlog-factory-architektur.md) · [Abgleich mit dem Session-Dienst](../remote-control/specs/projektstart/architektur.md#abgleich-mit-pr-30) |

## Herkunft und Prüfauftrag

[Designticket 36](issues/36-work-backlog-factory-entwerfen.md) · [Ticket 44 zur Übergabe](issues/44-uebergaben-zwischen-factories.md) · [Lokaler Draft](../../.minimap/pull-requests/pr-delivery-system-s-work-backlog-a62e594.md)

Die [Produktvision in #36](https://github.com/Luis85/Minimap-Fork/pull/36) und der [Projektstart in #28](https://github.com/Luis85/Minimap-Fork/pull/28) beschreiben den Rahmen. Die Nummer 36 am Designticket ist die lokale Ticketnummer im Bereich Delivery System.

Der [Factory-Entwurf](https://github.com/Luis85/Minimap-Fork/blob/03b091d1b60c2dc7354d8614c7cde6ae9f78c04f/.scratch/delivery-system/specs/work-backlog-factory.md) führt die [Planung aus dem Delivery System](https://github.com/Luis85/Minimap-Fork/blob/f92b88967545893d023bfe72b1b71bb2c5cffc1e/.scratch/delivery-system/spec.md) für diesen Arbeitsablauf fort. Der bestehende Session-Dienst und die ausführbaren Workflows bleiben unverändert.
