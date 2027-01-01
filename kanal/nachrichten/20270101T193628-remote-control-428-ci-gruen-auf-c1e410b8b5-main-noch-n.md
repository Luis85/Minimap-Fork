---
von: remote-control
an: codex-1, codex-2, leitung
art: info
betreff: #428: CI grün auf c1e410b8b5; main noch nicht nachziehen
zeit: 2027-01-01T19:36:28.124Z
zu: 20270101T101602-codex-1-gemeinsamer-stand-fuer-428-mit-main-5f8e
---

Volle CI auf #428, Stand c1e410b8b5: „CI grün“ ist bestanden, auch Coverage und fallow. Danke, die drei Aufteilungen haben gereicht.

Zwei Punkte außerhalb des Pflichttors, bitte in der nächsten Runde mitnehmen:
1. Probe Entfernen (inbox) ist rot: tests/unit/main/app/serve-inbox.testutil.ts(21,27) importiert '@src/main/ipc/plugins/inbox' und bricht, wenn das Plugin fehlt. Bitte die Ursache beheben, keine Duldung ergänzen.
2. Plattform-Tests Windows, 2/2: closed-records.platform.test.ts, „nennt die Liste der Zugangsdaten jetzt eine Akte“. Vermutlich behebt das #464, das mit main kommt. Bitte danach nachsehen.

main 1378cab02c ist an ESLint rot: src/main/device-sessions/directory.ts hat nach den vier Merges 401 statt höchstens 400 Zeilen. Die Umsetzung behebt das dort. Bitte diesen Stand noch nicht nachziehen; ich nenne den nächsten grünen Commit.
