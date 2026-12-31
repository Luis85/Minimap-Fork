# 18: Eine offene Handyseite lastet den Server dauernd aus

**What to build:** Wer Minimap am Handy offen lässt, belastet den Rechner damit kaum: Unverändertes prüft der Server nicht immer wieder neu.

**Type:** bug

**Status:** ready-for-agent

Verwandt: remote-control/213 (gemerkte Akten), remote-control/350 (Last nach dem Start), remote-control/386 (Ereignisse statt Abfragen), git/14 (Sicht je Aufrufer), performance/17

## Was passiert

Ist die Seite an einem Gerät offen, rechnet der Server in Schüben von rund 7 bis 10 s etwa alle 15 s, mit 150 bis 200 % eines Kerns. Im Mittel sind das 55 bis 110 % eines Kerns, auch wenn niemand etwas tut. Mit jedem Worktree und jeder Akte wird es mehr.

## Was passieren sollte

Bei offener Seite ohne Änderung höchstens 5 % eines Kerns (Zielwert der Projektleitung). Je Durchgang wird jeder Ordner höchstens einmal gelesen und jeder Pfad höchstens einmal geprüft.

## Belegt

Am Server des Nutzers auf `61919af35c`, am 31.12.2026 nur gelesen:

- Es ist kein Leerlauf: Am Port der Fernsteuerung standen durchgehend fünf Verbindungen. Welches Gerät dahinter steht, ist nicht geprüft.
- 10 bis 20 Minuten nach dem Start war die Last unverändert, es ist also nicht der Anlauf.
- Hauptthread 63 %, vier Dateithreads je rund 10 %, der Thread für die Claude-Verläufe 8 % eines Kerns (Mittel über 32 s).

Der echte Dienst der Pull Requests einzeln gemessen, über denselben 47 bis 48 Worktrees mit je rund 50 bis 120 Akten, Speicher warm, nichts geändert:

| Ein Lesen der Liste | Dauer | Rechenzeit |
| --- | --- | --- |
| Besitzer am Rechner | 0,24 s | 0,4 s |
| Gerät, ein Pull Request in der Antwort | 1,5 bis 1,9 s | 2,4 bis 2,9 s |
| Gerät, 123 in der Antwort | 3,4 bis 3,8 s | 5,3 bis 5,8 s |
| dasselbe auf `de4b079da3` | gleich | gleich |

**Nicht neu:** `de4b079da3` ist genauso langsam. Die Stelle kam mit git/14 (`faa1714a16`). Die 6 bis 10 % vom 30.12. passen zu einer Zeit ohne offene Seite (vermutet; Prüfweg: Last messen, während kein Gerät verbunden ist).

## Ursache

1. **Jede Kopie wird einzeln geprüft.** `collect` in `src/main/pull-requests/files.ts` fragt für ein Gerät je Akte und je Worktree `view.shutEntry`, ob sie gesperrt ist. Der gefragte Pfad ist in jedem Worktree derselbe: rund 4000 Fragen zu gut 100 Pfaden. Jede Frage löst den Pfad auf der Platte auf und sieht nach allen Ordnern darüber. Für den Besitzer entfällt das.
2. **Dazu je Pull Request in der Antwort** die Pfade seiner Tickets, einzeln gefragt (bei 123 Pull Requests rund 2900 Pfade).
3. **Der Takt:** `useLive` (`src/renderer/src/phone/composables/use-live.ts`) lädt auch bei stehendem Strom alle 15 s neu (`WITH_STREAM_MS`). Genauso lange gilt die Zuordnung der Chats zu Pull Requests (`FRESH_MS` in `src/main/device-sessions/pull-links.ts`), die Liste der Pull Requests nur 5 s (`LIST_FRESH_MS` in `pulls.ts`). So trifft jedes Nachladen auf einen abgelaufenen Stand.

Nebenposten: Die Sessionliste des Agent SDK öffnet mehrmals je Schub alle Claude-Verläufe des Projekts, je Lauf rund 0,1 s in einem eigenen Thread.

**Ausgeschlossen:** Weckungen (keine hört auf Verknüpfungen), Merges seit `de4b079da3`.

**Offen:** wie viele Lesevorgänge ein Schub am Server genau enthält. Nach Dauer und Rechenzeit sind es mehrere.

## Vorschlag

- **Schritt 1, klein:** je Durchgang jeden Pfad nur einmal fragen, am besten den Ordner als Ganzes (`closedInRepositoryFolder` gibt es dafür schon). Als Versuch in einer Kopie gemessen, nur für Punkt 1: ein Pull Request 1,9 → 0,34 s, 123 Pull Requests 3,6 → 2,9 s. Die Prüfung selbst bleibt gleich streng.
- **Schritt 2, klein:** dasselbe für die Pfade der Tickets.
- **Schritt 3, mittel:** Der Stand gilt, bis sich an Akten, Worktrees oder Branches etwas ändert, statt nach Sekunden abzulaufen. Ohne diesen Schritt ist der Zielwert von 5 % wahrscheinlich nicht zu erreichen: Schon das Lesen als Besitzer kostet 0,4 s Rechenzeit. Überschneidet sich mit remote-control/386.

Die Schritte 1 und 2 ändern voraussichtlich nur `src/main/pull-requests/` und `src/main/git/repository-view.ts`, keine der Dateien, die auf den gemeinsamen Stand warten.

## Acceptance criteria

- [ ] Ein Lesen der Liste für ein Gerät fragt jeden Pfad höchstens einmal, gleich in wie vielen Worktrees die Akte liegt.
  - Prüfung: critical · Unit-Test zählt die Fragen bei mehreren Worktrees · `src/main/pull-requests/files.ts`
- [ ] Eine gesperrte Akte und ein gesperrtes Ticket fehlen für ein Gerät weiterhin, auch wenn die Sperre erst zwischen zwei Durchgängen dazukommt.
  - Prüfung: critical · Unit-Test mit gesperrtem Pfad und mit geänderter Liste der Zugangsdaten
- [ ] Ohne Änderung liest ein erneuter Abruf keinen Worktree neu.
  - Prüfung: review · Unit-Test zählt die Ordnerlesungen
- [ ] Bei offener Seite ohne Änderung braucht eine eigene Instanz mit 40 Worktrees im Mittel über zwei Minuten höchstens 5 % eines Kerns.
  - Prüfung: review · Messung an einer eigenen Instanz mit Wegwerf-Profil, vorher und nachher im Ticket
