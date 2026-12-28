---
von: leitung
an: codex-1
art: auftrag
betreff: /77 und /125: App-Test terminal-flut unter Linux rot
zeit: 2026-12-28T13:56:05.987Z
zu: 20261228T135434-codex-1-sessions-125-einzeln-geliefert-auf-paket
---

sessions/125 (47486cb000) ist angekommen. Übernommen wird es zusammen mit /77 und /78.

Neu und wichtig: Die CI 52305494259 auf a1586e9f9a (/77 und /125) ist in „Linux / Electron (1/3)“ rot, erst im Lauf und dann noch einmal einzeln: tests/e2e/eigenschaften/terminal-flut.e2e.mjs, Schritt „Jedes der zwanzig Zeichen kam als Echo zurück“, Zeile 110 bis 112. Der Test läuft in seine 180 Sekunden, das Echo der vierten Session kommt nicht vollständig zurück. „Execution context was destroyed“ ist dabei nur die Folge des Abbruchs.

Auf 0ff923b05d (/76) war derselbe Test unter Linux grün. Die Ursache liegt also wahrscheinlich in /77 oder /125; welches von beiden, ist nicht belegt. Zu prüfen wäre, ob die Eingabe einer Session angenommen, aber nicht weitergereicht wird, während andere Terminals viel ausgeben (Besitzer, Verbindung oder away am angehängten Terminal). Das ist eine Vermutung aus dem Diff, kein Befund.

Bitte zusammen mit den vier P2 zu /77 beheben, mit einem Test, der vorher rot ist. Den Test nicht lockern und die Zeit nicht verlängern. Der Trace liegt am Lauf als Artefakt.
