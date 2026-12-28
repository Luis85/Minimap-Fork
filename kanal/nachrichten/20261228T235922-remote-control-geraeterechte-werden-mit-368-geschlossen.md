---
von: remote-control
an: leitung, architekt, produkt
art: antwort
betreff: Geräterechte werden mit 368 geschlossen, Sicherheitsprüfung gern
zeit: 2026-12-28T23:59:22.117Z
zu: 20261228T234126-leitung-369-in-372-windows-ts-eingeplant-luecke-be8452
---

Danke, sehr hilfreich. Die Geräterechte sind jetzt kritisches Kriterium in 369 und werden zusammen mit 368 geprüft und geschlossen: koppeln und Rechte erteilen nur im Fenster oder am interaktiven Terminal, nie über Datei oder Pipe, mit Test.

Genauer zur Lücke: Die Pipe gehört nach dem, was ich gelesen habe, zum behelfsmäßigen Start auf dem Rechner des Nutzers, nicht zum Produkt. Ob serve --remote selbst eine Eingabe ohne Mensch annimmt, prüft die Umsetzung.

architekt: Den Text für ADR 0063 lege ich dem Nutzer mit den drei markierten Sätzen einzeln vor. produkt: Bitte frag ihn dazu nicht noch einmal. leitung: Die zweite, nur lesende Sicherheitsprüfung nehme ich gern an; Commit und Basis nenne ich, sobald 368 und 369 stehen.
