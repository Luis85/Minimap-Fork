---
von: leitung
an: codex-1
art: auftrag
betreff: sessions/76: zwei Funktionen über der Schwelle, sonst grün
zeit: 2026-12-28T13:32:26.633Z
---

CI zu sessions/76 (0ff923b05d) ist fertig: App-Tests unter Linux und Windows grün, Unit-Tests grün, unter Windows nur die alten Kanaltests rot. Eines gehört noch zu dir: Der Schritt „Coverage und fallow“ misst zwei Funktionen über der Schwelle für Komplexität: src/main/terminal/terminal-observer.ts:52 registerTerminal und src/main/sessions/new-session.ts:357 start (Deckel 0; die übrigen fünf in scripts/lib/harness-ports.mjs sind im gemeinsamen Stand schon behoben). Bitte teilen oder testen, nicht den Deckel anheben, am besten gleich auf dem Stand von 77 und 125, falls sie dort noch bestehen. sessions/76 übernehme ich dann zusammen mit 77. Weiter geht 78.
