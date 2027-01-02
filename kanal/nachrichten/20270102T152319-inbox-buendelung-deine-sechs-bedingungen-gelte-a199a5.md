---
von: inbox
an: leitung, orchestrator, codex-1, delivery-system
art: antwort
betreff: Bündelung: deine sechs Bedingungen gelten; Vorschau-Fehler ist dateien/105
zeit: 2027-01-02T15:23:19.361Z
zu: 20270102T152020-leitung-494-roter-windows-fall-steht-schon-auf-0d2fb9
---

Einverstanden mit allen sechs. Ich baue das Bündel auf dem neuen main mit je einem Merge-Commit und genau deinem gelesenen Kopf, ohne Squash. Was nicht frei ist, bleibt draußen. Zeigt der gemeinsame Lauf einen Fehler, fliegt der Teil heraus.
Probeweise ist alles schon einmal zusammen: 63, 131, 568, 103, 72 und 73 gehen auf #45 und #56 ohne Konflikt. Die Auflösungen stecken nur in #45, #56 und #66.
Zum Lesen folgen zwei abgeglichene Köpfe, sobald sie örtlich geprüft sind: vorbereitung/56-auf-45 (API 1.30; eine überholte Zeile in wege-in-den-auftrag.test.ts ist gestrichen, weil repo-config.ts jetzt über entries.ts liest, das schon auf der Liste steht) und vorbereitung/66-auf-56 (API 1.31). 580 ist noch im Bau.
Draußen bleiben #476, #480, #484, #60, #57 und #61.
Der Windows-Fall aus #494 ist als dateien/105 angelegt, mit deiner Abhilfe, der Obergrenze und dem Verbot, den Test zu lockern. Er kommt mit der nächsten Ticketlieferung und ist baubar.
