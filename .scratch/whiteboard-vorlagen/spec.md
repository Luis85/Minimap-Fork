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
5. Vorlagen lassen sich gruppieren, kategorisieren, mit Labels versehen und favorisieren. Die Organisation ist über das Ordnersymbol oder das Kontextmenü erreichbar. Die einfache Erstellung behält ihren kurzen Weg.
6. Labels erscheinen auf den Kacheln als dezente, rahmenlose Tags mit einem vorangestellten #. Ein Klick filtert nach dem Tag. Nur aktive Tags, Fokus und Hover werden hervorgehoben.
7. Wie bei Whiteboards öffnen und schließen Pfeile die einzelnen Vorlagengruppen. Ein Knopf neben „Vorlagengruppen“ klappt alle Zweige zusammen oder auf.

## Im Entwurf zu prüfen

Eine Vorlage gehört im Clickdummy zu höchstens einer Vorlagengruppe und einer Kategorie, hat beliebig viele Labels und einen persönlichen Favoritenstern. Die Gruppen der Vorlagen sind unabhängig von den Boardgruppen. Bei mehreren Label-Filtern müssen alle gewählten Labels vorkommen. Kategorien und Labels entstehen direkt bei der Zuordnung.

„Projektstart“ ist das Beispiel für einen optionalen Arbeitsablauf. Im Entwurf werden verknüpfte Inhalte beim Sichern als Layout zu Textkarten. Rollen sind einklappbar. Vor dem Anlegen zeigt die Vorschau alle Aufgaben und Ticketziele. Es startet keine Session. Zu klären sind mitgelieferte Vorlagen, projektübergreifende Nutzung und der Umgang mit relativen Dateiverweisen.

## Tickets

- [01 · Vorlagen verwalten](issues/01-verwalten.md)
- [02 · Mit einer Vorlage beginnen](issues/02-verwenden.md)
- [03 · Arbeitsablauf an einer Vorlage einrichten](issues/03-arbeitsablauf.md)
- [04 · Arbeitsvorlage prüfen und anwenden](issues/04-arbeitsvorlage.md)
- [05 · Vorlagen organisieren](issues/05-organisation.md)
- [06 · Favoriten und Filter](issues/06-favoriten.md)
- [07 · Vorlagen in laufende Boards einfügen und teilen](issues/07-studio-vorlagen.md)

[Abgleich mit dem Produktstudio](../whiteboard-canvas/specs/produktstudio.md)

[Gemeinsamer Clickdummy](../whiteboards/prototype/bibliothek/clickdummy.html)
