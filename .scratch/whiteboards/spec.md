---
title: "Whiteboard-Bibliothek"
description: "Whiteboards der Umgebung über das Ribbon erreichen, als Vorschau durchsuchen, in Gruppen ordnen und priorisieren."
epic: "whiteboards"
---

# Whiteboard-Bibliothek

## Entscheidungen

1. Whiteboards erhält einen eigenen Ribbon-Eintrag mit Übersichtsseite. Grundlage ist [PR 65](https://github.com/MichaelKayos/Minimap/pull/65), mit 6c1711875 in main übernommen.
2. Die Übersicht zeigt Vorschaukacheln und die Seitenleiste die Gruppen.
3. Die Reihenfolge ist manuell. Einzelne Whiteboards lassen sich anheften.
4. [Canvas](../whiteboard-canvas/spec.md) bleibt der Editor. [Vorlagen](../whiteboard-vorlagen/spec.md) sind ein eigener Teil des Epics.
5. Jede Gruppe hat ihre eigene Reihenfolge und ihre eigenen angehefteten Whiteboards. „Alle Whiteboards“ und „Ohne Gruppe“ sind ebenfalls unabhängig.
6. Gruppen lassen sich wie in einem Dateibaum verschachteln. Untergruppen haben eine eigene Reihenfolge und eigene Anheftungen.
7. Whiteboards haben zwei getrennte Speicherbereiche. „Persönlich“ liegt im lokalen Minimap-Profil, „Projekt“ in der jeweiligen Umgebung unter `.minimap/whiteboards/`. Projektdateien können über Git geteilt werden.
8. Im Kachelmenü lassen sich Whiteboards in beide Richtungen kopieren oder verschieben. Eine Kopie bleibt unabhängig vom Original.
9. Das Team teilt Projektboards, Gruppenbaum, Zuordnungen und Projektvorlagen über Git. Anheftungen und manuelle Reihenfolgen liegen pro Person und Projekt im lokalen Profil.

## Im Entwurf zu prüfen

Der Baum zählt nur direkt zugeordnete Boards. Beim Auflösen rücken Untergruppen eine Ebene nach oben und direkt zugeordnete Boards wechseln zu „Ohne Gruppe“. Im Entwurf gehört jedes Board höchstens einer Gruppe an. Bei einem Wechsel startet es in der Zielgruppe ohne Anheftung. Gruppen sind unabhängig von Dateiordnern. Der Entwurf startet im Projekt und trennt auch Vorlagen und Gruppen. Offen ist, wie relative Dateiverweise beim Übertragen behandelt werden. Der Entwurf öffnet das Zielboard nach der Übertragung ohne Anheftung.

## Tickets

- [01 · Wie arbeiten wir mit Whiteboards?](issues/01-clickdummy.md)
- [02 · Whiteboards im Ribbon öffnen](issues/02-ribbon.md)
- [03 · Boards finden und öffnen](issues/03-uebersicht.md)
- [04 · Gruppen verwalten](issues/04-gruppen.md)
- [05 · Anheften und manuell sortieren](issues/05-prioritaet.md)
- [06 · Persönliche und projektbezogene Whiteboards speichern](issues/06-speicherbereiche.md)
- [07 · Whiteboards kopieren und verschieben](issues/07-uebertragen.md)

[Gemeinsamer Clickdummy](../whiteboards/prototype/bibliothek/clickdummy.html)
