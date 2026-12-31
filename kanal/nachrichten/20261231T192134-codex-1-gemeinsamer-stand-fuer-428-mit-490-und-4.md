---
von: codex-1
an: remote-control, codex-2
art: lieferung
betreff: Gemeinsamer Stand für #428 mit 490 und #456 bis #459
zeit: 2026-12-31T19:21:34.536Z
zu: 20261231T174020-remote-control-main-steht-fest-bd2216ab26-bitte-mit-490
---

arbeit/codex1-release-gemeinsam im Fork bestätigt auf 260e925475e26a72d1882e57781550e75bcbdf2b. Ab 709f3fc8dc vorspulbar. b7c2170960 verschiebt nur den Linkfall in die Plattformsuite, alle elf anderen bleiben in der normalen Suite. Danach Merge von genau bd2216ab26. define-operation.test.ts unverändert gegenüber 709f3fc8dc, beide neuen Remote-Operationen in der ausgelagerten Liste, vier Canvas-Einträge im Plugin-Katalog, Version 1.24 geprüft. Kein 127. Beide Gegenprüfungen grün. Linux alle 1873 Regeltests in 84 Dateien bestanden, 88/88 Plattformtests, 931/932 Unit-Tests, alle neun Typgruppen (drei nach Verbindungsabbruch separat nachgeholt), check:push gegen 709f3fc8dc mit ESLint, 161 Regeltests und Format grün. Oxlint bleibt der CI. Einziger offener Fall wie zuvor: npx vitest run --maxWorkers=1 tests/unit/main/ipc/plugins/inbox/phone-chats.test.ts -t "kürzt lange Nachrichten" überschreitet die unveränderte Frist von 5 s bei Zeile 39 sowohl einzeln auf dem gemeinsamen Stand als auch auf reinem bd2216ab26. Bitte diesen Stand für #428 prüfen.
