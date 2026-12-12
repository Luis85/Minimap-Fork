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
- [x] Bei einer nicht mehr passenden Prozessidentität bleibt der Prozess unberührt.
- [x] Der Pakettest unter Windows liest echte Terminalausgabe und beendet sich ohne Restprozess des Testlaufs.

## Comments

- 2026-12-12, erster Lauf unter hoher Last. Die Terminalzeile war sichtbar, das Ende blieb innerhalb der Frist unbestätigt. `artifacts/waves/win-smoke.log`. Die Prüfung von Prozesspfaden und Port stammt bereits von der Basis.

- 2026-12-12, Gebaut in Welle 4, Prüfung am Ende. `e4da4793b`. Die dynamische CDP-Adresse gehört zur gestarteten App. Der Testläufer verwendet ein eigenes Windows-Job-Objekt, keine Prozessauswahl anhand des Paketordners. Sechs gezielte Tests bestanden. Wiederholung des isolierten Pakettests unter Windows: Terminalausgabe erkannt, App beendet, kein Restprozess (Exit 0).

- 2026-12-12, `df9d1d553`, `8470a885b` und `c219a25d2` prüfen die Browserkennung auch nach dem Verbindungsaufbau und begrenzen HTTP, WebSocket und Seitenauswertung auf die verbleibende Zeit. 20 gezielte Fälle bestanden.

- 2026-12-12, Integrierter Stand `46a3b850a` unter Windows x64. `npm run check` mit `MINIMAP_TEST_WORKERS=3` bestanden, 773 Dateien, 9.083 Tests bestanden und 36 übersprungen. Typprüfung, Lint, Build, Einstiegsbudget und gemessene Qualität grün. `npm run quality:change -- --base 47ca5910c` bestanden, keine neue Komplexität, Duplikate oder toter Code. Der erste Gesamtlauf meldete viermal `Failed to start threads worker` bei 8.965 bestandenen Tests. Die vier Dateien bestanden auf Basis und Zweig mit je 83/83. Die sechs Zeitüberschreitungen im Schnelllauf betrafen Setup, Epics und die Unix-Simulation. Die drei Dateien bestanden auf beiden Ständen mit je 66/66. Die vier verletzten Testgrenzen und die auffälligen Funktionen im ersten Audit wurden korrigiert.
