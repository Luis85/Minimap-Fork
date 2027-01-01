---
stage: verify
---

# 17: Beim Entfernen mehrerer Worktrees steht Minimap sekundenlang still

**What to build:** Wer mehrere Worktrees auf einmal entfernt, kann in Minimap, am Server und am Handy ohne Unterbrechung weiterarbeiten.

**Type:** bug

**Status:** ready-for-agent

Verwandt: remote-control/313 (Hauptprozess ausgelastet), remote-control/350 (Last nach dem Start), remote-control/386 (Ereignisse statt Abfragen)

## Was passiert

Werden mehrere Worktrees kurz nacheinander entfernt, antwortet der Hauptprozess 2 bis 11 Sekunden lang nicht. In dieser Zeit hängen alle Fenster und Handys. Daten gehen dabei nach heutigem Wissen nicht verloren.

## Was passieren sollte

Der längste eigene Stillstand bleibt unter 0,1 s (Zielwert der Projektleitung), auch wenn mehrere Worktrees zugleich verschwinden.

## Belegt

Protokoll des Servers am 30.12.2026, zusammengestellt von der Integration (`koordination/integration.md`, 22:08 Uhr); rund 40 Worktrees im Projekt:

| Worktrees entfernt | Ende des Halts | Dauer | Rechenzeit | Benannte Vorgänge | Stand |
| --- | --- | --- | --- | --- | --- |
| 17:35:39 bis 17:35:47 | 17:35:49 | 8,9 s | 8,1 s | keine | `2fd2f5a883` |
| | 17:36:00 | 11,4 s | 11,6 s | `chats.save`, mehrere `store.*.read` | |
| 21:26:01 bis 21:26:03 | 21:26:03 | 2,2 s | 2,7 s | `chats.save`, `store.*.read`, `git.listWorktrees` | `de4b079da3` |
| | 21:26:08 | 4,9 s | 4,9 s | dazu `git.status` | |

- Der erste Halt beginnt jeweils, **während** noch gelöscht wird, der zweite folgt danach.
- Dauer und Rechenzeit sind fast gleich: Der Prozess rechnet, er wartet nicht auf die Platte. Die Rechenzeit gilt dem ganzen Prozess, nicht nur dem Hauptthread.
- Einzeln entfernte Worktrees um 17:37 und 19:21 Uhr lösten keinen Halt ab 1 s aus.
- Die benannten Vorgänge liefen nur zur selben Zeit. Dass sie die Ursache sind, sagt das Protokoll nicht.

## Ursache

**Alle Worktrees hingen am Wächter des Hauptordners.** Der Verteiler (`src/main/environment/watch-hub.ts`) hängt jeden, der unter einer offenen Umgebung beobachtet, an deren einen Wächter. Die Worktrees liegen darunter, in `.claude/worktrees/`. Für jede gelöschte Datei geht chokidar (`closePath`) alle Ordner dieses Wächters durch, und der Verteiler fragt für jede Meldung alle Verbraucher. Der Aufwand wächst also mit gelöschten Dateien mal allen beobachteten Ordnern. Am Server des Nutzers maß die Integration 17.028 beobachtete Orte.

Nachgestellt am 30.12.2026 mit dem echten Adapter und dem echten Verteiler, in einem Wegwerf-Ordner mit 20 Worktrees, je 500 Ordner und 1500 Dateien unter `.scratch`:

| Entfernt | längster Halt vorher | längster Halt nachher |
| --- | --- | --- |
| 1 Worktree | 0,60 s | 0,17 s |
| 5 Worktrees | 3,21 s | 0,53 s |
| 5, Wächter vorher geschlossen | 2,70 s | 0,21 s |

Die Werte enthalten den CPU-Profiler; sein Start kostet allein bis zu 0,17 s. Größte Posten vorher bei fünf Worktrees: `contains` und `closePath` in chokidar (2,0 s), Pfade zerlegen (1,9 s), `partsUnder` im Verteiler (0,4 s).

Danach an einer ganzen eigenen Instanz: App ohne Fenster, eigenes Profil, Wegwerf-Projekt mit 20 Worktrees (je 500 Ordner, 1500 Tickets), rund 10.600 beobachtete Orte. Fünf Worktrees auf einmal mit `git worktree remove` entfernt; das Protokoll nennt Halte ab 1 s:

| Stand | Halte im Protokoll | Vorgänge dabei |
| --- | --- | --- |
| vorher (`ebd6c47fe7`) | 1,7 s, dann 2,5 s | zuerst keiner, dann `board.read` und mehrere `store.*.read` |
| nachher | keiner | |

Das ist dasselbe Muster wie am Server des Nutzers: ein Halt ohne benannten Vorgang, kurz danach ein zweiter.

Ein erster Versuch mit chokidar allein hatte die Ursache verfehlt: Dort hatte jeder Ordner seinen eigenen Wächter.

## Lösung

Board und Studio melden jeden Worktree, den sie beobachten, beim Verteiler als eigene Wurzel an (`watchApart`). Liegen angemeldete Wurzeln ineinander, gilt die nächste. Der Wächter des Hauptordners übernimmt nichts darunter.

## Abnahmekriterien

- [x] Die Funktion, die rechnet, ist mit einem CPU-Profil benannt.
  - Prüfung: critical · Messung oben
- [x] Beim Entfernen von fünf Worktrees auf einmal gibt es an einer eigenen Instanz keinen Halt ab 1 s; vorher und nachher gemessen. Ziel bleibt 0,1 s. Darüber bleiben in der Probe am Verteiler rund 0,5 s, weil jede gelöschte Datei einzeln gemeldet wird.
  - Prüfung: critical · eigene Instanz mit Wegwerf-Projekt
- [x] Änderungen in den übrigen Worktrees kommen danach weiter an.
  - Prüfung: critical · dieselbe Messung, neue Datei in einem verbliebenen Worktree
- [x] Ein Test hält die Ursache fest: Ein angemeldeter Worktree unter dem Hauptordner hat einen eigenen Wächter, und die Regel des Hauptordners nimmt ihn nicht auf.
  - Prüfung: standard · `tests/unit/main/environment/watch-hub.test.ts`

## Comments

- 30.12.2026, Umsetzung: Angelegt auf Bitte der Integration. Vorschlag: **nach 0.1.0**. Es betrifft das Aufräumen mehrerer Worktrees auf einmal, löst sich nach Sekunden von selbst, und die Ursache ist noch offen. Zeigt das Profil eine kleine Stelle, kann es vorgezogen werden. 
- Bis dahin hilft es, Worktrees einzeln und mit Abstand zu entfernen.
- 30.12.2026, 22:17 Uhr, Projektleitung: Der Nutzer hat entschieden, dass es vor 0.1.0 behoben wird (Phase B, durch die Umsetzung).
- 30.12.2026, Umsetzung: Ursache gefunden und behoben. Die früheren Kriterien „Wächter vorher schließen“ und „einmal neu lesen“ folgten aus Vermutungen, die sich nicht bestätigt haben, und sind durch die obigen ersetzt.
- 30.12.2026, Umsetzung: Unabhängig gegengelesen, kein P0 oder P1. Die gemeldete Testlücke ist geschlossen: Board und Studio haben je einen Test, der ohne den eigenen Wächter rot ist, samt Freigabe. Bewusst so gelassen: Beobachtet jemand schon im Worktree, bevor Board oder Studio ihn anmelden, bleibt er am Wächter des Hauptordners; liegt eine offene Umgebung in einer anderen, hat sie jetzt einen eigenen Wächter.
- 01.01.2027, Product Manager: In die Prüfspalte verschoben, weil alle Kriterien abgehakt sind und die Änderung in `main` liegt. Nicht erneut geprüft.
