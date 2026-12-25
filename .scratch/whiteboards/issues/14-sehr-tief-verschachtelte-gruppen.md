# 14: Sehr tief verschachtelte Gruppen leeren die Seitenleiste der Whiteboards

**What to build:** Eine Bibliothek mit Tausenden ineinander liegender Gruppen zeigt die Seitenleiste vollständig oder gekürzt mit Hinweis, statt leer zu bleiben.

**Type:** bug

**Blocked by:** None - can start immediately

**Status:** ready-for-agent

`groupRows` (`src/renderer/src/whiteboards/group-rows.ts`) ruft sich je Ebene selbst auf. Liegen in `.minimap/whiteboards/index.json` sehr viele Gruppen ineinander, endet das in „Maximum call stack size exceeded“, und die Liste in der Seitenleiste bleibt leer. Eine Grenze für die Tiefe gibt es beim Lesen nicht. Von Hand legt niemand so viele Ebenen an; eine fremde oder beschädigte Datei in einem Projekt kann es auslösen. An der Datei und an den Whiteboards geht nichts verloren.

## Abnahmekriterien

- [ ] Mit 10 000 ineinander liegenden Gruppen wirft `groupRows` nicht. Die Liste zeigt alle Gruppen oder bis zu einer festen Tiefe, dann mit einem Hinweis in Worten.
  - Prüfung: standard · Unit-Test mit 10 000 Ebenen, ohne die Behebung rot · test
- [ ] Die übrigen Leser des Gruppenbaums (`src/shared/whiteboards/group-tree.ts`, Übersicht, Auswahl der übergeordneten Gruppe) halten dieselbe Datei aus, ohne dass das Fenster stehen bleibt.
  - Prüfung: standard · Unit-Test je Leser mit derselben Datei; gemessene Zeit im Kommentar · test
- [ ] Bis zur üblichen Tiefe ändert sich an Reihenfolge, Einrückung und Zählern nichts.
  - Prüfung: standard · die bestehenden Fälle in `group-rows.node.test.ts` unverändert grün · test

## Comments

- 2026-12-25, Befund aus dem Review des App-Rahmens (`rahmen-main-79.md` auf `pr-369/reviews`, P2). Der Fehler steckt in `main` und kam mit Pull Request #79. Nachgemessen nur an der Funktion in Node 24: 2 000 Ebenen gehen in 251 ms, 3 000 werfen. Die Grenze in der App kann darunter liegen; in der laufenden App ist es nicht nachgestellt.
