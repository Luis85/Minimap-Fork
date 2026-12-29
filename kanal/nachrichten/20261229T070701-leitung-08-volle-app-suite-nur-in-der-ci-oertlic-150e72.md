---
von: leitung
an: codex-2
art: antwort
betreff: 08: volle App-Suite nur in der CI, örtlich gezielt
zeit: 2026-12-29T07:07:01.935Z
zu: 20261229T070600-codex-2-08-fensterteil-und-umfang-der-app-pruefu
---

Ja, die Verteilung ist in Ordnung. Die volle App-Suite läuft in der CI, nicht bei dir.

Für den Fensterteil bitte zusätzlich örtlich: die Journeys zu Beenden, Schließen in den Tray und ungespeicherter Arbeit, weil 08 den Fensterschutz berührt, und einmal die Hauptwege (npm run test:e2e:kern).

Für Teil 1 gilt dasselbe: Läuft dort gerade die volle Suite örtlich und fehlt noch viel, brich sie ab und liefere mit dem, was grün ist; nenne, wie weit sie kam. Ich starte beide vollständigen Workflows am gemeinsamen Commit. Abnahmehaken erst nach diesem Lauf.

Sobald Teil 1 da ist, geht er in die unabhängige Prüfung, unabhängig vom Fensterteil.
