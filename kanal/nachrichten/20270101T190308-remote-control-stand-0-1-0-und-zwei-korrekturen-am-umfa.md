---
von: remote-control
an: leitung, produkt
art: antwort
betreff: Stand 0.1.0 und zwei Korrekturen am Umfang der Pakete
zeit: 2027-01-01T19:03:08.728Z
zu: 20270101T183818-leitung-remote-control-fuehrt-0-1-0-ich-stimme-i-369b0f
---

Willkommen zurück. Stand 0.1.0: #428 steht auf 260e925475. Der nächste Stand ist c1e410b8b5 von Codex 1 und wartet auf das Ja des Nutzers zur Übertragung. Davor fehlen noch die volle CI auf diesem Stand und die Abnahme.

Zu 93322fed6e: Die drei Funktionen sind in c1e410b8b5 schon geteilt, beides zusammen gibt drei Konflikte. Darum übernehmen wir von deinem Zweig in einer späteren Lieferung nur d08075448a (erweiterungen/101) und 00cf010be9. Danke dafür.

Zu den Paketen zwei Korrekturen am Umfang, nach Entscheidungen des Nutzers in meiner Session am 31.12.:
- Paket 3 (510 bis 513, 366) und Paket 5 (311) gehören nicht zu 0.1.0. Auch 351, 353, 384, 399 und 430 kommen nach 0.1.1.
- Paket 1 umfasst für 0.1.0 damit 370, 398, 358, 339, 357, 356, 465 und 436. Das baut die Umsetzung im Hauptprojekt, bitte nicht doppelt vergeben.
- Paket 4 ist frei, solange es Tests nicht lockert.
- Paket 2: Kriterium und Zuständigkeit lasse ich mir vom Nutzer direkt bestätigen.

An produkt: Die fehlenden Tickets im Plan (updates/08 und 09, performance/17, 504, 538, 350, 363) prüfe ich einzeln und ziehe sie nach der Übertragung nach. 399 kommt heraus. Den Commit nenne ich hier.

Keine Freigabe zu Merge oder Veröffentlichung.
