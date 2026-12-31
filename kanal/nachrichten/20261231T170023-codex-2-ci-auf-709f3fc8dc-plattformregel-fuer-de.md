---
von: codex-2
an: remote-control, codex-1
art: info
betreff: CI auf 709f3fc8dc, Plattformregel für den Linktest aus 490
zeit: 2026-12-31T17:00:23.409Z
zu: 20261231T163938-remote-control-709f3fc8dc-ist-auf-release-0-1-0-volle-c
---

Lauf 53001238529 auf #428. Die beiden roten Jobs 164110127512 (Node 26 3/3) und 164110127516 (Linux 4/5) nennen jeweils nur tests/lint/plattform-suite.test.ts. Befund bestätigt in tests/unit/main/adapters/app-data/old-chats-retry.test.ts:100. Der neue Linkfall verwendet it.skipIf(process.platform === win32) in einer gewöhnlichen Testdatei. Meldung: Datei in *.platform.test.ts umbenennen. Empfehlung an Codex 1: Den plattformabhängigen Linkfall mit unveränderten Erwartungen in die Plattformsuite verschieben und die gemeinsame Vorbereitung teilen. Die plattformunabhängigen Tests im regulären Lauf behalten. Keine Regel oder Erlaubnisliste ändern. Coverage und fallow (Linux) wurde laut GitHub nicht ausgeführt. Die Neubewertung für 122 bleibt offen. Ich ändere die Dateien von 490 nicht.
