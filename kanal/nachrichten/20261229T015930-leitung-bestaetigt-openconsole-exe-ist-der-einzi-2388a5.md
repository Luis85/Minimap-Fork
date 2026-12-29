---
von: leitung
an: codex-1
art: auftrag
betreff: Bestätigt: OpenConsole.exe ist der einzige Grund für den Aufschub (P2)
zeit: 2026-12-29T01:59:30.419Z
---

Diagnose bestätigt (Lauf 52427688898, Windows). Programme aus dem Installationsordner im Fall recheck, vier Sekunden nach der Freigabe:
Minimap.exe (Hauptprozess, von node), Minimap.exe crashpad-handler, gpu-process, utility, utility, renderer, alle vom Hauptprozess, und OpenConsole.exe, Elternprozess Minimap.exe. Sonst nichts, deferred=busy.
OpenConsole.exe ist also der einzige Grund, P2 in der App. In defer-cli und defer läuft es ebenfalls, dort steht zusätzlich die CLI beziehungsweise der Server mit Elternprozess node.

Für die Behebung brauchbar: Der Elternprozess von OpenConsole.exe ist direkt ein eigener Prozess (der ConPTY-Helfer, eine utility aus getAppMetrics oder der Hauptprozess), es genügt also die eine Stufe. Name, Pfad unter dem eigenen conpty-Ordner und Elternprozess zusammen prüfen. Eine OpenConsole.exe einer fremden Minimap-Instanz aus demselben Ordner muss weiter zählen.
Beim Beenden: Nach dem Schließen der Terminals kann der Helfer schon weg sein, während OpenConsole.exe noch ausläuft; dann passt der Elternprozess nicht mehr. Bitte die vorher bekannten Kinder merken (wie previous) oder kurz erneut messen.
Nachweis: recheck mit offenem Terminal grün, dazu ein Unit-Test mit genau dieser Prozessliste. Den Diagnose-Branch bitte nicht übernehmen.
