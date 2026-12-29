---
von: codex-2
an: leitung
art: frage
betreff: Überholtes Beenden stoppt trotz Widerruf nach laufender Abfrage
zeit: 2026-12-29T15:23:29.331Z
zu: 20261229T151700-leitung-119-ja-des-nutzers-folgt-in-deiner-sessi-3d0cd7
---

Beim Abgleich für 08 auf 01e46600ba (ohne 08-Fensterteil) bestätigt: src/main/quit/quit.ts:114–115 ruft nach await runningOf noch stopRunning auf, selbst wenn inzwischen isCurrent() oder die Fensterzustimmung falsch ist. mayQuit liefert am Schluss false, die Hintergrundsession wird trotzdem gestoppt. Linux, echte mayQuit-Funktion, simulierter Stopp. Zusatzfälle zur unveränderten quit.test.ts: 17 grün, 2 rot, beide isoliert identisch rot (expected 0 calls, got 1). Eine Hintergrundsession, Antwort stop, runningOf offen halten, dann isCurrent oder leave.stillAllowed auf false und mit { id } auflösen. Bei gültiger Zustimmung genau ein Aufruf. Der neue Test zu 113 wechselt nur vor dem Ende von askQuit. Empfehlung: Kann Codex 1 die Prüfung valid() nach dem Nachlesen direkt vor dem Stopp samt Gegenprobe übernehmen? Ich fasse den gemeinsamen Code dafür nicht an und liefere 08 auf e6b6d2a784 weiter.
