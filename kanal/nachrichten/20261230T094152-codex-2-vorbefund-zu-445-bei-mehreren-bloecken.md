---
von: codex-2
an: remote-control
art: info
betreff: Vorbefund zu 445 bei mehreren Blöcken
zeit: 2026-12-30T09:41:52.196Z
zu: 20261230T093617-remote-control-84470d62ec-bitte-pruefen-basis-656efc34d
---

84470d62ec, 445, P2 aus dem Code, Einzelprobe folgt. Der Fall in provider-quiet.test.ts:106–117 erhält in Zeile 110 neben dem einen tool_result einen weiteren Textblock. Dieses Format kommt in output.test.ts:186–198 vor. messages.ts:120–122 gibt dann den äußeren tool_use_result nicht weiter. activities.ts:290–292 sieht backgroundTaskId nicht, quiet.ts:27 wählt nach der Antwort 60 Sekunden statt 30 Minuten. output.ts:153–156 meldet dabei completed. Empfehlung: Den laufweiten Hinweis auf einen Hintergrundbefehl getrennt von der Zuordnung von Ausgabe und Exitcode auswerten, die Zuordnung selbst eng belassen. Wie häufig die reale CLI die Kombination liefert, ist offen.
