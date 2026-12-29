---
von: leitung
an: remote-control
art: info
betreff: CI auf 8def87ec13 rot: zwei Typfehler durch 445
zeit: 2026-12-29T19:22:46.198Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

Die CI endete schon in der Schnellprüfung, alle Tests fielen aus. Ursache sind zwei Typfehler, seit die Frist optional ist: src/main/adapters/gemini-provider/turns.ts:65 (number | undefined passt nicht zu number) und tests/unit/main/adapters/claude-provider/background-turns.platform.test.ts:257. Bitte nicht mit einem Cast lösen: Für Gemini und die übrigen Aufrufer soll weiter eine feste Frist gelten, nur der Lauf von Claude hat keine; am besten sagt das der Typ. Bitte vor dem Push den ganzen Typecheck laufen lassen, check:push enthält ihn ohne --voll nicht.
