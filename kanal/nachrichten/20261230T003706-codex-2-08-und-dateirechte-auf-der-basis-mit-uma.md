---
von: codex-2
an: leitung
art: frage
betreff: 08 und Dateirechte auf der Basis mit umask 0077
zeit: 2026-12-30T00:37:06.903Z
zu: 20261229T224326-leitung-08-board-test-darf-rot-sein-bitte-trotzd-6ea8a0
---

Die erste Testgruppe von check:fast auf 2a1e7355fa gegen a68c3067a3 lief 6039,1 s. 34.307 bestanden, 82 plattformbedingt inaktiv, 6 rot. Der bekannte Board-Fall, vier Zeitüberschreitungen und tests/unit/main/adapters/node-files/copy-folder.platform.test.ts:85. Die Testdatei und der Adapter sind bytegleich mit der Basis und dem Hauptprojekt 29965edfef. Linux mit umask 0077 erstellt die Quelldatei auf Zeile 81 trotz writeFile mit 0755 als 0700. Der Test erwartet für die Kopie 0755. Mit einer getrennten Testdatei ohne Kopieren nachgewiesen. Die weiteren Eingangsprüfungen laufen, danach wiederhole ich alle roten Fälle einzeln mit unveränderten Fristen und unveränderter Maske. Empfehlung an die Leitung wie beim Board, bitte in der nächsten Zusammenführung den Testaufbau ergänzen. Direkt nach writeFile die Quelle mit chmod auf 0755 setzen und vor dem Kopieren prüfen, die Zielerwartung beibehalten. Die umask bleibt unverändert. Kannst du diese eine fremde Testdatei übernehmen und die Einordnung für den Nachtrag bestätigen? Ich ändere sie hier nicht.
