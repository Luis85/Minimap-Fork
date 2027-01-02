---
stage: verify
---

# 46: Typprüfung, ESLint und Vitest stellen sich in die Warteschlange

**What to build:** Auch eine einzeln gestartete Typprüfung, ESLint und Vitest warten, bis auf dem Rechner genug Speicher frei ist, so wie `check:fast` und `build` es schon tun.

**Blocked by:** None

**Type:** bug

**Status:** ready-for-agent

`npm run typecheck` und ein direkter Aufruf von ESLint stehen nicht in der Liste der Befehle, die sich in die Warteschlange des Rechners stellen (`AGENTS.md`, „Machine queue“). Mehrere Sessions auf einem kleinen Rechner starten sie darum gleichzeitig.

Gemessen am 30.12.2026, 19:49 Uhr, auf einem Rechner mit 7,7 GB: Eine Typprüfung (2,2 GB), ESLint (1,5 GB) und ein Build (1 GB) liefen nebeneinander. Verfügbar blieben 1,1 GB, 5,1 GB waren ausgelagert. Claude Code beendete wartende Hintergrundbefehle einer Session. Eine Minute später waren wieder 3,6 GB verfügbar.

- [x] `npm run typecheck` und `npm run lint` warten in der Warteschlange, bis ihr Anteil an Speicher und Kernen frei ist, und nennen, worauf sie warten.
  - Prüfung: review · Unit-Test je Befehl
- [x] Startet ein Befehl aus der Warteschlange sie als Teilschritt, warten sie nicht auf ihn.
  - Prüfung: critical · keine gegenseitige Blockade · Unit-Test
- [x] Die Anleitung nennt für ESLint über einzelne Dateien einen Weg, der auch wartet.
  - Prüfung: standard · `AGENTS.md`
- [x] Ein direktes `npx vitest run …` wartet ebenso; die Beobachtung (`test:watch`) nicht.
  - Prüfung: review · Probe mit dem echten Befehl
- [x] Auf einem kleinen Linux-Rechner läuft eine große Prüfung zur Zeit, unter derselben Sperre wie `flock` von Hand. Darunter gestartet, wartet ein Befehl nicht auf sich selbst.
  - Prüfung: critical · keine gegenseitige Blockade · Test mit echten Prozessen
- [x] Endet der Inhaber oder ein Wartender hart, ist die Sperre frei.
  - Prüfung: critical · Test mit echten Prozessen
- [x] Unter Windows, macOS, in der CI und auf einem großen Rechner hält die Sperre niemanden auf.
  - Prüfung: review · Test, Plattform-Suite

## Comments

- 30.12.2026, Umsetzung: Angelegt auf Wunsch der Projektleitung, nur festgehalten. Offen für die Einordnung: Ein direkter Aufruf von `node_modules/.bin/eslint` lässt sich nicht abfangen, dafür bräuchte es einen eigenen Befehl. Verwandt mit 45.
- 30.12.2026, 22:29 Uhr, Projektleitung: Der Nutzer hat zugestimmt, es wird gebaut. Eine Sperre für den ganzen Rechner, dieselbe wie `~/.cache/minimap-schwerer-lauf.lock`, keine zweite daneben.
- 30.12.2026, Umsetzung: Gebaut. Die Warteschlange (Marken) bleibt für alle Rechner. Auf einem kleinen Linux-Rechner kommt davor immer zuerst die Sperre, dann die Marke; andersherum könnten zwei Befehle aufeinander warten. Ein großer Rechner lässt weiter mehrere zugleich laufen, soweit ihr Bedarf passt. Oxlint über alles läuft mit `npm run lint` jetzt unter der Speichergrenze aus remote-control/329 und kann den Rechner nicht mehr füllen.
- Bekannt: Auch ein Test über eine einzelne Datei wartet auf einem kleinen Rechner, bis ein laufender Bau oder E2E-Lauf fertig ist. Ohne Warten: `MINIMAP_WARTESCHLANGE=aus`. Ein direktes `npx eslint` wartet nicht, weil ein Editor dieselbe Konfiguration lädt.
- 30.12.2026, Umsetzung: Unabhängig gegengelesen, kein P0 oder P1. Behoben: Ohne Schreibrecht am Ordner läuft die Prüfung ohne Warteschlange weiter, und ein abgebrochenes ESLint läuft nicht im Hintergrund weiter. Bewusst so gelassen: Wer `schwer.mjs` mit SIGKILL beendet, lässt die Prüfung ohne Sperre weiterlaufen (gilt schon immer); startet jemand die App selbst unter `flock`, bremsen darin nur die Marken; `test:pty` stellt sich nicht an.
- 30.12.2026, Umsetzung: Die einzelne Typprüfung ist von der Speichergrenze für kleine Rechner ausgenommen, sonst endete sie hier nach 47 s bei 3,1 GB. Gemessen ohne Grenze: 181 s, höchstens 3,4 GB, 1,4 GB blieben frei. Geht der Speicher des Rechners aus, endet sie vor der App.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
