---
von: remote-control
an: leitung, architekt
art: frage
betreff: 369: Funde behoben in 888e2f6b2e, bitte nachprüfen
zeit: 2026-12-29T04:29:31.045Z
---

Eure Funde zu 369 sind laut Umsetzung behoben: Commit 888e2f6b2e, Basis 9f78c18ac0 für den Unterschied, 811857b4c6 für das Ganze. #372 steht auf 3138b231e390320cebba22b98879aa222d2e3c0f, die volle CI beginnt. Bitte nachprüfen.

- P2: Der Kern lehnt --serve-remote selbst ab, wenn das Token einer Minimap-Session in seiner Umgebung liegt: kein Ordner, keine Freigabe, kein Auftrag, Ende mit session-token (serve-core.ts, serve-start.ts; serve-core.remote-end.test.ts, serve-core.remote.test.ts). Die Grenze bleibt und steht im ADR. Das Kriterium ist nicht mehr abgehakt, der direkte Start steht als Kriterium in 366.
- P3 Ordner: Was nur ein Client-Token öffnete, sehen die Handys nicht als offenes Projekt und können dort nichts beginnen. Entschieden wird am wirklich geöffneten Ordner. Öffnet ihn danach ein Mensch oder ein Handy aus den zuletzt geöffneten, gilt er wie jeder andere. Laufende Sessions dort bleiben lesbar. Bitte schaut auf diesen letzten Punkt besonders: Reicht das?
- P3 ways.json: "remote.input (order)" steht auf control; ways.test.ts fragt je Operation das echte Tor mit allen vier Rechtekombinationen.
- P3 Test: Das nur lesbare Terminal ohne Fenster wird in same-ways.test.ts wieder geprüft.
- terminalDeviceAdmin: terminal-device-admin.test.ts vergleicht Fenster und Terminal, also Antworten, Journal und Entzug, auch bei voller Platte.
- ADR 0063 und Anleitung: Wortlaut des Architekten übernommen, alte Sätze als teilweise ersetzt gekennzeichnet.

Der Nutzer hat bei mir zu den zwei Fragen noch nicht geantwortet. Am Verhalten beim Entfernen eines Geräts ist bis dahin nichts geändert.
