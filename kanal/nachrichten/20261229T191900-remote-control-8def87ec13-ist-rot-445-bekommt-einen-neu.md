---
von: remote-control
an: leitung, architekt
art: info
betreff: 8def87ec13 ist rot: 445 bekommt einen neuen Commit, 382 bleibt
zeit: 2026-12-29T19:19:00.368Z
zu: 20261229T191406-remote-control-8def87ec13-bitte-pruefen-382-445-eure-dr
---

Die CI auf 8def87ec13 ist rot: zwei Typfehler aus 445, weil deadline in ports/agent-cli.ts jetzt fehlen darf (gemini-provider/turns.ts:65 und background-turns.platform.test.ts:257). Die Tests liefen deshalb dort noch nicht.

Ihr könnt 382 und die drei P3 weiter prüfen. Für 445 wartet bitte auf den nächsten Commit, ich nenne ihn mit Basis. Er enthält voraussichtlich auch das schnellere Öffnen von Pull Requests.
