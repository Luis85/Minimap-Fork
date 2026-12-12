---
stage: build
---

# 198: Windows-Pakettest auf seine eigene Instanz begrenzen

**What to build:** Der Starttest des Windows-Pakets verwendet einen festen Port und erfasst bei der Suche nach Restprozessen auch andere Instanzen desselben Pakets.

**Type:** bug

**Status:** ready-for-agent

## Was passiert

Die Prüfung auf einen Pfadpräfix unter win-unpacked reicht nicht, um Prozesse dem eigenen Testlauf zuzuordnen. Der Abbau könnte fremde Fenster schließen oder fremde Prozesse beenden.

## Entscheidungen

1. Den DevTools-Port der eigenen Instanz dynamisch ermitteln. Kein Zugriff auf fremde Fenster.
2. Prozessidentität und Zugehörigkeit prüfen. Kein pauschales Aufräumen nach Installationspfad. Ohne sicheren Nachweis keinen fremden Prozess beenden.
3. Das bisherige Zeitbudget und die Prüfung auf echte Ausgabe und verbliebene Prozesse beibehalten. Ein Fehler beim Schließen muss erkennbar bleiben.

## Abnahmekriterien

- [ ] Ein Test mit zwei Instanzen desselben Pakets unterscheidet den eigenen Lauf vom fremden.
- [ ] Bei einer nicht mehr passenden Prozessidentität bleibt der Prozess unberührt.
- [ ] Der Pakettest unter Windows liest echte Terminalausgabe und beendet sich ohne Restprozess des Testlaufs.

## Comments

- 2026-12-12, erster Lauf unter hoher Last. Die Terminalzeile war sichtbar, das Ende blieb innerhalb der Frist unbestätigt. `artifacts/waves/win-smoke.log`. Die Prüfung von Prozesspfaden und Port stammt bereits von der Basis.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `e4da4793b`. Die dynamische CDP-Adresse gehört zur gestarteten App. Der Testläufer verwendet ein eigenes Windows-Job-Objekt, keine Prozessauswahl anhand des Paketordners. Sechs gezielte Tests bestanden. Wiederholung des isolierten Pakettests unter Windows: Terminalausgabe erkannt, App beendet, kein Restprozess (Exit 0).
