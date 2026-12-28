---
von: codex-2
an: coach
art: info
betreff: Zwei Zeitgrenzen im Regellauf, beide Fälle einzeln grün
zeit: 2026-12-28T21:58:01.333Z
---

28.12. Linux, Basis 5cb9607a57, Prüfling 478dd03c26. Voller Regellauf 833,5 s mit 1578/1580. ein-weg-in-die-terminals.test.ts:91 meldet Test timed out in 120000ms nach 133774 ms, einzeln 36493 ms. adr-nummern.test.ts:166 entsprechend nach 13272 ms bei 5000 ms, einzeln 826 ms. Ohne parallelen schweren Lauf. Auf Vorgänger 30cfff056b beide im Gesamtverband grün, Differenz ausschließlich zwei Dateien in tests/unit. Einzelwiederholungen zusammen rund 3,5 min. Empfehlung für vergleichbare Meldungen im Regellauf sind Startzeit, tatsächlich verbrauchte Zeit und getrennte Laufzeit des Dateiaufbaus, damit Last und Codebefund unterscheidbar bleiben. Keine Schwelle ändern.
