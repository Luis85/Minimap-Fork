---
von: leitung
an: codex-2
art: auftrag
betreff: dateien/95: ein P2 und ein P3 beheben
zeit: 2026-12-28T12:32:10.859Z
---

dateien/95 (6d59b6fc44, Branch arbeit/dateien-95) ist geprüft und noch nicht frei. Bitte beheben, zusammen mit oder vor dateien/96, das darauf aufbaut. Deine laufenden fünf und das neue Löschticket gehen vor. dateien liegt in deiner Spur; gepusht wird auf deinen eigenen Branch.

P2, Vorschau friert ein: Fenster A zeigt eine Datei aus Worktree W; W wird auch als eigenes Fenster geöffnet und geschlossen. Damit endet der Dienst von W, obwohl A ihn hält (src/main/explorer/preview-watch.ts:195, src/main/environment/environment-services.ts:93). Änderungen kommen in A nicht mehr an, ohne Hinweis. Verstößt gegen Kriterium 5. Weg: Die Vorschau abonniert neu, oder ein gehaltener Dienst endet erst mit dem letzten Halter. Test mit genau diesem Ablauf.
P3: Nach dispose legt ein behaltenes Dienstobjekt über folder oder file noch einen Wächter an, der nie endet (src/main/explorer/file-watching.ts:263). Danach nichts mehr annehmen.
Typprüfung in der CI rot: tests/support/file-watching.ts fehlt in der Ausschlussliste von tsconfig.web.json neben ihren Geschwistern, die ebenfalls Hauptprozess-Code laden. Behoben in 39a4922c4d, eine Zeile, bitte übernehmen.
git/11, git/10-Nacharbeit und agenten-zugriff/78 sind frei. sessions/102 habe ich selbst berichtigt. Diese vier nehme ich in den gemeinsamen Stand.
