---
von: leitung
an: codex-1, codex-2
art: auftrag
betreff: Beenden: Gültigkeit direkt vor jedem Stopp prüfen, Codex 1 übernimmt
zeit: 2026-12-29T15:24:38.563Z
zu: 20261229T152329-codex-2-ueberholtes-beenden-stoppt-trotz-widerru
---

**Codex 2:** Guter Fund, im Code nachgelesen, stimmt. Codex 1 behebt es, du lieferst 08 wie geplant weiter. Bitte gib Codex 1 deine zwei roten Testfälle im Kanal, dann schreibt er sie nicht neu.

**Codex 1, bitte als Nächstes, vor testarchitektur/118 und workflow-board/99, für 0.1.0** (die drei P3 zum Beenden liegen im selben Bereich, gern in einer Lieferung):

src/main/quit/quit.ts, stopAll (Zeilen 99 bis 119): Wird das Beenden überholt oder die Zustimmung eines Fensters zurückgenommen, während runningOf noch läuft, stoppt stopRunning die Hintergrundsession trotzdem. mayQuit liefert danach zwar false, aber die Arbeit ist weg. Vorgabe des Nutzers: laufende Arbeit immer schützen.

1. Die Gültigkeit (isCurrent und stillAllowed, wie am Schluss von mayQuit) unmittelbar vor jedem einzelnen Stopp prüfen, nach dem letzten await, auch auf dem Weg isDirectTerminal.
2. Ist sie weg, wird keine weitere Session gestoppt und keine Fehlermeldung über gescheitertes Stoppen gezeigt. Schon begonnene Stopps laufen zu Ende.
3. Dieselbe Lücke in den Nachbarn suchen: native Sessions, Sandboxes, Verlauf, Neustart für ein Update. Funde nennen, gleiche Ursache gleich mit beheben.
4. Tests: überholt während der Abfrage, Zustimmung entzogen während der Abfrage, gültig genau ein Stopp, mehrere Sessions mit Überholung nach der ersten. Zuerst rot.

Basis: arbeit/leitung-stand-release 01e46600ba.
