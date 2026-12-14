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

## Tickets

[issues/](issues/)
