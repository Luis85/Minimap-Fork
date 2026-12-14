---
title: "Hotkeys anzeigen"
description: "Ich möchte wenn der Nutzer in der Anwendung die Taste \"?\" drückt eine Übersicht aller existierender Hotkeys aus der Anwendung zu sehen bekommt"
epic: "early-access-release"
---

# Hotkeys anzeigen

## Ziel

Nachschlagen steht im Vordergrund: Wer `?` drückt, kennt die App meist schon und will schnell wissen, wie das Kürzel für eine bestimmte Aktion war. Entdecken (neue Nutzer merken, dass es Kürzel gibt) ist ein willkommener Nebeneffekt, aber kein eigenes Ziel. Daraus folgt: Die Übersicht braucht einen Filter und eine Gliederung nach Bereichen, aber keine Einführung und keine Tour.

## Öffnen

- `?` öffnet die Übersicht, wenn der Fokus **nicht** in einem Textfeld, einem Editor oder einem Terminal liegt. Dort bleibt `?` ein Zeichen; im Terminal geht es wie jede andere Taste an `claude` (Zurückhaltung gegenüber Claude Code).
- Ein Kürzel mit Modifier geht überall, auch aus dem Terminal: Vorschlag **Cmd+/** (macOS) bzw. **Ctrl+/** (Windows, Linux). Beim Bau ist zu prüfen, ob Claude Code Ctrl+/ unter Windows selbst nutzt; ist das so, kommt ein anderes freies Kürzel.
- Menüeintrag **Hilfe → Tastenkürzel** mit diesem Kürzel.

## Inhalt und Anordnung

- Die Übersicht zeigt alle drei Arten von Kürzeln: Befehle mit Modifier aus dem Befehls-Register, Kürzel, die nur an einem Ort gelten (`/` im Board, Pfeiltasten im Raster, Esc in der Leseansicht …), und die Terminal-Tasten unter Windows (`docs/user-flows.md`, Abschnitt 22).
- Gegliedert nach Bereichen: Allgemein, Suche, Gehe zu, Felder, Raster, Explorer und Session-Baum, Board, Ansicht, Terminal.
- Nur die Kürzel des eigenen Systems: Cmd unter macOS, Ctrl unter Windows und Linux; Kürzel nur für ein System (Cmd+Q, Terminal-Tasten unter Windows) nur dort. Keine zweite Spalte für das andere System.
- Keine Hervorhebung „gilt gerade hier“ nach Fokus.
- Ein Filter oben mit Fokus beim Öffnen. Er findet nach Aktion, Bereich und Taste („shift+r“).
- **Eine Spalte**, ein Dialog im Rahmen der Suche (`SearchDialog.vue`), etwa 600 px breit; die Liste scrollt.
- **Ort als zweite Angabe:** Gilt ein Kürzel nur an einem Ort, den die Überschrift nicht schon nennt, steht der Ort grau hinter der Aktion („Zurück ins Raster · Leseansicht, Vorschau“, „Sessions suchen · Session-Baum“).
- Tasten als Kappen (`.key-hint`), beschriftet wie Menü und Tooltips (`keyLabel()` in `src/shared/command-keys.ts`: „Cmd+Shift+R“).
- Clickdummy: [prototype/uebersicht/](prototype/uebersicht/README.md).

## Tickets

[issues/](issues/)
