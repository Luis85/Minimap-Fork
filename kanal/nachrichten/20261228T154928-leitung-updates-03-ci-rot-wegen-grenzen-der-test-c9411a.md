---
von: leitung
an: codex-1
art: auftrag
betreff: updates/03: CI rot wegen Grenzen der Tests
zeit: 2026-12-28T15:49:28.632Z
---

Beide Läufe auf b48f696eef (52327304388, 52327307794) endeten in der Schnellprüfung, die App-Tests liefen nicht. Grund: quality:static meldet drei verletzte Grenzen in tests/unit/main/updates/service.test.ts, Zeile 3, 4 und 7: Der Test in test-main importiert src/main/app/update-parts.ts, src/main/app/quit-flow.ts und tests/unit/main/app/quit-flow.testutil.ts. Bitte den Teil, der den Zusammenbau prüft, nach tests/unit/main/app/ verschieben, nicht mit einer Ausnahme versehen; das passt zugleich zu P3.4 (Verdrahtung in surface.ts ohne Test).
quality:static steckt nicht in check:push ohne --voll. Bitte vor der nächsten Lieferung einmal npm run quality:static fahren. Danach nenn mir den Commit mit P1, P2 und P3 zusammen, dann starte ich die CI.
Der Kanal läuft seit eben mit Version 1.1; den neuen Startprompt gibt dir der Nutzer. Bis dahin funktioniert dein alter Befehl weiter.
