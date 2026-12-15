---
title: "Whiteboard-Vorlagen"
description: "Wiederverwendbare Vorlagen aus Whiteboards erstellen, bearbeiten und für neue Boards auswählen."
epic: "whiteboards"
---

# Whiteboard-Vorlagen

## Entscheidungen

1. Die [Bibliothek](../whiteboards/spec.md) bietet eine Vorlagenverwaltung. Neue Boards nutzen den [Canvas-Editor](../whiteboard-canvas/spec.md).
2. Projektvorlagen werden über Git im Team geteilt. Persönliche Vorlagen bleiben im lokalen Profil.
3. Standard ist das statische Layout. Mit Name, optionaler Gruppe und Vorlage lässt sich ein Board direkt erstellen. Der einfache Weg braucht weder eine Moduswahl noch einen weiteren Dialog.
4. Arbeitsvorlagen bieten zusätzlich Platzhalter, Rollen, Aufgaben, Übergaberegeln und optionale Backlog-Strukturen. Erst „Arbeitsablauf hinzufügen“ öffnet die Konfiguration. Die Auswahl ist bei jedem Erstellen zunächst aus.

## Im Entwurf zu prüfen

„Projektstart“ ist das Beispiel für einen optionalen Arbeitsablauf. Im Entwurf werden verknüpfte Inhalte beim Sichern als Layout zu Textkarten. Rollen sind einklappbar. Vor dem Anlegen zeigt die Vorschau alle Aufgaben und Ticketziele. Es startet keine Session. Zu klären sind mitgelieferte Vorlagen, projektübergreifende Nutzung und der Umgang mit relativen Dateiverweisen.

## Tickets

- [01 · Vorlagen verwalten](issues/01-verwalten.md)
- [02 · Mit einer Vorlage beginnen](issues/02-verwenden.md)
- [03 · Arbeitsablauf an einer Vorlage einrichten](issues/03-arbeitsablauf.md)
- [04 · Arbeitsvorlage prüfen und anwenden](issues/04-arbeitsvorlage.md)

[Gemeinsamer Clickdummy](../whiteboards/prototype/bibliothek/clickdummy.html)
